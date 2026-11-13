import { createFFmpeg, fetchFile } from '@ffmpeg/ffmpeg';
import React, { useState, useRef, useEffect } from 'react';
import * as gtm from '../lib/gtm';
import { storeDownload } from '../lib/download-cache';

// Initialize FFmpeg instance (but don't load it yet)
// Following best practices: Delay FFmpeg/WASM loading until user interaction
// to avoid blocking AdSense and impacting page performance
const ffmpeg = createFFmpeg({ 
  log: true, 
  corePath: "https://unpkg.com/@ffmpeg/core@0.11.0/dist/ffmpeg-core.js"
});

// Cache for the watermark font
let watermarkFontCache = null;

const ImagePreviewModal = ({ isOpen, onClose, imageUrl, altText, mediaFile }) => {
    const closeRef = useRef(null);
    const [objectUrl, setObjectUrl] = useState('');

    useEffect(() => {
        if (!isOpen) return undefined;
        const url = mediaFile ? URL.createObjectURL(mediaFile) : imageUrl;
        setObjectUrl(url);
        return () => {
            if (mediaFile) URL.revokeObjectURL(url);
            setObjectUrl('');
        };
    }, [isOpen, mediaFile, imageUrl]);

    // Modal behaviour: focus the close button, keep Tab inside the dialog,
    // close on Escape, and return focus to whatever opened the preview.
    // onClose is read through a ref so a new callback each render doesn't re-run this.
    const dialogRef = useRef(null);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;
    useEffect(() => {
        if (!isOpen) return undefined;
        const opener = document.activeElement;
        closeRef.current?.focus();
        const onKeyDown = (event) => {
            if (event.key === 'Escape') {
                onCloseRef.current();
            } else if (event.key === 'Tab' && dialogRef.current) {
                const stops = Array.from(dialogRef.current.querySelectorAll('button, video[controls]'));
                const first = stops[0];
                const last = stops[stops.length - 1];
                if (!dialogRef.current.contains(document.activeElement)) {
                    event.preventDefault();
                    first?.focus();
                } else if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last?.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first?.focus();
                }
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            if (opener && typeof opener.focus === 'function') opener.focus();
        };
    }, [isOpen]);

    if (!isOpen) return null;

    const isVideo = mediaFile?.type.startsWith('video/');

    return (
        <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={`Preview: ${altText}`}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-75"
            onClick={onClose}
        >
            <div className="relative max-w-4xl w-full h-full flex items-center justify-center">
                <button
                    ref={closeRef}
                    type="button"
                    aria-label="Close preview"
                    className="absolute top-4 right-4 text-white hover:text-gray-300 z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                    onClick={onClose}
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
                {objectUrl && (isVideo ? (
                    <video
                        src={objectUrl}
                        className="max-h-full max-w-full"
                        controls
                        loop
                        onClick={(e) => e.stopPropagation()}
                    />
                ) : (
                    <img
                        src={objectUrl}
                        alt={altText}
                        className="max-h-full max-w-full object-contain"
                        onClick={(e) => e.stopPropagation()}
                    />
                ))}
            </div>
        </div>
    );
};

const MediaPreview = ({ file, className, onClick, label }) => {
    const [thumbnail, setThumbnail] = useState('');
    const [imageUrl, setImageUrl] = useState('');
    const isVideo = file.type.startsWith('video/');

    useEffect(() => {
        let objectUrl = '';
        
        if (isVideo) {
            const video = document.createElement('video');
            objectUrl = URL.createObjectURL(file);
            video.src = objectUrl;
            video.addEventListener('loadeddata', () => {
                video.currentTime = 0;
                const canvas = document.createElement('canvas');
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                setThumbnail(canvas.toDataURL());
                URL.revokeObjectURL(objectUrl);
            });
        } else {
            objectUrl = URL.createObjectURL(file);
            setImageUrl(objectUrl);
        }

        return () => {
            if (objectUrl && !isVideo) {
                URL.revokeObjectURL(objectUrl);
            }
        };
    }, [file, isVideo]);

    // A button so the preview can be opened from the keyboard too.
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={`View ${label} full size`}
            className={`relative flex-shrink-0 rounded-lg overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 ${className}`}
        >
            {(isVideo ? thumbnail : imageUrl) && (
                <img
                    src={isVideo ? thumbnail : imageUrl}
                    className="w-full h-full object-cover rounded-lg"
                    alt=""
                />
            )}
            {isVideo && (
                <span className="absolute inset-0 flex items-center justify-center">
                    <span className="bg-black bg-opacity-50 rounded-full p-2">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    </span>
                </span>
            )}
        </button>
    );
};

const DropZone = ({ defaultConvertToGif = false, forceConvertToGif = false, videoOnly = false, gifToMp4Mode = false, videoToPngMode = false, videoToJpgMode = false }) => {
    const [files, setFiles] = useState(null);
    const inputRef = useRef();
    const selectButtonRef = useRef(null);
    const processButtonRef = useRef(null);
    const hadFiles = useRef(false);
    const [ready, setReady] = useState(true); // Dropzone is ready to accept files immediately
    const [reversed, setReversed] = useState(null);
    const [reversedFile, setReversedFile] = useState(null);
    const [reversedName, setReversedName] = useState('');
    const [reversedSize, setReversedSize] = useState(0);
    const [extractedFrames, setExtractedFrames] = useState([]);
    const [errorMessage, setErrorMessage] = useState('');
    const [announcement, setAnnouncement] = useState('');
    const [loading, setLoading] = useState(false);
    const [showWatermark, setShowWatermark] = useState(true);
    const [convertToGif, setConvertToGif] = useState(defaultConvertToGif);
    const [showSizeWarning, setShowSizeWarning] = useState(false);
    const [shouldReverse, setShouldReverse] = useState(true);
    const [previewModal, setPreviewModal] = useState({ 
        isOpen: false, 
        imageUrl: '', 
        altText: '',
        mediaFile: null 
    });

    // Track if FFmpeg has been initialized
    const [ffmpegLoaded, setFfmpegLoaded] = useState(false);
    const [ffmpegLoading, setFfmpegLoading] = useState(false);

    // FFmpeg needs cross-origin isolation (SharedArrayBuffer), which only exists
    // when THIS document was loaded with the COOP/COEP headers that middleware
    // sends for tool pages. If the user reached this page via a client-side
    // navigation from a non-isolated page (e.g. /download, /blog, a hard-
    // refreshed download page), window.crossOriginIsolated is still false and
    // processing would fail with the "open in a new tab" error. A full document
    // load re-applies the headers, so reload once to recover. The sessionStorage
    // guard prevents an infinite loop if the headers are genuinely missing.
    useEffect(() => {
        if (typeof window === 'undefined') return;
        if (window.crossOriginIsolated === false) {
            if (!sessionStorage.getItem('coi-reload')) {
                sessionStorage.setItem('coi-reload', '1');
                window.location.reload();
            }
        } else if (window.crossOriginIsolated) {
            sessionStorage.removeItem('coi-reload');
        }
    }, []);

    // Choosing a file (or starting over) swaps out the view holding the focused
    // button, which would drop keyboard focus back to the top of the page.
    useEffect(() => {
        if (files) {
            processButtonRef.current?.focus();
        } else if (hadFiles.current) {
            selectButtonRef.current?.focus();
        }
        hadFiles.current = Boolean(files);
    }, [files]);

    // Screen readers only announce a change to the live region's text, so a
    // repeated message (e.g. the same error twice) needs to differ invisibly.
    const announce = (message) => {
        setAnnouncement((current) => (current === message ? `${message}\u00A0` : message));
    };

    const showError = (message) => {
        setErrorMessage(message);
        announce(`Error: ${message}`);
    };

    const processingLabel = gifToMp4Mode
        ? 'Converting to MP4...'
        : videoToPngMode
        ? 'Extracting all PNG frames...'
        : videoToJpgMode
        ? 'Extracting all JPG frames...'
        : videoOnly
        ? (shouldReverse ? 'Converting & Reversing...' : 'Converting to GIF...')
        : 'Reversing GIF...';

    const processButtonLabel = gifToMp4Mode
        ? 'Convert to MP4'
        : videoToPngMode
        ? 'Extract All PNG Frames'
        : videoToJpgMode
        ? 'Extract All JPG Frames'
        : videoOnly
        ? (shouldReverse ? 'Convert & Reverse' : 'Convert to GIF')
        : 'Reverse GIF';

    // Lazy load FFmpeg only when user interacts with the tool
    const loadFFmpeg = async () => {
        if (ffmpegLoaded || ffmpegLoading) return;
        
        setFfmpegLoading(true);
        try {
            if (!ffmpeg.isLoaded()) {
                // Load FFmpeg from local files instead of CDN
                await ffmpeg.load({
                    coreURL: '/ffmpeg/ffmpeg-core.js',
                    wasmURL: '/ffmpeg/ffmpeg-core.wasm',
                    workerURL: '/ffmpeg/ffmpeg-core.worker.js'
                });
            }
            setFfmpegLoaded(true);
            gaEvent('ffmpeg-load', 'FFmpeg Loaded from Local Files');
        } catch (error) {
            console.error('FFmpeg loading error:', error);
            setFfmpegLoading(false);
            // If FFmpeg fails to load due to COEP/COOP, show a message
            if (error.message && error.message.includes('SharedArrayBuffer')) {
                throw new Error('To use this feature, please open this page in a new tab or window. This is required for video processing security.', { cause: 'isolation' });
            }
            throw error;
        }
        setFfmpegLoading(false);
    };

    // Handle reversed blob
    useEffect(() => {
        if (reversed) {
            fetch(reversed)
                .then(r => r.blob())
                .then(blob => {
                    setReversedFile(new File([blob], reversedName, { type: convertToGif ? 'image/gif' : files.type }));
                });
        } else {
            setReversedFile(null);
        }
    }, [reversed, reversedName, files, convertToGif]);

    // Cleanup blob URLs on unmount or when files change
    useEffect(() => {
        return () => {
            if (reversed) {
                URL.revokeObjectURL(reversed);
            }
        };
    }, [reversed]);

    const handleDragOver = (event) => {
        event.preventDefault();
    };

    const deleteFiles = () => {
        // Revoke blob URL before clearing
        if (reversed) {
            URL.revokeObjectURL(reversed);
        }
        
        // Revoke frame preview URLs
        extractedFrames.forEach(frame => {
            if (frame.url) {
                URL.revokeObjectURL(frame.url);
            }
        });
        
        setFiles(null);
        setReversed(null);
        setReversedFile(null);
        setReversedName('');
        setReversedSize(0);
        setExtractedFrames([]);
        setErrorMessage('');
        announce('File removed.');
        gaEvent('files-delete', 'Files Deleted');
    };

    const gaEvent = (cat, act) => {
        gtm.event({
            category: cat,
            action: act
        });
    };

    const handleDrop = async (event) => {
        event.preventDefault();
        
        // Don't load FFmpeg yet - wait until user clicks process button
        // This prevents COEP header conflicts and allows ads to work properly
        
        if (event.dataTransfer.files.length === 1) {
            const file = event.dataTransfer.files?.item(0);
            const fileType = file.type;
            let isValidType = fileType === 'image/gif' || fileType === 'image/webp' || fileType === 'video/mp4';
            
            // If videoOnly is true, only accept video files
            if (videoOnly && !fileType.startsWith('video/')) {
                showError('Please upload only video files.');
                return;
            }
            
            // If gifToMp4Mode is true, only accept GIF files
            if (gifToMp4Mode && fileType !== 'image/gif') {
                showError('Please upload only GIF files.');
                return;
            }
            
            // If videoToPngMode or videoToJpgMode is true, only accept video files
            if ((videoToPngMode || videoToJpgMode) && !fileType.startsWith('video/')) {
                showError('Please upload only video files.');
                return;
            }
            
            
            if (!isValidType) {
                showError('Please upload only GIF, WebP, or MP4 files.');
                return;
            }

            gaEvent('file-upload', 'File Uploaded via Drag and Drop');
            setErrorMessage('');
            announce(`Selected ${file.name}.`);
            setFiles(file);
            // Set convertToGif based on file type and forceConvertToGif prop
            setConvertToGif(forceConvertToGif || !file.type.includes('gif'));
            // Check if it's a video and larger than 3MB
            if (file.type.startsWith('video/') && file.size > 3 * 1024 * 1024) {
                setShowSizeWarning(true);
            } else {
                setShowSizeWarning(false);
            }
        } else {
            showError('Please upload one file at a time.');
            gaEvent('file-upload-error', 'Too Many Files Uploaded');
            console.log('too many files');
        }
    };

    const handleProcess = async () => {
        // The button stays focusable while busy (see aria-disabled below)
        if (loading || ffmpegLoading) return;

        setErrorMessage('');
        try {
            await reverseGif();
        } catch (error) {
            console.error('Processing failed:', error);
            setLoading(false);
            showError(error.cause === 'isolation'
                ? error.message
                : 'Something went wrong while processing your file. Please try again or use a different file.');
        }
    };

    const reverseGif = async () => {
        // Ensure FFmpeg is loaded before processing
        if (!ffmpegLoaded) {
            announce('Loading the processing tool. This can take a moment.');
            await loadFFmpeg();
        }
        setLoading(true);
        announce(processingLabel);
        
        // Update event tracking
        let actionType = "Gif-Reverse";
        if (gifToMp4Mode) {
            actionType = "Gif-To-Mp4-Convert";
        } else if (videoToPngMode) {
            actionType = "Video-To-Png-Convert";
        } else if (videoToJpgMode) {
            actionType = "Video-To-Jpg-Convert";
        } else if (videoOnly) {
            actionType = shouldReverse ? "Video-Convert-Reverse" : "Video-Convert-Only";
        }
        gaEvent("media-processing", actionType + " Started");
        
        const inputFileName = 'input' + (files.type.includes('gif') ? '.gif' : files.name.substring(files.name.lastIndexOf('.')));
        ffmpeg.FS('writeFile', inputFileName, await fetchFile(files));
        
        let filterCommand = '';
        
        // For conversion modes, we don't reverse
        if (gifToMp4Mode || videoToPngMode || videoToJpgMode) {
            filterCommand = '';
        } else if (shouldReverse) {
            filterCommand = 'reverse';
        }
        
        if (showWatermark) {
            // Load and cache the watermark font
            if (!watermarkFontCache) {
                watermarkFontCache = await fetchFile('https://assets.nflxext.com/ffe/siteui/fonts/netflix-sans/v3/NetflixSans_W_Lt.woff');
            }
            ffmpeg.FS('writeFile', 'font.woff', watermarkFontCache);
            const watermarkFilter = 'drawtext=fontfile=/font.woff:text=\'reversegif.com\':fontcolor=white:fontsize=20:bordercolor=black:borderw=1:x=w-tw-2:y=h-th-2:alpha=0.5';
            filterCommand = filterCommand ? `${watermarkFilter},${filterCommand}` : watermarkFilter;
        }

        // Update the file name based on the mode
        let filePrefix = 'converted';
        let outputFileName = '';
        let outputFormat = [];
        
        if (gifToMp4Mode) {
            filePrefix = 'converted';
            outputFileName = `${filePrefix}.mp4`;
            outputFormat = ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];
        } else if (videoToPngMode) {
            filePrefix = 'frame';
            outputFileName = `${filePrefix}_%03d.png`;
            outputFormat = ['-f', 'image2'];
        } else if (videoToJpgMode) {
            filePrefix = 'frame';
            outputFileName = `${filePrefix}_%03d.jpg`;
            outputFormat = ['-f', 'image2', '-q:v', '2'];
        } else {
            filePrefix = shouldReverse ? 'reversed' : 'converted';
            outputFileName = convertToGif ? `${filePrefix}.gif` : `${filePrefix}${files.name.substring(files.name.lastIndexOf('.'))}`;
            outputFormat = convertToGif ? ['-f', 'gif'] : [];
        }
        
        // Skip the -vf parameter if filterCommand is empty
        const filterArgs = filterCommand ? ['-vf', filterCommand] : [];
        
        // Report progress in 25% steps: every update would flood a screen reader.
        let lastAnnouncedStep = 0;
        ffmpeg.setProgress(({ ratio }) => {
            const step = Math.floor(ratio * 4) * 25;
            if (step > lastAnnouncedStep && step < 100) {
                lastAnnouncedStep = step;
                announce(`${step} percent complete.`);
            }
        });

        await ffmpeg.run('-i', inputFileName, ...filterArgs, ...outputFormat, outputFileName);
        
        let mimeType = '';
        let blob, url, finalFileName, totalSize = 0;
        // Unified handle on the processed output so we can cache it regardless of mode.
        let outputBlob = null;
        let frameCount = 0;
        
        if (videoToPngMode || videoToJpgMode) {
            // For frame extraction, collect all generated frames
            const frameFiles = [];
            const fileList = ffmpeg.FS('readdir', '.');
            const framePattern = videoToPngMode ? /frame_\d{3}\.png$/ : /frame_\d{3}\.jpg$/;
            
            // Find all frame files
            for (const file of fileList) {
                if (framePattern.test(file)) {
                    frameFiles.push(file);
                }
            }
            
            if (frameFiles.length === 0) {
                throw new Error('No frames were extracted from the video');
            }
            
            // Sort frame files numerically
            frameFiles.sort((a, b) => {
                const aNum = parseInt(a.match(/\d{3}/)[0]);
                const bNum = parseInt(b.match(/\d{3}/)[0]);
                return aNum - bNum;
            });
            
            // Create preview URLs for the frames
            const framePreviewData = [];
            const JSZip = (await import('jszip')).default;
            const zip = new JSZip();
            
            for (const frameFile of frameFiles) {
                const frameData = ffmpeg.FS('readFile', frameFile);
                
                // Create preview URL for this frame
                const frameBlob = new Blob([frameData.buffer], { 
                    type: videoToPngMode ? 'image/png' : 'image/jpeg' 
                });
                const previewUrl = URL.createObjectURL(frameBlob);
                
                framePreviewData.push({
                    name: frameFile,
                    url: previewUrl,
                    size: frameData.byteLength
                });
                
                zip.file(frameFile, frameData);
                totalSize += frameData.byteLength;
            }
            
            // Set frame previews for display
            setExtractedFrames(framePreviewData);
            
            const zipBlob = await zip.generateAsync({ type: 'blob' });
            url = URL.createObjectURL(zipBlob);
            finalFileName = `frames_${frameFiles.length}_${videoToPngMode ? 'png' : 'jpg'}.zip`;
            setReversedSize((zipBlob.size / 1024 / 1024).toFixed(2));
            outputBlob = zipBlob;
            frameCount = frameFiles.length;
            
            // Clean up frame files from FFmpeg filesystem
            for (const frameFile of frameFiles) {
                try {
                    ffmpeg.FS('unlink', frameFile);
                } catch (e) {
                    console.log('Error cleaning up frame file:', e);
                }
            }
        } else {
            // Single file output (GIF, MP4, etc.)
            const data = ffmpeg.FS('readFile', outputFileName);
            
            if (gifToMp4Mode) {
                mimeType = 'video/mp4';
            } else {
                mimeType = convertToGif ? 'image/gif' : files.type;
            }
            
            blob = new Blob([data.buffer], { type: mimeType });
            url = URL.createObjectURL(blob);
            finalFileName = outputFileName;
            setReversedSize((data.byteLength / 1024 / 1024).toFixed(2));
            outputBlob = blob;
        }

        // Clean up FFmpeg filesystem
        try {
            ffmpeg.FS('unlink', inputFileName);
            if (!videoToPngMode && !videoToJpgMode) {
                // Only try to clean up the output file if it's not a frame extraction
                ffmpeg.FS('unlink', outputFileName);
            }
            if (showWatermark) {
                ffmpeg.FS('unlink', 'font.woff');
            }
        } catch (e) {
            console.log('Error cleaning up FFmpeg filesystem:', e);
        }

        gaEvent("media-processing", actionType + " Completed");

        // Cache the result in the browser and send the user to the ad-supported
        // /download page. We use a FULL navigation (not a client-side router
        // push) on purpose: cross-origin isolation is fixed at document-load
        // time, so a SPA navigation would keep this tool page's COEP context and
        // suppress ads on /download. A real navigation loads /download fresh,
        // without COEP, so AdSense runs. The blob lives in IndexedDB, so it
        // survives the page load.
        try {
            const id = await storeDownload({
                blob: outputBlob,
                name: finalFileName,
                mimeType: outputBlob.type,
                size: outputBlob.size,
                frameCount,
            });
            // The blob lives in IndexedDB now; release the in-memory object URL.
            URL.revokeObjectURL(url);
            gaEvent('download-redirect', actionType + ' Cached');
            announce('Finished. Opening your download.');
            window.location.assign(`/download?id=${encodeURIComponent(id)}`);
            return;
        } catch (e) {
            console.error('Failed to cache download, showing inline download instead:', e);
            // Fallback: behave as before and show the download link on this page.
            setReversed(url);
            setReversedName(finalFileName);
            setLoading(false);
            announce(`Finished. ${finalFileName} is ready to download.`);
        }
    };

    return ready ? (
        <div className="bg-white dark:bg-gray-800 rounded-none md:rounded-xl shadow-lg">
            {/* Always mounted: a live region only announces changes made after it exists */}
            <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
                {announcement}
            </div>
            {errorMessage && (
                <p className="px-4 pt-4 md:px-6 text-center text-sm md:text-base text-red-700 dark:text-red-300">
                    {errorMessage}
                </p>
            )}
            <ImagePreviewModal 
                isOpen={previewModal.isOpen}
                onClose={() => setPreviewModal({ isOpen: false, imageUrl: '', altText: '', mediaFile: null })}
                imageUrl={previewModal.imageUrl}
                altText={previewModal.altText}
                mediaFile={previewModal.mediaFile}
            />
            {!files ? (
                <div 
                    className="p-4 md:p-8 text-center border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-none md:rounded-xl transition-all duration-200 hover:border-blue-500 dark:hover:border-blue-400 cursor-pointer min-h-[200px] flex items-center justify-center"
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    onClick={() => { inputRef.current.click(); gaEvent('file-select', 'File Select Click'); }}
                >
                    <input type="file" onChange={(event) => { 
                        const file = event.target.files?.item(0);
                        
                        if (file) {
                            // Don't load FFmpeg yet - wait until user clicks process button
                            // This prevents COEP header conflicts and allows ads to work properly
                            // If videoOnly is true, only accept video files
                            if (videoOnly && !file.type.startsWith('video/')) {
                                showError('Please upload only video files.');
                                return;
                            }
                            
                            // If gifToMp4Mode is true, only accept GIF files
                            if (gifToMp4Mode && file.type !== 'image/gif') {
                                showError('Please upload only GIF files.');
                                return;
                            }
                            
                            // If videoToPngMode or videoToJpgMode is true, only accept video files
                            if ((videoToPngMode || videoToJpgMode) && !file.type.startsWith('video/')) {
                                showError('Please upload only video files.');
                                return;
                            }
                            
                            
                            setErrorMessage('');
                            announce(`Selected ${file.name}.`);
                            setFiles(file);
                            gaEvent('file-upload', 'File Uploaded via Click');
                            // Set convertToGif based on file type and forceConvertToGif prop
                            setConvertToGif(forceConvertToGif || !file.type.includes('gif'));
                            // Check if it's a video and larger than 3MB
                            if (file.type.startsWith('video/') && file.size > 3 * 1024 * 1024) {
                                setShowSizeWarning(true);
                            } else {
                                setShowSizeWarning(false);
                            }
                        }
                    }} hidden ref={inputRef} accept={gifToMp4Mode ? ".gif" : (videoOnly || videoToPngMode || videoToJpgMode) ? "video/*" : ".gif,.webp,video/mp4"} />
                    <div className="flex flex-col items-center justify-center space-y-4 w-full">
                        <svg className="w-10 h-10 md:w-12 md:h-12 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                        </svg>
                        <h2 className="text-xl md:text-2xl font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                            {gifToMp4Mode ? 'Drop your GIF here' : 
                             (videoOnly || videoToPngMode || videoToJpgMode) ? 'Drop your Video here' : 
                             'Drop your GIF here'}
                        </h2>
                        <p className="text-gray-500 dark:text-gray-400">or</p>
                        <button ref={selectButtonRef} type="button" className="w-full md:w-auto px-6 py-4 md:py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-medium rounded-lg shadow-md hover:shadow-lg transition-all duration-200 touch-target-size">
                            Select a File
                        </button>
                    </div>
                </div>
            ) : (
                <div className="p-4 md:p-6 space-y-4 md:space-y-6">
                    <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3 md:p-4">
                        <div className="flex items-center space-x-3 md:space-x-4">
                            <MediaPreview 
                                file={files}
                                className="w-20 h-20 md:w-24 md:h-24 cursor-pointer hover:opacity-80 transition-opacity duration-200"
                                label={files.name}
                                onClick={() => setPreviewModal({ 
                                    isOpen: true, 
                                    imageUrl: '',
                                    altText: "Original media",
                                    mediaFile: files
                                })}
                            />
                            <div className="flex-1 min-w-0">
                                <h2 className="text-base md:text-lg font-medium text-gray-900 dark:text-gray-100 truncate">{files.name}</h2>
                                <p className="text-sm md:text-base text-gray-500 dark:text-gray-400">{(files.size / 1024 / 1024).toFixed(2)} MB</p>
                            </div>
                        </div>
                    </div>

                    {reversed && (
                        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3 md:p-4">
                            <div className="flex items-center space-x-3 md:space-x-4">
                                {reversedFile && !extractedFrames.length && (
                                    <MediaPreview 
                                        file={reversedFile}
                                        className="w-20 h-20 md:w-24 md:h-24 cursor-pointer hover:opacity-80 transition-opacity duration-200"
                                        label={reversedName}
                                        onClick={() => setPreviewModal({ 
                                            isOpen: true, 
                                            imageUrl: reversed,
                                            altText: "Reversed media",
                                            mediaFile: reversedFile
                                        })}
                                    />
                                )}
                                <div className="flex-1 min-w-0">
                                    <h2 className="text-base md:text-lg font-medium text-gray-900 dark:text-gray-100 truncate">{reversedName}</h2>
                                    <p className="text-sm md:text-base text-gray-500 dark:text-gray-400">{reversedSize} MB</p>
                                    {extractedFrames.length > 0 && (
                                        <p className="text-sm md:text-base text-gray-500 dark:text-gray-400">
                                            {extractedFrames.length} frames extracted
                                        </p>
                                    )}
                                    <a 
                                        href={reversed}
                                        download={reversedName}
                                        className="inline-flex items-center mt-2 text-blue-700 dark:text-blue-400 underline touch-target-size"
                                    >
                                        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                        </svg>
                                        <span className="text-sm md:text-base">{extractedFrames.length > 0 ? 'Download ZIP' : 'Download'}</span>
                                    </a>
                                </div>
                            </div>
                        </div>
                    )}

                    {extractedFrames.length > 0 && (
                        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3 md:p-4">
                            <h3 className="text-base md:text-lg font-medium text-gray-900 dark:text-gray-100 mb-3">
                                Extracted Frames Preview
                            </h3>
                            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 md:gap-3 max-h-48 md:max-h-64 overflow-y-auto">
                                {extractedFrames.map((frame, index) => (
                                    <button
                                        key={index}
                                        type="button"
                                        className="relative group rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400"
                                        onClick={() => setPreviewModal({
                                            isOpen: true,
                                            imageUrl: frame.url,
                                            altText: `Frame ${index + 1}`,
                                            mediaFile: null
                                        })}
                                    >
                                        <img
                                            src={frame.url}
                                            alt={`View frame ${index + 1} full size`}
                                            className="w-full aspect-square object-cover rounded cursor-pointer hover:opacity-80 transition-opacity duration-200"
                                        />
                                        <span aria-hidden="true" className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-opacity duration-200 rounded flex items-center justify-center">
                                            <span className="text-white text-xs opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                                                {index + 1}
                                            </span>
                                        </span>
                                    </button>
                                ))}
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                                Select any frame to view it full size
                            </p>
                        </div>
                    )}

                    {showSizeWarning && (
                        <div className="bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-700 rounded-lg p-4 mb-4">
                            <div className="flex items-start">
                                <div className="flex-shrink-0">
                                    <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                    </svg>
                                </div>
                                <div className="ml-3">
                                    <p className="text-sm text-yellow-700 dark:text-yellow-200">
                                        Warning: Processing videos larger than 3MB in the browser may affect system performance. Server-side processing feature will be available in a future update.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {loading && (
                        <div className="flex items-center justify-center py-4">
                            <div className="animate-spin rounded-full h-6 w-6 md:h-8 md:w-8 border-b-2 border-blue-600 dark:border-blue-400"></div>
                            <span className="ml-3 text-sm md:text-base text-gray-600 dark:text-gray-400">
                                {processingLabel}
                            </span>
                        </div>
                    )}

                    <div className="flex flex-col space-y-4">
                        <div className="flex flex-col md:flex-row justify-center space-y-3 md:space-y-0 md:space-x-4">
                            <button 
                                ref={processButtonRef}
                                type="button"
                                onClick={handleProcess}
                                aria-disabled={loading || ffmpegLoading}
                                className={`w-full md:w-auto px-6 py-4 md:py-3 ${
                                    loading || ffmpegLoading 
                                        ? 'bg-gray-400 cursor-not-allowed' 
                                        : 'bg-gradient-to-r from-blue-600 to-purple-600 hover:shadow-lg'
                                } text-white font-medium rounded-lg shadow-md transition-all duration-200 touch-target-size`}
                            >
                                {ffmpegLoading
                                    ? 'Initializing Tool...'
                                    : loading
                                    ? 'Processing...'
                                    : processButtonLabel}
                            </button>
                            <button 
                                onClick={deleteFiles}
                                className="w-full md:w-auto px-6 py-4 md:py-3 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg shadow-md hover:shadow-lg transition-all duration-200 touch-target-size"
                            >
                                Start Over
                            </button>
                        </div>
                        <div className="flex items-center justify-center pt-2">
                            <label className="flex items-center cursor-pointer">
                                <div className="relative">
                                    <input
                                        type="checkbox"
                                        className="sr-only peer"
                                        checked={showWatermark}
                                        onChange={(e) => setShowWatermark(e.target.checked)}
                                    />
                                    <div className={`block w-14 h-8 rounded-full transition-colors duration-200 ease-in-out peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600 dark:peer-focus-visible:outline-blue-400 ${showWatermark ? 'bg-blue-600' : 'bg-gray-400'}`}>
                                        <div className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform duration-200 ease-in-out ${showWatermark ? 'transform translate-x-6' : ''}`}></div>
                                    </div>
                                </div>
                                <span className="ml-3 text-sm md:text-base text-gray-700 dark:text-gray-300">Show Watermark</span>
                            </label>
                            {!files?.type.includes('gif') && !forceConvertToGif && !gifToMp4Mode && !videoToPngMode && !videoToJpgMode && (
                                <label className="flex items-center cursor-pointer ml-6">
                                    <div className="relative">
                                        <input
                                            type="checkbox"
                                            className="sr-only peer"
                                            checked={convertToGif}
                                            onChange={(e) => setConvertToGif(e.target.checked)}
                                        />
                                        <div className={`block w-14 h-8 rounded-full transition-colors duration-200 ease-in-out peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600 dark:peer-focus-visible:outline-blue-400 ${convertToGif ? 'bg-blue-600' : 'bg-gray-400'}`}>
                                            <div className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform duration-200 ease-in-out ${convertToGif ? 'transform translate-x-6' : ''}`}></div>
                                        </div>
                                    </div>
                                    <span className="ml-3 text-sm md:text-base text-gray-700 dark:text-gray-300">Convert to GIF</span>
                                </label>
                            )}
                            {videoOnly && !gifToMp4Mode && !videoToPngMode && !videoToJpgMode && (
                                <label className="flex items-center cursor-pointer ml-6">
                                    <div className="relative">
                                        <input
                                            type="checkbox"
                                            className="sr-only peer"
                                            checked={shouldReverse}
                                            onChange={(e) => setShouldReverse(e.target.checked)}
                                        />
                                        <div className={`block w-14 h-8 rounded-full transition-colors duration-200 ease-in-out peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600 dark:peer-focus-visible:outline-blue-400 ${shouldReverse ? 'bg-blue-600' : 'bg-gray-400'}`}>
                                            <div className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform duration-200 ease-in-out ${shouldReverse ? 'transform translate-x-6' : ''}`}></div>
                                        </div>
                                    </div>
                                    <span className="ml-3 text-sm md:text-base text-gray-700 dark:text-gray-300">Reverse Video</span>
                                </label>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    ) : (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8">
            <div className="flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-400"></div>
                <span className="ml-3 text-gray-600 dark:text-gray-400">Loading...</span>
            </div>
        </div>
    );
};

export default DropZone;
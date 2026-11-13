import React, { useMemo, useState, useEffect } from 'react';
import { fetchFeaturedBlogPosts } from '../lib/strapi-api';
import CompactBlogCard from '../components/CompactBlogCard';
import Link from 'next/link';

// Move the GIF selection logic outside the component to prevent re-initialization
// `still` is the GIF's real first frame, self-hosted so nothing animates (or is
// fetched from Giphy) until the user asks for it. To add an example, generate
// its still into /public/examples/ and write a label describing the animation.
const allGifs = [
  { id: '11sBLVxNs7v6WA', label: 'Minions cheering' },
  { id: '3o7TKMt1VVNkHV2PaE', label: 'cartoon bear waving' },
  { id: '13CoXDiaCcCoyk', label: 'cat crouching, then a man in a red shirt' },
  { id: '26ufdipQqU2lhNA4g', label: 'man in glasses dissolving into stars' },
  { id: 'l0HlNQ03J5JxX6lva', label: 'dolphins swimming' },
];

// Use a deterministic selection to prevent hydration mismatch
const selectedGifs = allGifs.slice(0, 4);

// Static until the user presses it, so it can't move on its own (WCAG 2.2.2).
// Playing is always an explicit choice, which also honours prefers-reduced-motion.
const ExampleGifThumbnail = ({ gif }) => {
  const [isPlaying, setIsPlaying] = useState(false);

  return (
    <button
      type="button"
      onClick={() => setIsPlaying(!isPlaying)}
      className="relative block w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400"
    >
      <span className="sr-only">{isPlaying ? 'Pause' : 'Play'}</span>
      <img
        src={isPlaying ? `https://media.giphy.com/media/${gif.id}/giphy.gif` : `/examples/${gif.id}.webp`}
        alt={`Example: ${gif.label}`}
        width={64}
        height={64}
        className="w-full h-full object-cover rounded-lg"
        loading="lazy"
      />
      <span className="absolute bottom-1 right-1 flex items-center justify-center w-5 h-5 rounded-full bg-black/75 text-white">
        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d={isPlaying ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M8 5v14l11-7z'} />
        </svg>
      </span>
    </button>
  );
};

const ExampleGifs = ({ hideExamples = false }) => {
  const [blogPosts, setBlogPosts] = useState([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(true);

  // State for client-side GIF randomization
  const [displayGifs, setDisplayGifs] = useState(selectedGifs);
  
  // Randomize GIFs after initial mount to avoid hydration mismatch
  useEffect(() => {
    const shuffleArray = (array) => {
      const arr = [...array];
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    };
    
    setDisplayGifs(shuffleArray(allGifs).slice(0, 4));
  }, []);

  // Fetch featured blog posts on component mount
  useEffect(() => {
    const fetchPosts = async () => {
      try {
        setIsLoadingPosts(true);
        const posts = await fetchFeaturedBlogPosts(3);
        setBlogPosts(posts);
      } catch (error) {
        console.error('Error fetching blog posts:', error);
      } finally {
        setIsLoadingPosts(false);
      }
    };

    fetchPosts();
  }, []);

  return (
    <div className="text-center p-4">
      {!hideExamples && (
        <div className="flex flex-col md:flex-row justify-center items-center space-x-0 md:space-x-4">
          <div className="mb-4 md:mb-0">
            <p className="text-lg text-gray-900 dark:text-gray-100">No GIF handy?</p>
            <p className="text-lg text-gray-900 dark:text-gray-100">Play some examples:</p>
          </div>
          <div className="flex space-x-4">
            {displayGifs.map((gif) => (
              <ExampleGifThumbnail key={gif.id} gif={gif} />
            ))}
          </div>
        </div>
      )}
      <p className="text-sm text-gray-700 dark:text-gray-300 mt-4">
        By uploading a GIF you agree to our <a href="/terms" className="text-blue-700 dark:text-blue-400 underline">Terms of Service</a>. To learn more about how reversegif handles your personal data, check our <a href="/privacy" className="text-blue-700 dark:text-blue-400 underline">Privacy Policy</a>.
      </p>

      {/* Blog Posts Section */}
      {blogPosts.length > 0 && (
        <div className="mt-8">
          <div className="flex flex-col gap-3 text-left max-w-3xl mx-auto">
            {blogPosts.map((post, index) => (
              <CompactBlogCard key={post.id || index} post={post} />
            ))}
          </div>
          <Link 
            href="/blog"
            className="inline-flex items-center mt-4 text-blue-600 dark:text-blue-400 hover:underline"
          >
            View all posts
            <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path>
            </svg>
          </Link>
        </div>
      )}
    </div>
  );
};

export default ExampleGifs;

import React, { useEffect } from 'react';
import Link from 'next/link';
import * as gtm from '../lib/gtm';
import DesignSwitchLink from './DesignSwitchLink';


export default function Footer() {
  const gaEvent = (cat, act) => {
    gtm.event({
      category: cat,
      action: act
    });
  };


  return (
    <footer className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Logo and description */}
          <div className="text-center md:text-left">
            <Link href="/" className="inline-flex items-center space-x-2">
              <span className="relative">
                <span className="text-xl font-bold text-gray-900 dark:text-white">
                  ReverseGIF
                </span>
              </span>
            </Link>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              The easiest way to reverse your GIFs online
            </p>
            <div className="mt-4">
              <a 
                href="https://www.buymeacoffee.com/abeu" 
                target="_blank"
                rel="noopener noreferrer"
                className="rg-old-only"
                onClick={() => gaEvent('footer-link', 'buy-me-coffee-click')}
              >
                <img 
                  src="/images/buy-me-a-coffee-button.png" 
                  alt="Buy Me A Coffee" 
                  style={{ height: '60px', width: '217px' }}
                />
              </a>
              <p className="rg-old-only mt-2 text-sm text-gray-600 dark:text-gray-400">
                Keep reversegif.com ad free
              </p>
              <a
                href="https://www.buymeacoffee.com/abeu"
                target="_blank"
                rel="noopener noreferrer"
                className="rg-new-only rg-coffee-link"
                onClick={() => gaEvent('footer-link', 'buy-me-coffee-click')}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
                  <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
                  <path d="M6 2v2M10 2v2M14 2v2" />
                </svg>
                Buy me a coffee
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="text-center md:text-left">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wider mb-4">
              Quick Links
            </h3>
            <div className="space-y-3">
              <Link href="/about" className="block text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">
                About Us
              </Link>
              <Link href="/blog" className="block text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">
                Blog
              </Link>
              <Link href="/faq" className="block text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">
                FAQ
              </Link>
              <Link href="/privacy" className="block text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">
                Privacy Policy
              </Link>
              <Link href="/terms" className="block text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">
                Terms of Service
              </Link>
            </div>
          </div>

          {/* Related Tools */}
          <div className="rg-old-only text-center md:text-left">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wider mb-4">
              Related Tools
            </h3>
            <div className="space-y-3">
              <a
                href="https://thepasswordgenerator.com"
                onClick={() => gaEvent('footer-link', 'password-generator-click')}
                className="block text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
              >
                Password Generator
              </a>
              <a
                href="https://zipmyfile.com"
                onClick={() => gaEvent('footer-link', 'zip-file-click')}
                className="block text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
              >
                ZIP File Compression
              </a>
              <a
                href="https://yiddishbabynames.com"
                onClick={() => gaEvent('footer-link', 'yiddish-names-click')}
                className="block text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
              >
                Yiddish Baby Names
              </a>
              <a
                href="https://meetingsession.com"
                onClick={() => gaEvent('footer-link', 'meeting-session-click')}
                className="block text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
              >
                Meeting Session
              </a>
              <a
                href="https://schedulr.org"
                onClick={() => gaEvent('footer-link', 'schedulr-click')}
                className="block text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
              >
                Schedulr
              </a>
            </div>
          </div>
        </div>

          {/* More NullWeb tools (new look) */}
          <div className="rg-new-only text-center md:text-left">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wider mb-4">
              More NullWeb tools
            </h3>
            <div className="space-y-3">
              <a
                href="https://zipmyfile.com"
                onClick={() => gaEvent('footer-link', 'zipmyfile-click')}
                className="block text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
              >
                ZipMyFile
              </a>
              <a
                href="https://pictowebp.com"
                onClick={() => gaEvent('footer-link', 'pictowebp-click')}
                className="block text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
              >
                PicToWebP
              </a>
              <a
                href="https://blurmyplates.com"
                onClick={() => gaEvent('footer-link', 'blurmyplates-click')}
                className="block text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
              >
                BlurMyPlates
              </a>
              <a
                href="https://shrinkmyvid.com"
                onClick={() => gaEvent('footer-link', 'shrinkmyvid-click')}
                className="block text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
              >
                ShrinkMyVid
              </a>
              <a
                href="https://thepasswordgenerator.com"
                onClick={() => gaEvent('footer-link', 'password-generator-click')}
                className="block text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
              >
                Password Generator
              </a>
              <a
                href="https://schedulr.org"
                onClick={() => gaEvent('footer-link', 'schedulr-click')}
                className="block text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
              >
                Schedulr
              </a>
              <a
                href="https://yiddishbabynames.com"
                onClick={() => gaEvent('footer-link', 'yiddish-names-click')}
                className="block text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
              >
                Yiddish Baby Names
              </a>
              <a
                href="https://meetingsession.com"
                onClick={() => gaEvent('footer-link', 'meeting-session-click')}
                className="block text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
              >
                Meeting Session
              </a>
            </div>
          </div>
        <div className="mt-8 pt-8 border-t border-gray-200 dark:border-gray-700 text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            © {new Date().getFullYear()} ReverseGIF.com by{' '}
            <a
              href="https://abevalle.com"
              onClick={() => gaEvent('footer-link', 'abevalle-click')}
              className="text-blue-600 dark:text-blue-400 hover:underline"
            >
              AbeValle
            </a>
          </p>
          <p className="rg-switch-row mt-2 text-sm">
            <DesignSwitchLink />
          </p>
        </div>
      </div>
    </footer>
  );
}

import { switchDesign, dismissDesignNotice } from '../lib/design';

// Slim bar under the header. Shown only to returning visitors who were put on
// the new look and haven't switched or dismissed it (CSS keys off
// html[data-design-notice="show"]).
export default function DesignNotice() {
  return (
    <div className="rg-design-notice" role="region" aria-label="New design notice">
      <div className="container mx-auto px-4 py-2 flex items-center justify-between gap-3 text-sm">
        <p className="m-0">
          ReverseGIF has a new look.{' '}
          <button type="button" className="rg-link-button" onClick={() => switchDesign('old', 'notice')}>
            Use previous design
          </button>
        </p>
        <button type="button" className="rg-notice-close" aria-label="Dismiss" onClick={dismissDesignNotice}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}

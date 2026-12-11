// Old look: the original emoji, unchanged. New look: a line icon in a tile.
const ICONS = {
  '🔄': (
    <>
      <polygon points="11 19 2 12 11 5 11 19" />
      <polygon points="22 19 13 12 22 5 22 19" />
    </>
  ),
  '🎬': (
    <>
      <rect x="2" y="6" width="14" height="12" rx="2" />
      <path d="m16 13 6 4V7l-6 4" />
    </>
  ),
  '🖼️': (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="9" cy="9" r="2" />
      <path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />
    </>
  ),
  '📷': (
    <>
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
      <circle cx="12" cy="13" r="3" />
    </>
  ),
  '🔐': (
    <>
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </>
  ),
  '📦': (
    <>
      <rect x="2" y="3" width="20" height="5" rx="1" />
      <path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8" />
      <path d="M10 12h4" />
    </>
  ),
};
ICONS['🎥'] = ICONS['🎬'];

export default function ToolIcon({ emoji }) {
  return (
    <>
      <span className="rg-old-only text-2xl md:text-xl mr-3">{emoji}</span>
      <span className="rg-new-only rg-tool-icon mr-3" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {ICONS[emoji]}
        </svg>
      </span>
    </>
  );
}

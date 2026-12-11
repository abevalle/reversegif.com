import { switchDesign } from '../lib/design';

// Footer link. On the new look everyone sees "Use previous design". On the old
// look only people who switched themselves see "Use new design" (CSS keys off
// html[data-design-choice="old"]), so the returning_old control group is left
// untouched.
export default function DesignSwitchLink() {
  return (
    <>
      <button type="button" className="rg-new-only rg-link-button rg-footer-switch" onClick={() => switchDesign('old', 'footer')}>
        Use previous design
      </button>
      <button type="button" className="rg-chose-old-only rg-link-button rg-footer-switch" onClick={() => switchDesign('new', 'footer')}>
        Use new design
      </button>
    </>
  );
}

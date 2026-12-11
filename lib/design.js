// Style refresh A/B test ("new" look vs "old" look).
//
// How it works:
// - An inline script in pages/_document.js (DESIGN_BOOT_SCRIPT below) runs
//   before the first paint. It decides which look this browser gets and sets
//   <html data-design="new|old">. Both looks ship in the same HTML; the new
//   look is a CSS layer in styles/design-new.css that only applies under
//   html[data-design="new"], so the old look stays exactly as it was.
// - First-time visitors get the new look. Returning visitors (they already
//   have a GA cookie or our own "seen" flag) are split 50/50 once, and the
//   result is saved in localStorage so they keep the same look.
// - Anyone can switch with "Use previous design" (notice bar or footer).
//   Their choice is saved and overrides the split.
// - GA4: user properties design_group and design_variant are set before the
//   first page_view; events design_assigned and design_switch are sent.

export const KEYS = {
  seen: 'rg_seen',
  group: 'rg_design_group', // first_visit_new | returning_new | returning_old
  choice: 'rg_design_choice', // new | old (set only when the visitor switches)
  noticeDismissed: 'rg_design_notice_dismissed',
};

// Runs inline in <head>, before GA and before paint. Keep it small and ES5.
export const DESIGN_BOOT_SCRIPT = `(function(){
var d=document.documentElement;
try{
var ls=window.localStorage;
var seen=ls.getItem('${KEYS.seen}');
var returning=!!seen||/(^|;\\s*)_ga=/.test(document.cookie);
var group=ls.getItem('${KEYS.group}');
var assigned=false;
if(group!=='first_visit_new'&&group!=='returning_new'&&group!=='returning_old'){
group=returning?(Math.random()<0.5?'returning_new':'returning_old'):'first_visit_new';
ls.setItem('${KEYS.group}',group);
assigned=true;
}
ls.setItem('${KEYS.seen}','1');
var choice=ls.getItem('${KEYS.choice}');
if(choice!=='new'&&choice!=='old'){choice=null;}
var variant=choice||(group==='returning_old'?'old':'new');
d.setAttribute('data-design',variant);
if(choice){d.setAttribute('data-design-choice',choice);}
if(group==='returning_new'&&!choice&&!ls.getItem('${KEYS.noticeDismissed}')){d.setAttribute('data-design-notice','show');}
window.__rgDesign={group:group,choice:choice,variant:variant,assigned:assigned};
}catch(e){
d.setAttribute('data-design','old');
window.__rgDesign={group:'unknown',choice:null,variant:'old',assigned:false};
}
})();`;

// Runs inline right before gtag('config'), so the first page_view carries the
// user properties.
export const DESIGN_GA_SNIPPET = `if(window.__rgDesign){
gtag('set','user_properties',{design_group:window.__rgDesign.group,design_variant:window.__rgDesign.choice?('chose_'+window.__rgDesign.choice):window.__rgDesign.variant});
if(window.__rgDesign.assigned){gtag('event','design_assigned',{design_group:window.__rgDesign.group});}
}`;

const currentVariant = () => {
  if (typeof document === 'undefined') return 'old';
  return document.documentElement.getAttribute('data-design') === 'new' ? 'new' : 'old';
};

export function getDesignState() {
  if (typeof window === 'undefined' || !window.__rgDesign) {
    return { group: 'unknown', choice: null, variant: 'old' };
  }
  return { ...window.__rgDesign, variant: currentVariant() };
}

// where: 'notice' | 'footer'
export function switchDesign(to, where) {
  if (typeof window === 'undefined') return;
  const from = currentVariant();
  if (to !== 'new' && to !== 'old') return;
  const d = document.documentElement;
  try {
    window.localStorage.setItem(KEYS.choice, to);
    window.localStorage.setItem(KEYS.noticeDismissed, '1');
  } catch (e) {
    // Storage blocked: the switch still applies for this page view.
  }
  d.setAttribute('data-design', to);
  d.setAttribute('data-design-choice', to);
  d.removeAttribute('data-design-notice');
  const group = window.__rgDesign ? window.__rgDesign.group : 'unknown';
  if (window.__rgDesign) {
    window.__rgDesign.choice = to;
    window.__rgDesign.variant = to;
  }
  if (window.gtag) {
    window.gtag('set', 'user_properties', { design_variant: 'chose_' + to });
    window.gtag('event', 'design_switch', {
      from,
      to,
      location: where,
      design_group: group,
      transport_type: 'beacon',
    });
  }
}

export function dismissDesignNotice() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KEYS.noticeDismissed, '1');
  } catch (e) {
    // ignore
  }
  document.documentElement.removeAttribute('data-design-notice');
  if (window.gtag) {
    const group = window.__rgDesign ? window.__rgDesign.group : 'unknown';
    window.gtag('event', 'design_notice_dismiss', { design_group: group });
  }
}

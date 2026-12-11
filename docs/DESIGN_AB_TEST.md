# Style refresh A/B test

The site ships two looks in the same HTML:

- **old**: the original styling, unchanged.
- **new**: the refreshed styling (Inter, one indigo accent, flat background,
  one card style, line icons). It is a CSS layer in `styles/design-new.css`
  that only applies under `html[data-design="new"]`.

## Who gets which look

An inline script in `pages/_document.js` (from `lib/design.js`) runs before
the first paint and sets `<html data-design="...">`:

| Visitor | How we tell | Look | `design_group` |
|---|---|---|---|
| First visit | no `_ga` cookie and no `rg_seen` flag | new | `first_visit_new` |
| Returning, first time we see them | has `_ga` cookie or `rg_seen` | 50/50, saved | `returning_new` or `returning_old` |
| Anyone who clicked a switch | `rg_design_choice` in localStorage | their choice | unchanged |

Returning visitors on the new look see a slim notice under the header with
"Use previous design" and a dismiss button. Everyone on the new look has a
"Use previous design" link in the footer. People who switched to the old look
get a "Use new design" link in the footer; the `returning_old` control group
sees no link, so its experience is exactly the old site.

## GA4

- User property `design_group`: `first_visit_new`, `returning_new`, `returning_old`.
- User property `design_variant`: `new`, `old`, `chose_old`, `chose_new`.
- Event `design_assigned` (param `design_group`): once, when a browser is first bucketed.
- Event `design_switch` (params `from`, `to`, `location` = `notice` or `footer`, `design_group`).
- Event `design_notice_dismiss` (param `design_group`).

One-time setup in GA4 (Admin > Custom definitions):
- User-scoped custom dimensions: `design_group`, `design_variant`.
- Event-scoped custom dimensions: `from`, `to`, `location`.

## Reading the results (after 2 to 4 weeks)

1. **Switch-back rate**: users with `design_group = returning_new` who fired
   `design_switch` with `to = old`, divided by all `returning_new` users.
2. **Did the new look hurt usage?** Compare `returning_new` vs `returning_old`
   on GIFs processed per user (the existing `media-processing` "... Completed"
   events) and on engaged sessions.
3. **Ad revenue**: AdSense doesn't see GA4 user properties directly; compare
   page RPM by `design_group` with GA4's AdSense integration (Publisher ad
   revenue by user property), or compare totals before and after.

## Ending the test

- Keep new for everyone: set `variant` to `'new'` in `DESIGN_BOOT_SCRIPT`
  (or stop assigning `returning_old`), and later fold the CSS layer into the
  components.
- Keep old: remove the boot script and `styles/design-new.css` import.

---
name: web-accessible-components
description: "Accessibility through native HTML: semantic elements before ARIA, details and summary, exclusive accordions, inert, focus management and :focus-visible, keyboard operability, live regions for status and error announcements, hidden=until-found for searchable collapsed content, respecting user text size, contrast, forced colors, and reduced motion. Use when building interactive components, managing focus, announcing changes, collapsing content, or reviewing ARIA-heavy custom widgets."
---

# Accessible Components

The first rule of ARIA is to use a native element instead. Native controls
come with roles, names, states, focus, and keyboard behavior that every
assistive technology already understands. Add ARIA only for what HTML cannot
express.

## Status at writing (verify)

| Feature | Status |
|---|---|
| `<details>`/`<summary>`, `<dialog>`, landmarks, `:focus-visible` | Widely available |
| `inert` | Widely available |
| `<details name="…">` exclusive accordion | Baseline 2024 |
| `hidden="until-found"`, `beforematch` | Limited (enhancement) |
| `forced-colors`, `prefers-contrast` media queries | Check per query |

## MANDATORY

- Every interactive element is reachable and operable with the keyboard
  alone, in a logical order, with a visible focus indicator.
- Every control has an accessible name; icon-only buttons have
  `aria-label` or visually hidden text.
- Use `<button>` for actions and `<a href>` for navigation. Never a `div`
  or `span` with a click handler.
- Do not remove focus outlines without a `:focus-visible` replacement of
  at least the same visibility.
- Content hidden from sight is hidden from assistive technology too, and
  vice versa (`hidden`, `inert`, or both).

## Patterns

Disclosure and accordion without JavaScript:

```html
<details name="faq"><summary>Shipping</summary><p>…</p></details>
<details name="faq"><summary>Returns</summary><p>…</p></details>
```

The shared `name` makes them exclusive (one open at a time).

Make content behind a custom overlay unreachable:
`main.inert = true` while it is open (native `showModal()` does this for
you).

Announce status and errors:

```html
<div role="status" aria-live="polite" class="visually-hidden" id="announcer"></div>
```

```js
announcer.textContent = "";            // reset so repeats are announced
requestAnimationFrame(() => { announcer.textContent = "3 results"; });
```

The live region must exist in the DOM before its text changes. Use
`role="alert"` only for urgent, interrupting messages. After a failed form
submit, move focus to an error summary with links to each invalid field.

Collapsed content the browser's find-in-page can reveal (enhancement):

```html
<div hidden="until-found" id="panel">…</div>
```

Listen for `beforematch` to update the toggle's `aria-expanded`.

Respect preferences:

```css
@media (prefers-reduced-motion: reduce) { * { animation-duration: .01ms !important; transition-duration: .01ms !important; } }
@media (forced-colors: active) { .button { border: 1px solid ButtonText; } }
html { font-size: 100%; } /* sizes in rem so the user's setting scales text */
```

Roving focus for composite widgets (toolbar, tabs, grid): one tab stop,
arrow keys move focus, `tabindex="0"` on the active item and `-1` on the
rest.

## Red flags

- `div`/`span` with `onclick`, `role="button"` added to fix it, and no key
  handling.
- `tabindex` greater than 0.
- `outline: none` with no replacement.
- `aria-hidden="true"` on focusable content, or ARIA roles that contradict
  the element (`<button role="link">`).
- Live regions created at the same moment as their message (not announced).
- Custom accordions with hand-written `aria-expanded` toggling where
  `<details>` works.
- Placeholder as label; errors shown only by color.
- Text sized in `px` that does not scale; content clipped at 200% zoom.

## Testing notes

- Query by role and name in tests (`getByRole`); a test that cannot find
  the element by role has found an accessibility bug.
- Run an automated scan (axe) in component and end-to-end tests, and know
  it finds only part of the problems.
- Drive at least one end-to-end path by keyboard only (Tab, Shift+Tab,
  Enter, Space, Esc, arrows), asserting where focus lands.
- Assert live-region text after the action that should announce.

## Related

- `../DialogsAndPopovers/dialogsAndPopovers.md` — modal focus and inert.
- `../Forms/forms.md` — labels and error messages.
- `../../UIUX/README.md` — accessibility decisions in the design record.

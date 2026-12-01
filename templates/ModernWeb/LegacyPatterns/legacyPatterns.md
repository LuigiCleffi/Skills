---
name: web-legacy-patterns
description: "Catalog of legacy front-end patterns and their modern platform replacements, each with a search pattern and a keep/drop rubric: JS textarea auto-resize, Enter submit without IME guard, :invalid on load, missing autocomplete, hand-rolled light dismiss and popovers, max-height accordions, parent class toggling, duplicated dark-mode blocks, CDN scripts without SRI, scroll-listener effects, unload handlers, lazy-loading libraries, innerHTML with untrusted data, and utility libraries the platform replaces. Use when modernizing a codebase with no named target, reviewing a front-end diff for legacy patterns, or deciding whether a flagged pattern should stay."
---

# Legacy Patterns

A search finds candidates; only a rubric check makes a finding. Every row
below has a pattern to search for, the modern replacement, and the
conditions under which the legacy code should **stay**. Never report a
match without checking its rubric, and never rewrite code the user did not
ask to change.

## When to use

- **Open-ended modernization** ("modernize the front end", "remove old
  patterns"): scan, verify, report, then fix only what the user approves.
- **Review** (`review`, `code-review`): check only the changed hunks
  against the rows that apply.
- A named target ("make the dialog close on click outside") goes straight
  to the capability skill; do not run a scan for it.

## Catalog

| # | Search for (ripgrep, adapt to the codebase) | Replace with | Keep when |
|---|---|---|---|
| L1 | `scrollHeight` near `style.height` on a textarea | `field-sizing: content` with min/max block size (`Forms`) | The project's policy excludes Limited features and the JS is the fallback behind detection |
| L2 | `key === "Enter"` / `keyCode === 13` with `submit` or `send`, no `isComposing` | Guard `isComposing \|\| keyCode === 229`; `requestSubmit()` (`Forms`) | The field never accepts text input (a button, a checkbox) |
| L3 | `:invalid` in CSS selectors for fields | `:user-invalid` / `:user-valid` (`Forms`) | The style is meant to show on load (rare: a read-only report) |
| L4 | `type="password"`, `type="email"`, card, address fields with no `autocomplete`, or `autocomplete="off"` on them | Standard `autocomplete` tokens (`Forms`) | The field is not the user's own data (an admin entering someone else's address uses `autocomplete="off"` deliberately) |
| L5 | `event.target === dialog` or backdrop click handlers | `closedby="any"` plus the rect fallback (`DialogsAndPopovers`) | The dialog must not light-dismiss (destructive confirm, unsaved form) |
| L6 | Click listeners whose body only calls `showPopover`/`togglePopover`/`showModal` | `popovertarget` / `commandfor` (`DialogsAndPopovers`) | The handler also does other work (analytics, data loading) that cannot move to the `toggle` event |
| L7 | `position: fixed` + `z-index` modals, manual focus traps | `<dialog>` + `showModal()` (`DialogsAndPopovers`) | A design-system component already wraps `<dialog>` correctly |
| L8 | `max-height: 9999px`, `max-height: 1000px` transitions | `interpolate-size` / `calc-size()` or `::details-content` (`CssLayoutAndStyling`) | The animation is decorative and the project excludes Limited features; then accept no animation rather than the hack where possible |
| L9 | `parentElement.classList`/`closest(...).classList` toggled from a child's change event | `:has()` (`CssLayoutAndStyling`) | The class drives JS behavior, not only styling |
| L10 | Two or more `prefers-color-scheme` blocks repeating the same properties | `color-scheme` + `light-dark()` tokens (`CssLayoutAndStyling`) | The blocks change layout or images, not only colors |
| L11 | `<script src="https://` (other origin) with no `integrity` | SRI + `crossorigin`, pinned version, or self-host (`SecurityAndIdentity`) | The URL is a versionless service script that cannot be hashed (analytics loaders); document it and restrict it with CSP |
| L12 | `addEventListener("scroll"` reading `getBoundingClientRect`/`offsetTop` | `IntersectionObserver`, scroll-driven animations (`MotionAndTransitions`) | It is the documented fallback behind `@supports` |
| L13 | `addEventListener("unload"` / `onunload` | `visibilitychange` / `pagehide` + `sendBeacon` (`Performance`) | Never: remove it |
| L14 | A lazy-loading library or `data-src` swapping | `loading="lazy"` with dimensions (`Performance`) | Lazy-loading backgrounds or non-image content the attribute does not cover |
| L15 | `innerHTML =` / `insertAdjacentHTML` with non-constant data | `textContent`, `setHTML`, or a sanitizer (`SecurityAndIdentity`) | The string is a compile-time constant or from a trusted template engine that escapes |
| L16 | `JSON.parse(JSON.stringify(`, `lodash`, `moment`, `uuid` imports in browser code | Built-ins (`ModernJavaScriptApis`) | The library is used widely and replacing it is not in scope; report once as a follow-up, not per file |
| L17 | `div`/`span` with `onClick` / `role="button"` | `<button>` (`AccessibleComponents`) | Never for actions; links use `<a href>` |
| L18 | Custom accordion toggling `aria-expanded` | `<details>`/`<summary>`, `name` for exclusive (`AccessibleComponents`) | The design needs behavior `<details>` cannot express (animated height where unsupported is not such a case) |
| L19 | `ResizeObserver`/`innerWidth` choosing component layout | Container queries (`CssLayoutAndStyling`) | The size drives logic (virtualization, canvas resolution), not layout |
| L20 | Positioning library (`@popperjs`, `floating-ui`) for a simple dropdown or tooltip | Anchor positioning + small fallback (`DialogsAndPopovers`) | Complex cases (virtual elements, nested scroll containers) or the policy excludes Limited features |

## Workflow

1. **Scope.** Confirm the folders and file types; skip `node_modules`,
   build output, vendored code, and generated files.
2. **Search.** Run the patterns for the rows that fit the stack. Frameworks
   spell attributes differently (`onClick`, `autoComplete`, `v-on:click`);
   adapt the pattern.
3. **Verify.** Open each match and apply its "Keep when" column, plus the
   project's support policy (`../BaselinePolicy/baselinePolicy.md`). Drop
   what should stay.
4. **Report** before changing anything: row ID, file and line, the
   replacement, its Baseline status, and whether it is a safe swap or needs
   a fallback. Group by row; most valuable first (accessibility and
   security, then performance, then code removal).
5. **Fix** only what the user approves, one row at a time, reading the
   capability skill first; keep or add tests; search again to confirm the
   row is gone.

## Red flags

- Rewriting matches without checking "Keep when".
- A modernization that drops a fallback the project's policy requires.
- One giant diff mixing several rows; a row per commit is reviewable.
- Reporting pure syntax preferences as findings.

## Testing notes

- Before replacing a pattern, make sure a test covers the behavior
  (closing, submitting, announcing); write one first if not (`tdd`).
- After the change, the same test must pass in every browser the project
  supports, including the fallback path.

## Related

- `../BaselinePolicy/baselinePolicy.md` — whether the replacement needs a fallback.
- `../../CleanCode/README.md` — removing dead code after the swap.

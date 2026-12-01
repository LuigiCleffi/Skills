---
name: web-css-layout
description: "Modern CSS layout and styling: container queries, subgrid, :has() parent and state selectors, native nesting, cascade layers and @scope, light-dark() and color-scheme for dark mode, oklch and color-mix for color, text-wrap balance and pretty, logical properties, clamp fluid sizing, interpolate-size and calc-size for animating to auto, and scrollbar styling. Use when making components responsive, styling a parent from child state, theming, choosing colors, tuning typography, or reviewing CSS that relies on JavaScript or hacks."
---

# CSS Layout and Styling

CSS now answers most of the questions that used to need JavaScript: how big
is my container, is my child checked, which theme is active, how tall is
`auto`. Prefer the CSS answer; it runs off the main thread and cannot drift
out of sync with state.

## Status at writing (verify)

| Feature | Status |
|---|---|
| Grid, flexbox `gap`, `aspect-ratio`, logical properties, `clamp()` | Widely available |
| `@layer`, `:is()`, `:where()` | Widely available |
| Container size queries, `cqi` units | Widely available |
| `oklch()`, `color-mix()` | Widely available |
| Subgrid, `:has()`, native nesting | Baseline 2023 |
| `light-dark()`, `text-wrap: balance` | Baseline 2024 |
| `@property` | Baseline 2024 |
| `@scope` | Newer; check |
| `scrollbar-color`, `scrollbar-gutter` | Check (Safari late) |
| `text-wrap: pretty`, `text-box` trim | Limited (enhancement) |
| `interpolate-size`, `calc-size()` | Limited (enhancement) |
| Container style queries | Limited |

## Patterns

Components that respond to their space, not the viewport:

```css
.card-list { container-type: inline-size; }
@container (inline-size > 40rem) { .card { grid-template-columns: 12rem 1fr; } }
```

Viewport media queries stay for page-level layout; components use container
queries so they work in a sidebar and in a main column.

Align nested content across siblings with subgrid:

```css
.cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr)); }
.card  { display: grid; grid-row: span 3; grid-template-rows: subgrid; }
```

Style from state with `:has()` instead of toggling classes in JS:

```css
.field:has(input:user-invalid) { --field-border: var(--color-danger); }
.card:has(input[type="checkbox"]:checked) { outline: 2px solid var(--color-accent); }
```

Dark mode with one declaration per color:

```css
:root { color-scheme: light dark; --surface: light-dark(#fff, #111); --text: light-dark(#111, #eee); }
[data-theme="light"] { color-scheme: light; }
[data-theme="dark"]  { color-scheme: dark; }
```

`color-scheme` also themes native controls and scrollbars.

Colors: define tokens in `oklch()` (perceptually even lightness) and derive
states with `color-mix(in oklch, var(--accent), black 15%)` or relative
color syntax, instead of a hand-picked hex per state.

Typography: `text-wrap: balance` on headings, `text-wrap: pretty` on
paragraphs (both enhancements); fluid sizes with
`clamp(1rem, 0.9rem + 0.5vw, 1.25rem)` keep `rem` so user zoom still works.

Cascade control: `@layer reset, base, components, utilities;` makes order
explicit and ends specificity fights; `@scope (.card) to (.card-content)`
limits a component's reach.

Animate to `auto` height (accordion, disclosure):

```css
:root { interpolate-size: allow-keywords; }
details::details-content { block-size: 0; overflow: clip; transition: block-size .25s, content-visibility .25s allow-discrete; }
details[open]::details-content { block-size: auto; }
```

Where unsupported it opens without animation, which is acceptable.

## Fallbacks

- Most features above are enhancements: write the simple layout first,
  then the enhanced one inside `@supports`.
- `:has()` used for critical state: keep it, it is Baseline; do not add JS
  class toggling "just in case" unless the policy excludes 2023 features.
- Container queries: the component's narrow layout is the default; the
  query adds the wide one.

## Red flags

- `ResizeObserver` or `window.innerWidth` checks in JS to choose a
  component's layout (container queries).
- JS that walks up to add a class to a parent because a child changed
  (`:has()`).
- `max-height: 9999px` transitions for accordions.
- Two full `prefers-color-scheme` blocks duplicating every color
  (`light-dark()` and tokens).
- Magic-number heights or negative margins to align card rows (subgrid).
- Rising specificity, `!important` chains, or `#id` selectors to win the
  cascade (`@layer`).
- Hex colors per state copied by hand; contrast unchecked.
- `px` font sizes that ignore user settings; `vw`-only font sizes that
  break zoom.
- Physical properties (`margin-left`) in a product that supports
  right-to-left languages (logical properties).
- A CSS preprocessor added only for nesting or variables.

## Testing notes

- Visual and layout checks belong to `ui-review`: four widths, both themes,
  and container widths (render the component in a narrow and a wide slot).
- In component tests, assert computed state you rely on
  (`getComputedStyle(el).borderColor`) only for behavior, not for every
  style.
- Check contrast of both themes with an accessibility scan.

## Related

- `../MotionAndTransitions/motionAndTransitions.md` — transitions and scroll-driven effects.
- `../AccessibleComponents/accessibleComponents.md` — contrast and text size.
- `../../UIUX/README.md` — responsive and visual design decisions.

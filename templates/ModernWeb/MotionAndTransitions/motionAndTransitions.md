---
name: web-motion
description: "Native motion on the web: same-document and cross-document View Transitions, @starting-style and allow-discrete for entry and exit, scroll-driven animations (scroll() and view() timelines), scroll snap and scroll-snap events for carousels, individual transform properties, the Web Animations API, and prefers-reduced-motion. Use when animating elements in or out, transitioning between views or pages, building scroll-linked effects, parallax, or carousels, or reviewing animation code built on JS libraries and scroll listeners."
---

# Motion and Transitions

Animate with CSS and the platform's transition APIs first. They run on the
compositor, survive main-thread jank, and stop cleanly. Every motion has a
reduced-motion answer.

## Status at writing (verify)

| Feature | Status |
|---|---|
| CSS transitions and animations, Web Animations API | Widely available |
| `translate`, `rotate`, `scale` properties | Widely available |
| Scroll snap | Widely available |
| `@starting-style`, `transition-behavior: allow-discrete` | Baseline 2024 |
| Same-document View Transitions (`document.startViewTransition`) | Newly available (2025) |
| Cross-document View Transitions (`@view-transition { navigation: auto }`) | Limited |
| Scroll-driven animations (`animation-timeline`) | Limited |
| `scrollsnapchange` / `scrollsnapchanging` events | Limited |
| CSS carousel pseudo-elements (`::scroll-button`, `::scroll-marker`) | Limited; volatile |

## MANDATORY

- Respect `prefers-reduced-motion: reduce`: remove large movement,
  parallax, and auto-advancing; keep opacity fades if helpful.
- Motion never carries the only signal of a state change.
- Auto-playing or auto-advancing motion has a pause control.

## Patterns

Same-document view transition with a fallback built in:

```js
function updateView(apply) {
  if (!document.startViewTransition) return apply();
  return document.startViewTransition(apply);
}
```

```css
.product-image { view-transition-name: product; }
::view-transition-old(root), ::view-transition-new(root) { animation-duration: .2s; }
@media (prefers-reduced-motion: reduce) { ::view-transition-group(*) { animation: none; } }
```

Names must be unique on the page at transition time; for lists, set
`view-transition-name` only on the clicked item, or use
`view-transition-class` for shared styling.

Multi-page sites, no JavaScript (enhancement):

```css
@view-transition { navigation: auto; }
```

Entry animation when an element appears (including `display: none` →
block): see the `@starting-style` pattern in
`../DialogsAndPopovers/dialogsAndPopovers.md`.

Scroll progress and reveal without scroll listeners:

```css
@supports (animation-timeline: scroll()) {
  .progress { animation: grow linear both; animation-timeline: scroll(root); }
  .reveal   { animation: fade-in linear both; animation-timeline: view(); animation-range: entry 0% cover 30%; }
}
@keyframes grow { from { scale: 0 1; } to { scale: 1 1; } }
```

Carousel: a horizontal scroller with `scroll-snap-type: x mandatory`,
`scroll-snap-align: start` on slides, real buttons that call
`scrollBy`, and `IntersectionObserver` (or `scrollsnapchange` where
supported) to sync the active indicator. Native scrolling keeps touch,
trackpad, and keyboard working.

## Fallbacks

- View Transitions missing: the update happens instantly (the helper above).
- Scroll-driven animations missing: the element is shown in its final state
  (default styles outside `@supports`); for critical scroll state use
  `IntersectionObserver`, never a raw `scroll` listener doing layout reads.
- Scroll-snap events missing: `IntersectionObserver` with a threshold.

## Red flags

- A JS animation library added for fades, slides, or page transitions the
  platform covers.
- `scroll` listeners that read layout (`getBoundingClientRect`,
  `offsetTop`) on every event for reveal or parallax effects.
- Animating `top`, `left`, `width`, or `height` instead of `translate`,
  `scale`, or `opacity`.
- `setTimeout` used to wait for a `display` change before animating
  (`@starting-style`).
- A carousel built on `transform` with custom touch handling instead of
  native scroll and snap.
- No reduced-motion handling, or reduced motion handled only in JS.
- Duplicate `view-transition-name` values (the transition is skipped).

## Testing notes

- Run end-to-end tests with `reducedMotion: "reduce"` so assertions do not
  race animations, and test that the reduced path keeps the content.
- Await `transition.finished` (View Transitions) or
  `element.getAnimations()` promises instead of sleeping.
- Assert the outcome (new view visible, active slide indicator), not the
  animation frames.

## Related

- `../CssLayoutAndStyling/cssLayoutAndStyling.md` — animating to `auto`.
- `../Performance/performance.md` — compositor-friendly work and INP.
- `../../JavaScript/Browser/DocumentObjectModel/documentObjectModel.md` — layout thrashing.

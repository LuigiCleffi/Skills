---
name: web-performance
description: "Front-end performance with platform features: Core Web Vitals (LCP, INP, CLS), image loading (loading=lazy, fetchpriority, srcset and sizes, AVIF and WebP, width and height), resource hints and preload, speculation rules for instant navigation, script loading, breaking up long tasks with scheduler.yield, Long Animation Frames for diagnosing INP, content-visibility, bfcache, and reliable exit beacons with sendBeacon or fetchLater. Use when making pages or images load faster, fixing slow interactions or layout shift, preloading the next page, or sending analytics on page exit."
---

# Performance

Measure first, then let the browser do the work: tell it what matters
(priority), what can wait (lazy, deferred, off-screen), and what comes next
(speculation). Most wins are attributes, not code.

## Status at writing (verify)

| Feature | Status |
|---|---|
| `loading="lazy"` (images, iframes), `srcset`/`sizes`, `decoding` | Widely available |
| `<link rel="preload">`, `preconnect`, `modulepreload` | Widely available |
| `sendBeacon`, `visibilitychange`, `pagehide` | Widely available |
| AVIF | Widely available |
| `fetchpriority` | Baseline 2024 |
| `content-visibility: auto` | Baseline 2024 |
| Speculation rules (`<script type="speculationrules">`) | Limited (enhancement; ignored elsewhere) |
| `scheduler.yield()`, `scheduler.postTask()` | Limited |
| Long Animation Frames API | Limited (diagnostic) |
| `fetchLater()` | Limited; check status |

## Targets

LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 at the 75th percentile of real
users. Measure field data (`web-vitals` library or RUM) and reproduce in
the lab with a throttled profile. Do not claim a speedup without a before
and after number.

## Patterns

The LCP image is never lazy and is prioritized:

```html
<img src="hero.avif" width="1200" height="600" alt="…"
     fetchpriority="high" decoding="async">
<img src="thumb.avif" width="320" height="240" alt="…" loading="lazy">
```

Always set `width` and `height` (or `aspect-ratio`) to prevent layout
shift. Serve responsive images with `srcset` and an honest `sizes`.

Instant next navigation (enhancement):

```html
<script type="speculationrules">
{ "prerender": [{ "where": { "href_matches": "/products/*" }, "eagerness": "moderate" }],
  "prefetch":  [{ "where": { "href_matches": "/*" }, "eagerness": "conservative" }] }
</script>
```

Exclude logout, add-to-cart, and any URL with side effects on GET. Delay
analytics until `document.prerendering` is false (`prerenderingchange`).

Break up long tasks so input is handled between chunks:

```js
async function yieldToMain() {
  if (globalThis.scheduler?.yield) return scheduler.yield();
  return new Promise((resolve) => setTimeout(resolve, 0));
}
for (const item of items) {
  process(item);
  if (performance.now() - start > 50) { await yieldToMain(); start = performance.now(); }
}
```

For INP: give visual feedback first, then do the work after a yield; move
heavy computation to a Web Worker. Diagnose with the Long Animation Frames
API (`PerformanceObserver` type `long-animation-frame`), which names the
scripts responsible.

Skip rendering off-screen sections:

```css
.section { content-visibility: auto; contain-intrinsic-size: auto 800px; }
```

Exit beacons:

```js
addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") navigator.sendBeacon("/analytics", payload);
});
```

Do not use `unload` (blocks the back/forward cache and is unreliable on
mobile). `fetchLater()` is a newer option where supported: the browser
sends it even if the page is killed; its pending payloads share a small
quota (on the order of 64 KB per origin), so batch and keep them small.

Keep pages bfcache-eligible: no `unload` listeners, no
`Cache-Control: no-store` on ordinary pages, close open connections on
`pagehide`.

Scripts: `type="module"` or `defer`; `async` only for independent scripts;
third-party tags loaded after the main content; `<link rel="preconnect">`
to at most a few critical origins.

## Red flags

- `loading="lazy"` on the LCP image, or the LCP image injected by JS.
- Images without dimensions; ads or embeds inserted above content.
- A JS lazy-loading library where `loading="lazy"` works.
- `unload` handlers; analytics sent with synchronous XHR on exit.
- One long event handler doing all the work before any paint.
- `setTimeout(fn, 0)` loops or polling where an observer exists
  (`IntersectionObserver`, `ResizeObserver`).
- Speculation rules that prerender URLs with side effects.
- Every resource preloaded "to be safe" (preload competes for bandwidth).
- Performance claims with no measurement.

## Testing notes

- Lighthouse or WebPageTest runs in CI for regressions, with budgets; treat
  lab numbers as trends, field data as truth.
- In Playwright, read `PerformanceObserver` entries or the `web-vitals`
  callbacks to assert CLS stays under the budget on key pages.
- Unit-test chunked work with a fake `scheduler` and assert it yields.

## Related

- `../MotionAndTransitions/motionAndTransitions.md` — compositor-only animation.
- `../../JavaScript/Browser/HandlingEvents/handlingEvents.md` — debounce, throttle, workers.
- `../../JavaScript/Browser/JavaScriptAndTheBrowser/javaScriptAndTheBrowser.md` — script loading.

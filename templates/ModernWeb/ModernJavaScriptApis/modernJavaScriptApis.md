---
name: web-modern-js-apis
description: "Built-in JavaScript and Web APIs that replace utility libraries in browser code: structuredClone, Object.groupBy and Map.groupBy, array toSorted and findLast, Set methods, Iterator helpers, Promise.withResolvers, AbortController and AbortSignal.timeout and any, URL and URLSearchParams, URL.canParse, Intl formatting, Temporal for dates, crypto.randomUUID, and BroadcastChannel. Use when reaching for lodash, moment, date-fns, uuid, a deep clone, or a hand-written helper in browser or shared code, or reviewing a new dependency."
---

# Modern JavaScript and Web APIs

Before adding a dependency or writing a helper, check whether the language or
the platform already has it. A built-in costs zero bytes and never needs a
security update from the project.

## Replace with the built-in

| Instead of | Use | Status at writing (verify) |
|---|---|---|
| `JSON.parse(JSON.stringify(x))`, `_.cloneDeep` | `structuredClone(x)` (keeps `Date`, `Map`, `Set`; not functions or DOM nodes) | Widely available |
| `_.groupBy` | `Object.groupBy(items, fn)`, `Map.groupBy` | Baseline 2024 |
| `[...a].sort()` to avoid mutation | `a.toSorted()`, `toReversed()`, `toSpliced()`, `with(i, v)` | Widely available |
| `a[a.length - 1]` | `a.at(-1)`; `findLast`, `findLastIndex` | Widely available |
| `_.uniq`, `_.intersection` | `new Set(a)`; `a.union(b)`, `intersection`, `difference`, `isSubsetOf` | Set methods Baseline 2024 |
| lazy-chain libraries over iterators | Iterator helpers: `iter.map().filter().take()` | Newly available (2025) |
| `new Promise` with captured resolvers | `Promise.withResolvers()` | Baseline 2024 |
| manual timeout races | `AbortSignal.timeout(ms)`, `AbortSignal.any([a, b])` | Widely / Baseline 2024 |
| `try { new URL(s) } catch` | `URL.canParse(s)`, `URL.parse(s)` | canParse Baseline 2023; parse newer |
| query-string libraries | `URLSearchParams` | Widely available |
| `moment` / formatting helpers | `Intl.DateTimeFormat`, `NumberFormat`, `RelativeTimeFormat`, `ListFormat`, `PluralRules`, `Segmenter` | Widely available |
| date arithmetic libraries | `Temporal` (`PlainDate`, `ZonedDateTime`, `Duration`) | Limited; check, polyfill only where missing |
| `uuid` package | `crypto.randomUUID()` (secure contexts) | Widely available |
| tab-sync via `storage` events | `BroadcastChannel` | Widely available |
| `Object.keys(o).forEach` in hot paths for checks | `Object.hasOwn(o, k)` | Widely available |

## Patterns

Cancellable fetch with a timeout and a user cancel:

```js
const userCancel = new AbortController();
const response = await fetch(url, {
  signal: AbortSignal.any([userCancel.signal, AbortSignal.timeout(8000)]),
});
```

Distinguish `TimeoutError` from `AbortError` by `error.name`.

Money and dates for display always go through `Intl` with the user's
locale; never concatenate currency symbols or hand-format dates.

Temporal, adopted safely: use it where the runtime has it, and load a
polyfill conditionally (`if (!globalThis.Temporal) await import(...)`);
keep `Date` only at boundaries (APIs, storage) and convert once.

## Red flags

- A new utility dependency for one function the platform provides.
- `JSON.parse(JSON.stringify())` for cloning (drops `Date`, `undefined`,
  `Map`; throws on cycles).
- In-place `sort()` or `reverse()` on arrays that came from props or state.
- Hand-written `uuid` or ID generation with `Math.random()`.
- Timeouts built from `Promise.race` with timers that are never cleared.
- `moment` added to a new project; manual date math across time zones.
- Formatting numbers, currency, or plurals with string concatenation.

## Testing notes

- Built-ins do not need their own tests; test your use of them at
  boundaries (locale, time zone, DST transitions, rounding).
- Run date and `Intl` tests with a fixed `TZ` and locale, plus at least one
  non-default pair from the edge-case battery.
- Assert abort behavior with fake timers and `AbortSignal.timeout`.

## Related

- `../../JavaScript/Language/DataStructures/dataStructures.md` — copying and comparing.
- `../../JavaScript/Language/AsynchronousProgramming/asynchronousProgramming.md` — cancellation.
- `../../JavaScript/Language/Modules/modules.md` — adding dependencies.

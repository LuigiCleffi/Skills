---
name: web-baseline-policy
description: "Browser support policy for adopting modern web features: Baseline status (Widely available, Newly available, Limited), progressive enhancement versus critical behavior, feature detection, small fallbacks versus polyfills, gating Origin Trial and volatile single-engine features, and recording the project's support policy. Use when deciding whether a web platform feature may be used, writing or reviewing a fallback, or setting the project's browser targets."
---

# Baseline Policy

Every modern feature is adopted with three questions answered: is it
supported where this project's users are, what happens where it is not, and
who agreed to the risk.

## Reading Baseline status

Baseline is the cross-browser status the browser vendors and MDN publish for
each web feature (the `web-features` data, shown on MDN, caniuse, and
webstatus.dev). It counts the core browser set: Chrome, Edge, Firefox, and
Safari, desktop and mobile.

| Status | Meaning | Default rule |
|---|---|---|
| **Widely available** | In every core browser for at least 30 months | Use it. No fallback needed. |
| **Newly available** (Baseline YEAR) | In every core browser since YEAR, under 30 months ago | Use it with the skill's fallback, unless the project's policy accepts Newly available. |
| **Limited availability** | Missing in at least one core engine | Use it only as an enhancement, or with a fallback that keeps the behavior working. |
| **Origin Trial / flag** | Experimental, may change or disappear | Gated: needs the developer's explicit consent. |
| **Volatile** | One engine only and shipped in the last ~3 months, or still changing | Gated: needs the developer's explicit consent. |

The labels in this library were correct when written. Status only moves
toward wider support, so an old label errs on the safe side; confirm it on
MDN or webstatus.dev before you rely on it to **skip** a fallback.

## The project's support policy

Look for it before the first feature decision, in this order: an accepted
ADR the ADR gate routes "browser support" to, the project rules in
`AGENTS.md`, `browserslist` in `package.json` or `.browserslistrc`, the
product plan's target devices. When none exists and the change needs one,
propose one line for the user to confirm and record it as a project rule or
ADR, for example:

> Browser support: Baseline Widely available without fallbacks. Newly
> available features allowed with a fallback of at most 30 lines and no new
> dependency. Limited features only as progressive enhancement. No Origin
> Trial or volatile features.

Never decide the policy silently. A user's stated policy overrides the
defaults in this file.

## Enhancement or critical behavior

Classify each use before writing the fallback.

- **Additive enhancement:** the page works the same without it, only less
  polished or slower. Examples: speculation rules, `text-wrap: pretty`,
  `content-visibility`, a view transition, `scrollbar-color`. Older browsers
  may ignore it. No fallback code; at most an `@supports` guard so nothing
  breaks.
- **Critical behavior:** without it a user cannot complete the task or data
  is lost. Examples: closing a dialog, submitting or validating a form,
  focus management, sending a beacon on page exit, sanitizing HTML. Must
  work in every supported browser, so it gets a tested fallback.

## Feature detection

- CSS: `@supports (selector(:has(a)))`, `@supports (anchor-name: --a)`,
  `@supports (field-sizing: content)`.
- JS: test the exact member you use, never the user agent:
  `"closedBy" in HTMLDialogElement.prototype`,
  `HTMLElement.prototype.hasOwnProperty("popover")`,
  `"scheduler" in window && "yield" in scheduler`,
  `CSS.supports("animation-timeline: scroll()")`,
  `"Translator" in self`.
- Detect once, at module load or in a helper, not in every handler.

## Fallbacks

- Prefer, in order: the platform feature with no fallback (Widely
  available); a small case-specific fallback (tens of lines, no
  dependency) behind feature detection; a polyfill loaded **only** when
  detection fails (`if (!supported) await import("./polyfill.js")`); a
  different design that needs no fallback at all.
- When a fallback would grow past the policy's budget, stop and report the
  trade-off instead of shipping a library to every user.
- A fallback must keep the **MANDATORY** accessibility rules of the
  feature's skill (focus, names, keyboard), not only its look.
- Write the fallback beside the feature with a comment naming the feature
  and its status, so it can be deleted when the feature becomes Widely
  available: `// Fallback for closedby (Limited, 2026). Remove when Widely available.`

## Gated features

Origin Trial, flagged, and volatile features stay out of production code
unless the developer said yes for this project. When one is the best answer:
name it, say its status and risk, offer the stable alternative, and record
the opt-in (project rule or ADR) if the user accepts. An Origin Trial also
needs a token and an expiry date tracked like any other dependency.

## Workflow

1. Find the project's support policy, or propose one.
2. For each feature, look up its status and classify the use as enhancement
   or critical behavior.
3. Enhancement: guard so nothing breaks. Critical: write and test the
   fallback within the budget.
4. Gated: ask before using.
5. Mention in the change summary every Newly available, Limited, or gated
   feature used and how older browsers behave.

## Red flags

- A Limited feature carrying critical behavior with no fallback.
- User-agent sniffing instead of feature detection.
- A polyfill or library loaded unconditionally for a feature most users
  already have.
- A fallback that restores the look but loses keyboard or focus behavior.
- An Origin Trial or single-engine feature shipped without recorded consent.
- Removing a working fallback because the feature "is supported in Chrome".
- A support policy invented in the code review instead of agreed and recorded.

## Testing notes

- Test the fallback path deliberately: stub the detection (delete the
  prototype member, or force the `@supports` branch with a class) in a unit
  or component test.
- When the project supports a browser that lacks the feature, run the
  acceptance test for the critical behavior in that browser (Playwright
  projects for Chromium, Firefox, and WebKit).
- Do not assert on the enhancement itself where it is absent; assert that
  the task still completes.

## Related

- `../LegacyPatterns/legacyPatterns.md` — patterns to replace, with keep/drop rubrics.
- `../../JavaScript/Browser/JavaScriptAndTheBrowser/javaScriptAndTheBrowser.md` — checking browser API support.

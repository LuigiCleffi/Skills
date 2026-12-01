## AI Skills

Before writing, reviewing, or modernizing HTML, CSS, or browser JavaScript,
find the skills that apply to the capability you are about to build in the
table below and read them.

Do not read every skill file by default. Name the **capability** first, in
two to five words, as the platform primitive it really is ("confirmation
modal dialog", "tooltip anchored to button", "auto-growing textarea"), not
as the product feature ("confirm deleting an invoice") or the framework
("React modal"). Split a task that needs several capabilities and look each
one up. Then read only the skills whose "Use when" matches.

These skills exist because training data is full of legacy patterns: an
agent left alone reaches for a JavaScript library, a `div` with a click
handler, or a `max-height: 9999px` hack when the browser now ships the
behavior natively, faster, and with accessibility built in. Each skill names
the native solution, the rules that are **MANDATORY**, the Baseline status to
check, and the smallest responsible fallback. The approach follows the
Modern Web Guidance project stewarded by the Chrome, Edge, Firefox, and MDN
teams; the skills are written for this kit and need no tool or network call.

When `actions/dev.md`, `actions/review.md`, `actions/code-review.md`,
`actions/uiux.md`, or `actions/ui-review.md` are installed, they own the
workflow; these skills define which platform feature to use and how. They
complement `JavaScript/README.md` (how the language and the DOM work) and
`UIUX/README.md` (what the interface should do).

### Start here

| Skill | Use when |
|---|---|
| `./BaselinePolicy/baselinePolicy.md` | **Read first, once per project.** Deciding whether a feature may be used, reading its Baseline status, writing a fallback, gating experimental or single-engine features, or recording the project's browser support policy. |

### Capabilities

| Skill | Use when |
|---|---|
| `./DialogsAndPopovers/dialogsAndPopovers.md` | Building a modal, confirmation, drawer, sheet, menu, dropdown, tooltip, hovercard, toast, or any layer above the page; light dismiss; opening or closing from buttons without JavaScript; positioning a layer next to its trigger. |
| `./Forms/forms.md` | Building or reviewing form fields: validation feedback, autofill and `autocomplete`, sign-in and checkout forms, one-time codes, auto-growing fields, custom selects, switches, sliders, Enter-to-submit, input modes. |
| `./CssLayoutAndStyling/cssLayoutAndStyling.md` | Responsive components, styling a parent from its children, aligning nested grids, dark mode and theme colors, color manipulation, typography and line wrapping, cascade control, nesting, scrollbars, animating to `auto` height. |
| `./MotionAndTransitions/motionAndTransitions.md` | Animating elements in and out, page and view transitions, scroll-linked effects, parallax, carousels and scroll snap, reduced motion. |
| `./Performance/performance.md` | Making pages or images load faster, preloading the next page, prioritizing resources, lazy loading, fixing slow interactions (INP) and long tasks, deferring off-screen rendering, sending analytics reliably on exit. |
| `./AccessibleComponents/accessibleComponents.md` | Choosing native elements over ARIA widgets, keyboard and focus management, making content behind a modal inert, announcing errors and status, searchable collapsed content, respecting user text size and contrast preferences. |
| `./SecurityAndIdentity/securityAndIdentity.md` | Sign-in with passkeys, inserting untrusted HTML, Trusted Types and CSP, third-party scripts and Subresource Integrity, cross-origin messaging, client-side crypto. |
| `./ModernJavaScriptApis/modernJavaScriptApis.md` | Reaching for a utility library (lodash, moment, uuid, deep clone, event emitters) or hand-written helpers for dates, grouping, cloning, cancellation, sets, or URL handling in browser code. |
| `./BuiltInAi/builtInAi.md` | Translating, detecting language, or summarizing text on the device with the browser's built-in AI APIs, instead of or before calling a server model. |
| `./LegacyPatterns/legacyPatterns.md` | Modernizing an existing codebase with no named target, reviewing a diff for legacy front-end patterns, or deciding whether a flagged pattern should be kept. |

# Context for AI: Building on the Modern Web Platform

## 1. The Goal

Use what the browser already does before writing code to imitate it. A
native feature is smaller, faster, keyboard and screen-reader accessible by
default, and maintained by browser vendors instead of by the project. Adopt
it safely: know its support, and give every critical behavior a working path
in the browsers the project supports.

## 2. Defaults

- HTML element or attribute first, CSS second, JavaScript last.
- Native semantics (`<button>`, `<dialog>`, `popover`, `<details>`, form
  validation) before ARIA on a `div`.
- Check Baseline status before adoption: **Widely available** needs no
  fallback; anything else follows the skill's fallback or the project's
  recorded policy (`./BaselinePolicy/baselinePolicy.md`).
- Purely additive enhancements (speculative preloading, `text-wrap:
  pretty`, a nicer transition) may be ignored by older browsers; critical
  behavior (closing a dialog, submitting a form, sending a beacon) never may.
- Fallbacks are small and specific (a few dozen lines, no new dependency) or
  a conditionally loaded polyfill, never a heavy library loaded for everyone.
- Experimental (Origin Trial, behind a flag) and volatile features (one
  engine, shipped in the last few months) need the developer's explicit
  consent.

## 3. How the AI Should Apply It

- In `dev`, before writing UI code, name each capability, read its skill,
  and check the change against its "MANDATORY" rules and "Red flags".
- In `review` and `code-review`, cite the skill and the red flag or the
  `LegacyPatterns` row a finding comes from, and apply that row's keep/drop
  rubric before reporting it.
- In `uiux`, choose native components and interactions where the decision
  record names a component, so `dev` inherits accessible defaults.
- In `ui-review`, check fallbacks in at least one browser that lacks the
  feature, when the project supports one.
- Match the project's framework: keep native attributes when wrapping them
  in components, type them, and guard browser-only code during server-side
  rendering.
- The status labels in these skills were correct when written and only move
  toward wider support; confirm a label against MDN or the Baseline data
  (web-features, webstatus.dev) before relying on it to skip a fallback.

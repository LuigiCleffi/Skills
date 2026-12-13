# Craft Modes

Read this for the visual job in front of you: research, new work, a dense product screen, polish, simplifying, an audit, or exceptional interaction. Pick one mode; combine two only when the job needs both (new work, then polish). Each mode ends with render, compare, correct from `visualDesign.md`.

## Research

For a new screen, a redesign, or a problem the team has not solved before. Skip it for a small fix.

1. Turn the job into one or two concrete questions ("how do people compare three plans on a phone?", "where does a filter panel go on a dense table?").
2. Look first at what the product already has: screens doing a similar job, and screenshots or references the user supplied, which outrank anything else.
3. When that does not answer the question, inspect a few public pages of products that solve the same problem, in the browser pane, and write a short note per example in `docs/design-system/references/`: what it is, the lesson, and what not to copy. One strong example is enough.
4. Turn the lessons into a checkable list for the screen ("the plan price and its period are read together", "filters stay visible while the table scrolls").

Borrow patterns, never another product's branding, imagery, or copy. Say which parts came from an observed example and which are your own judgment, and never claim to have looked at a page you did not open.

## New work

A new screen or an approved redesign.

1. Settle the brief and research (above).
2. Recommend one direction: the audience, the feeling, the density, the focal point, and how the brand shows. Offer alternatives only when the user asks for options. Get the user's approval.
3. Make the target with `designFirst.md` or `mobileApps.md`.
4. Build from the inventory, then render, compare, correct.

## Product screens

Dashboards, tables, back-office tools, settings: screens people work in for hours.

- Open with what needs action now, then the queue, then context. A decorative chart or a welcome banner never comes first.
- Density over decoration: compact rows, aligned numbers, short labels, and the table as the main element, with filters and bulk actions in reach.
- Every number has its unit, its period, and its comparison; a chart answers one stated question or it goes.
- Consistent placement: the same action is in the same place on every screen.

## Polish

The screen works and is close; make it feel finished. Work in this order and stop when the remaining changes are a matter of taste:

1. Alignment: every edge lines up with something; numbers right-aligned in columns.
2. Spacing: one rhythm from the token scale; related items closer than unrelated ones.
3. Type: few sizes, clear weights, comfortable line length, no orphaned single words in headings.
4. Color: only from tokens, accent only for action and state, contrast holding in every state and theme.
5. States: hover, focus, pressed, disabled, loading, and empty all designed, not left at the browser default.
6. Detail: consistent icon size and stroke, radii, borders, and shadows; images sharp at their size.
7. Copy: short, specific, the reader's words.

## Simplify

The screen has too much. For each element, ask what the user loses without it; remove what nobody would miss, merge what repeats, and push the rare to a secondary place (a menu, a details view). Keep one primary action. Simplifying never removes something the specification requires: that is a product question.

## Audit

A read-only report unless the user asked for fixes.

- **Web:** open each screen in the browser pane at a phone and a desktop width, and check hierarchy, alignment, spacing, type, color and contrast, states, the generic look from `visualDesign.md`, and an accessibility scan.
- **Native app:** inspect the running app in a simulator or on a device, with larger text and dark appearance. A web scan does not audit a native app, and a missing device is not a clean result.

Report each finding with the screen, the state and size, a screenshot, what is wrong, why it matters, and the fix, ranked Critical, Improvement, or Suggestion as in `../../actions/ui-review.md`. No scores.

## Exceptional interaction

Only when the user asks for it ("make it exceptional", "go further on this screen"). Pick one enhancement within the requested scope that explains something (a shared-element transition between list and detail, direct manipulation, a meaningful progress moment), build it with the platform's native mechanisms, and keep this kit's motion rules: short durations, exits faster than entrances, nothing moving the user did not cause, and only fades under reduced motion. Keep a plain fallback where the platform lacks support, and check that it costs nothing on a slow device.

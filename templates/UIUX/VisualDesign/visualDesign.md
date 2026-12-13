---
name: uiux-visual-design
description: "How to give a screen real visual quality: set a visual direction, design the screen first as a free local HTML mockup the user can open and change, build it in the project's own stack, and render, compare, and correct the result. Covers web pages, landing pages, dashboards, and mobile apps (React Native, Expo, SwiftUI, UIKit), plus craft modes for research, new work, dense product screens, polish, simplifying, audits, and opt-in exceptional interaction. Needs no account, API key, paid service, or third-party skill. Use when a new screen or redesign needs a visual direction, a screen looks generic or unpolished, the user wants to see a design before code, asks to design, redesign, or polish a page, dashboard, or app, mentions UI taste, AI slop, a mockup, a prototype, or Overdrive, or is designing or building iPhone or Android screens."
---

# Visual Design

The rest of the UI/UX library decides what a screen holds, which states it has, and how it behaves. This skill decides how it looks: a visual direction, a target to build toward, and a check that the built screen matches it. Everything here runs locally with the project's own files and tools. Never sign up for, connect, or pay for a design service, and never ask for an API key to design a screen.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons, the steps, and the cases behind these rules: read only the ones the task needs.

### Rules

- **Recommend one visual direction with its trade-off and get the user's approval** for a new screen or redesign, recording it in `UIUXDecisions.md`.
- **Take the visual target from the first source that exists**: a user-approved target, an existing screen doing the same job, a mockup, or written visual decisions.
- **Build from the component inventory and tokens, never from the mockup's pixels**, proposing a candidate component for any uncovered part.
- **Replace every mockup placeholder with real data, product copy and glossary terms**, and tell the user which placeholders remain.
- **Give each screen one focal point and set hierarchy with size, weight, spacing and position** before using color.
- **Design with the longest, biggest and empty real content**, keeping the established brand unless an approved redesign replaces it.
- **Render the built screen at the target's viewport and compare**, fixing differences in batches for at most three passes, then report what still differs.
- **Keep everything local and free**: no design service, account or API key, and say plainly when rendering was not possible.

### Red flags

- A new visual direction chosen without asking the user.
- The build looks like the target but uses new components the design system already has.
- Lorem ipsum, a fake testimonial, or an invented logo from a mockup reached the build.
- A tab bar or header duplicated inside each screen's code.
- A paid design service, account, MCP server, or API key brought into the work.
- "Matches the design" claimed with no capture of the built screen.
- An endless polish loop that keeps inventing changes after the screen matched.
- Decorative motion added to an ordinary screen nobody asked to make exceptional.

### Decisions to hand off

| Decide | Dev implements | Tdd / acceptance verifies |
|---|---|---|
| The visual direction for a new screen or redesign, and who approved it | Builds toward the recorded direction; no new direction mid-build | Decisions log shows the user's approval |
| The visual target: location, viewport, source, placeholders | Builds the target from inventory components and tokens; replaces placeholders with real data | Side-by-side capture at the target viewport; no placeholder text in the build |
| Parts of the target with no existing component | A candidate component proposed for design review | Review checks no one-off component shipped |
| Mobile navigation structure derived from the screens | One navigator owns the chrome; screens render content only | Navigation tests for back, tab switch, and dismissal |
| The evidence to keep for visual verification | Saves captures with their states and commit | Evidence present in the QA report |

## Playbooks

Read this file first, then only the playbook for the job:

| The job | Playbook |
|---|---|
| A new web screen, landing page, or dashboard the user wants to see before code, or an approved redesign | `designFirst.md`: mockup first, then build |
| New mobile app screens, or mobile screens built from a mockup in React Native, Expo, SwiftUI, or UIKit | `mobileApps.md`: phone mockups, navigation from the screens, native build |
| Research, new work, a dense product screen, polish, simplifying, a visual audit, or "make it exceptional" | `craftModes.md`: one mode per job |

A small fix or a change that reuses an existing pattern with new content needs none of them: follow the visual decisions below and the project's existing screens.

## Precedence

The order is: the user's request and the project's own conventions, then the approved specification and `UIUXDecisions.md`, then `docs/design-system/RULES.md` when it exists, then this skill. Inside that order:

- **The user approves a new direction.** For a new screen or a redesign, recommend one visual direction with its trade-off, ask the user, and record the answer in `UIUXDecisions.md` with its source. Inside a `uiux` run, do not stop for it: record the direction as *proposed*, make the target on it, and put the approval among the open questions the run asks together at the end. Polish inside an established visual system needs no confirmation.
- **A mockup is a picture of intent.** The build is still assembled from the component inventory (`../../actions/uiux.md`, step 2). A part of the mockup no component covers becomes a candidate component for design review, not a one-off. Never a screenshot used as a background.
- **Mockup content is placeholder.** Names, numbers, avatars, quotes, and logos in a mockup are stand-ins; the build uses real data, the product's copy, and the domain glossary's terms. Tell the user which placeholders remain.
- **The mockup draws no new product.** A control or state the specification does not have is a product question, not a design choice. Honest-controls rules apply to the mockup as much as to the code: no disabled button for an unbuilt feature, no fake save.
- **This skill's own check is one input.** `../../actions/ui-review.md` still runs: every state, every width, themes, reload, accessibility, honest controls.

## The visual target

A visual target is needed for a new screen, an approved redesign, or a polish pass with a visible goal. Take it from the first source that exists:

1. A target the user supplied and approved (a screenshot, a sketch, a design file export).
2. An existing screen in the product that already does the same job: match it.
3. A mockup made with `designFirst.md` or `mobileApps.md`.
4. When a mockup is not worth it: the screen block from `../../actions/uiux.md` plus the visual decisions below, written down before the code.

Record the target in `UIUXDecisions.md`: where it is, the viewport it was made at, where it came from, which parts are placeholders, and which decisions it settles.

## Visual decisions

These hold whatever made the target, and they are what every craft pass checks.

- **One focal point.** Each screen has one thing the eye lands on first, and it is the answer or the primary action, not a decoration.
- **Hierarchy before color.** Separate primary from supporting content with size, weight, spacing, and position first; add color only for state, links, and the primary action.
- **A scale, not values.** Spacing, type sizes, and radii come from the project's tokens. A new value is added as a token once, never repeated as a literal.
- **Grouping shows relationships.** Related items sit closer together than unrelated ones; a container is added only when spacing alone does not make the group clear.
- **Effects earn their place.** Gradients, glass, heavy shadows, oversized headings, and illustration each have a job (depth, brand, focus) or they go.
- **Avoid the generic look.** A centered hero with three equal cards, a purple-to-blue gradient, emoji as icons, every card at the same weight, a chart that answers no question: each is a sign the screen was not designed for its users. Replace it with the composition the audience needs.
- **Real content, real lengths.** Design and check with the longest names, the biggest numbers, and the empty case the data allows, in the product's own words.
- **Brand is preserved.** For an extension or polish, keep the established visual system; replace it only in a redesign the user approved.

## Render, compare, correct

1. Build the screen from the inventory, with the target beside it.
2. Render the real screen at the target's viewport once fonts and images load (the browser pane or a headless browser for the web, a simulator or device for an app) and compare it with the target: layout, spacing, type sizes and weights, colors, missing parts.
3. Fix the differences that matter in one batch, then render and compare again. Stop when the screen matches, or after three passes: report what still differs and why instead of claiming a match.
4. Check the other sizes, themes, and states with `../../actions/ui-review.md`, keeping the chosen look.
5. Keep the evidence next to the QA report: the captures, the states and sizes they show, and the commit they were taken from.

A build that compiles, a passing test run, or an AI's opinion is not visual verification. When rendering is unavailable, say so, and separate what was checked in code from what was not seen.

## Related

- `../../actions/uiux.md`: records the direction, the target, and the inventory this skill builds on.
- `../../actions/ui-review.md`: the state, size, theme, and accessibility check after the visual match.
- `../DesignManagement/designManagement.md`: reuse, extend, or create; tokens; platform guidelines.
- `../Implementation/implementation.md`: type, grids, icons, and UI states in code.
- `../Affordance/affordance.md`: honest patterns, contrast, and dark patterns.
- `../ProductDesign/productDesign.md`: wireframe versus prototype, and cutting cognitive load.
- `../Testing/testing.md`: visual regression and accessibility tests.
- `../../ModernWeb/README.md`: native web elements for the interactions the target shows (when installed).

The workflow in this skill and its playbooks draws on ideas from Uizze's `ui-taste` and `ios-design`, UX Pilot's `ui-design`, and designed-by-ai's `design-mobile-apps`, rewritten for this kit to run without their services.

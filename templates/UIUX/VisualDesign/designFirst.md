# Design First: Mockup, Then Build

Read this when the user wants to see a web screen before code, or when a new page, landing page, dashboard, or approved redesign needs a visual target. The mockup is a plain HTML file in the repository that the user can open, comment on, and change, then the spec the build follows. It costs nothing and needs no account.

## 1. Write the brief

Read before you ask. Gather the product, its audience, and the job of each screen from the specification, `UIUXDecisions.md`, the README, the routes, and the existing copy; and the current look from the tokens (CSS custom properties, the Tailwind or theme config), the fonts, the logo, and two or three existing screens. Ask at most one question, and only if the answer changes the design (usually which screens, or phone versus desktop first). Inside a `uiux` run, do not stop for it: take the likelier answer as the working assumption and add the question to the record's open questions.

The brief is a few plain sentences, written into `UIUXDecisions.md`:

- What the product is and who uses this screen, and when.
- What the screen must let them do, and its one primary action.
- The real content: names, numbers, and copy from the specification or realistic examples of them, never lorem ipsum.
- The style direction: "keep our current brand" with the tokens and fonts named, or the direction the user approved for a redesign.
- The viewport: desktop (1440 wide) unless the product is used mostly on phones.

## 2. Make the mockup

Write one folder per page under `docs/design-system/preview/` (`index.html`, `styles.css`, `script.js`, inner pages as nested folders), linking the shared `preview/tokens.css`, as `actions/uiux/design-system.md` describes; ask the user first whether to keep the previews there, unless `docs/design-system/decisions.md` records the answer. A project that keeps prototypes elsewhere keeps them there.

- **Tokens, not values.** Keep the project's tokens as CSS custom properties in `preview/tokens.css`, copied from the real token source with a comment naming that source, and style everything through them. A value the design needs that no token has is marked `/* new token */`, so it becomes a token decision rather than a literal in the build.
- **The project's components, drawn.** Draw each block as the component the inventory names (the same button, the same table, the same card) so the mockup shows what the build will be. A block with no matching component is marked as a candidate with an HTML comment.
- **Semantic HTML.** Real headings, buttons, links, labels, and landmarks, so the mockup can be checked for structure and contrast.
- **No external requests.** No CDN scripts, remote fonts, or hotlinked images: fonts and images come from the project's assets or system fonts, and a missing image is a plain box with its intended size and a label. The page opens offline.
- **States side by side.** When a state changes the layout (empty, error, loading, no permission), add it as another section of the page, switched by `script.js`.
- **Placeholders marked.** Anything invented to make the screen legible (a person's name, a quote, a logo) carries `data-placeholder` so it is easy to find and replace.

Build each screen in one pass, then refine it with small edits. Do not start over for each comment.

## 3. Show it

- Open the mockup in the browser pane, or give the user the file path to open, and take a screenshot at the brief's viewport (the **viewport shot**, what the user sees on load) plus a full-page shot (the **review shot**, to judge everything below the fold).
- Describe each screen in one line and name the choices that need the user's decision (density, emphasis, what comes first).
- Before calling the mockup done, check it like a build: contrast of every text and control pair, clipped or overlapping text, touch targets, and how it reflows at a phone width.
- Change it on the user's comments, and record the approved version (folder and commit) in `UIUXDecisions.md` as the visual target, and the approved direction in `docs/design-system/decisions.md`. Inside a `uiux` run, the paths and shots go in the run's final message with the open questions, and the user's comments come back in the next run.

Show the screens before writing production code. If the user already asked for the build, say you are moving on to it after showing them; otherwise ask which screens to build when that is unclear.

## 4. Build it in the project's stack

The mockup's HTML is the spec for layout, spacing, sizes, color, type, and copy, not code to paste.

1. Find the project's framework, component library, icon set, tokens, and the folder where similar screens live.
2. Map each block to the component the inventory names. Build a new component only for a candidate the design review approved, in the project's style.
3. Use the project's tokens. Add each `/* new token */` once, to the token source, and use it by name.
4. Keep the mockup's structure: block order, grid, gaps, padding, type sizes and weights, and the approved copy.
5. Images: the project's real assets, or the user's. Never link to an outside host from the product's code.
6. Make it work, not only look right: real links, form handling, and the loading, empty, error, and permission states `uiux` recorded.
7. Make it responsive: keep the mockup's layout at its width and follow the recorded layout decisions at the others.
8. Keep it accessible: real buttons and links, labels on inputs, alternative text, visible focus, and the mockup's contrast.
9. Replace every `data-placeholder` with real data or the product's copy, and list any that must stay until content exists.

Then run render, compare, correct from `visualDesign.md`, and tell the user what was built, which files changed, and what could not be matched and why.

## Guardrails

- The mockup lives in the repository and is committed with the decisions it settles; it is not a deliverable that replaces the build.
- Never send the brief or the mockup to an outside service.
- A mockup never adds scope: a block the specification does not call for is removed or sent back as a product question.

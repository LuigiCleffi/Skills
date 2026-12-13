# The design system folder: decisions and page previews

Part of `actions/uiux.md`. Read it at the start of every run, before deciding anything.

Every screen of the app should look and behave as if one designer made it. Two things in `docs/design-system/` carry that from one run to the next: the decisions the user approved, and the page previews built on them.

```text
docs/design-system/
  decisions.md          every UI/UX decision the user approved, for the whole app
  RULES.md              the interface rules, when actions/design-rules.md is installed
  preview/
    tokens.css          the tokens every page preview links to
    login/
      index.html
      styles.css
      script.js
    home/
      index.html
      styles.css
      script.js
      settings/         an inner page of home: the same three files
        index.html
        styles.css
        script.js
```

## decisions.md

**Read it first.** At the start of a run, read `docs/design-system/decisions.md` when it exists. Each decision in it is settled: follow it, and do not ask it again. A screen that needs something it does not cover gets a new decision.

**Write each approved decision to it.** When the user approves a decision that reaches beyond one screen, add it the same day: a visual direction, the tokens and type scale, an app-wide pattern (`actions/uiux/app-standards.md`), a component's state spec (`actions/uiux/component-states.md`), the accessibility target, the devices and breakpoints, the tone of the copy, or where previews are kept. A proposed decision stays in the feature's `UIUXDecisions.md` until the user answers.

Create the file when the first decision is approved, with this shape, one entry per decision, newest last:

```markdown
# Design decisions

The UI/UX decisions the user approved for the whole app. Every uiux run reads
this file first and follows it; changing an entry is a new decision with the user.

## UX-07 · Long lists load more as you scroll

- Decided: 2026-12-12, by the user: "infinite scroll, and keep my place when I come back"
- Applies to: every list of more than 50 rows
- Screens built on it: orders, customers
- Record: docs/specs/orders/UIUXDecisions.md
```

**Change it with the user.** Changing an entry is a new decision: ask, name the screens built on it, and replace the entry with the new one, its date, and the screens to redo. Never change an entry to fit the screen at hand.

## Page previews

**Ask where to keep them, once.** Before writing the first preview of the project, unless `decisions.md` already records the answer, ask the user, as the one question a run asks before its end, because the files need a place before they are written:

> Store the page previews in `docs/design-system/preview/`, one folder per page, so the next pages are built on them? (Recommended.) Or keep them as throwaway files outside the repository?

Record the answer in `decisions.md`. When the user keeps them outside, write them to a folder outside the repository (the scratchpad, or a temporary folder) and say so; the rest of this section still applies to their shape.

**One folder per page.** A page's preview is plain HTML, CSS, and JavaScript, with no framework, build step, or package:

- `index.html`: the page, in semantic HTML, linking `styles.css`, `script.js`, and the shared `tokens.css` by relative path (`../tokens.css` for a page, `../../tokens.css` for an inner page).
- `styles.css`: the page's styles, written only with the tokens.
- `script.js`: what the clicks do, so every action in the behavior preview's action table leads to the state its diagram names.

Name each folder for the page in lowercase words joined by hyphens (`login`, `home`, `order-history`). An inner page, one reached from inside another, is a folder inside its parent with the same three files (`home/settings/`). The previews open offline from the file system: no CDN, remote font, or hotlinked image.

**Shared tokens.** `preview/tokens.css` holds the colors, type, spacing, radius, and motion values as CSS custom properties, copied from the project's real token source with a comment naming it, or from the approved visual direction when there is none yet. Every page uses it, so changing a token changes every preview at once. A value no token has is marked `/* new token */` and becomes a decision.

**Build on what is there.** Before writing a new page, open the existing previews and reuse their header, navigation, buttons, and spacing as they are. A page that needs a different version of one of them is a decision, not a quiet variation.

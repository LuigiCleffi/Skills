---
name: uiux
description: Turn an approved specification into explicit UI/UX decisions and hand dev and tdd the approach to follow — flows, screens and states, the surface each step uses (page, panel, dialog, toast), components assembled from the design system with an inventory before any markup, honest controls, interaction and feedback rules, app-wide pattern standards offered as options with a recommendation (pagination or infinite loading, saving, removing, feedback), with technical needs such as caching handed to dev, a state spec per new interactive component (rest, hover, focus, pressed, loading, disabled, motion), asked as a designer would ask it, a behavior preview per screen (a Mermaid state diagram and action table showing what the user sees after each action the spec names, and a clickable local prototype for a new screen) shown to the user before approval, copy, accessibility target, responsive and internationalization strategy, implementation mode and slice order, and the UI acceptance checks to test. Use after spec-checklist and before dev or tdd whenever a change adds or alters a user-facing surface.
---

# uiux — UI/UX Decisions and Design Handoff

## Purpose and ownership

Decide how the specified behavior is presented to and operated by its users, and record those decisions so `dev` implements them instead of improvising design choices, and `tdd` knows which user-facing behaviors to test.

`uiux` owns the **UI/UX decisions record** (`UIUXDecisions.md`). It does not change product intent, write requirements, write production code, or write tests.

## Position in the workflow

```text
plan → spec-definition → spec-checklist → ddd → bdd → uiux → dev ─┬─ TDD mode: tdd ⇄ dev
                                                                  └─ direct mode
                                                              → review → other skills
```

Run `uiux` when the scoped work adds or changes anything a person sees or operates: screens, pages, components, forms, navigation, notifications, emails, copy, error messages, or CLI output meant for people.

Skip it when the change has no user-facing surface (an internal job, a refactor with identical output, a backend contract with no UI change). In that case `dev` records "UI/UX: not applicable" and proceeds.

## One run, one record

A run of `uiux` ends in one sitting, in one of two states, and says which:

- **Draft, with open questions.** Every decision the run could make is in the record; each decision that needs the user carries a recommended answer marked *proposed*, and all the questions are asked together at the end.
- **Done.** Nothing is left for the user: the record says **Ready for Implementation** and **Open Questions: None.**

To get there:

0. **Read what the app already decided.** Read `actions/uiux/design-system.md`, then `docs/design-system/decisions.md` when it exists, and the page previews in `docs/design-system/preview/`. What they settle is followed, not asked again.
1. **Create the record first.** Before reading the reference library or deciding anything, write `UIUXDecisions.md` with the headings from *Output format*, **Status: Draft**, the sources it is built from, and `[NOT STARTED]` under each section (the harness gate refuses a record that still has one). Leave the **Open Questions: None.** line out until the run closes with no questions. Location: where the user asks; otherwise next to `SpecifyRequirements.md`; otherwise next to the plan or spec file the request names; otherwise `docs/design-system/<feature>/UIUXDecisions.md`.
2. **Fill it section by section.** At the end of each workflow step, save that step's sections to the file before starting the next step. Never hold the whole record in memory to write at the end: if the run stops, the file shows what was decided and where it stopped. Keep each write to the sections the step owns.
3. **Do not stop to ask.** The one exception is where to keep the page previews, asked before the first one is written (`actions/uiux/design-system.md`). When a design decision needs the user (the accessibility target, a visual direction, a trade-off with no project convention), record your recommendation marked *proposed*, add the question to section 12, and carry on with the recommendation as the working assumption. Later steps build on it, so one answer changes as little as possible.
4. **Ask once, at the end.** The run's last message lists every open question in one numbered block: the question, the recommendation, and the trade-off, with the record's path. A question the user does not answer stays open; silence is not consent.
5. **Resume, do not restart.** When `UIUXDecisions.md` already exists as a draft, read it first, record the user's answers in the decisions log with their date and words (and in `docs/design-system/decisions.md` when they reach beyond this screen), update only the sections an answer changes, and ask only what is still open.

## Skill boundaries

- `plan`, `spec-definition`, `spec-checklist`: decide **what** the product must do and **why**. `uiux` treats their decisions as fixed.
- `uiux`: decides **how** that behavior looks, reads, and responds for the user, and **how dev should approach building it**.
- `tdd`: turns the record's UI acceptance checks into executable tests.
- `dev`: implements production code following the record. Ordinary engineering choices remain `dev`'s; a deviation from a recorded UI decision comes back to `uiux` and the user.
- `review`: checks the implementation against the record, including states and accessibility.

Do not copy another skill's full workflow into this skill. Invoke it and use its output.

## Inputs and source of truth

- The approved specification (`SpecifyRequirements.md`) and its requirement and user-story IDs. When the project has no `SpecifyRequirements.md`, use the plan and specification the request passes in: text in the request, the files it names (a plan, a spec, a sprint board item, an issue), and the IDs they use. Name that source on the record's **Specification:** line. Without any of them, the run records the missing specification as its one open question and stops at the draft.
- The `spec-checklist` result. Only items marked **Ready** may be designed; items marked **Needs clarification** that affect the UI block the affected decisions. Without a checklist, treat the acceptance criteria in the passed plan or spec as the scope, and say so on the record's **Specification:** line.
- The product plan, for goals, target users, platforms, and success criteria.
- The `ddd` glossary, when it exists. Use its terms in labels and copy wherever the domain term is meaningful to users, so the interface, the scenarios, and the code name things the same way.
- The `bdd` feature files and scenario IDs, when they exist. They already state the business rules and expected outcomes; reference them instead of restating them, and add only UI-specific decisions and checks.
- The existing interface in the repository: design system or component library, design tokens, style guide, routes and layouts, i18n setup, accessibility tooling, and the end-to-end and component test frameworks and their selector conventions.
- External guidelines the project already follows (brand guide, Apple HIG, Material Design, GOV.UK, an internal pattern library).
- The ADRs the gate routes to: run `adr` in consult mode for the front-end areas in scope (component library, state management, rendering strategy, routing, i18n framework).

Never fill a product gap with a design decision. If a choice would change scope, business rules, permissions, data handling, or success criteria, it is a product question: send it back to `spec-definition` or the product plan.

## Reference library

When `UIUX/README.md` is installed, it routes to one skill per section of the *UI/UX Design Guide*. Read only the skills that match the step you are on.

**Reading limit.** A run reads at most **four** reference files from the table below (`UIUX/` and `ModernWeb/` together), plus, when the change needs a visual target, `UIUX/VisualDesign/visualDesign.md` and the one playbook it routes to. That is about 80 KB at most; the whole library, with `ModernWeb/`, is about 300 KB and is never read in one run. Pick the files from what this change needs, not by step: a screen built from existing components with known states may need none. Do not read `UIUX/README.md`; this table replaces it. Read a long file's headings first and only the sections that answer the question. List the files read on the record's **References read:** line. When a question needs a fifth file, record it as an open question instead of reading further.

| Step | Skills |
|---|---|
| Users, tasks, and flows | `UIUX/UiUxFoundations/uiUxFoundations.md`, `UIUX/TaskAnalysis/taskAnalysis.md`, `UIUX/ModelingDiagrams/modelingDiagrams.md` |
| Exploring options when the approach is unclear | `UIUX/DesignThinking/designThinking.md`, `UIUX/Ideation/ideation.md`, `UIUX/NorthStar/northStar.md` |
| Screens, prototypes, priorities, cognitive load | `UIUX/ProductDesign/productDesign.md` |
| Reusing the design system and platform guidelines | `UIUX/DesignManagement/designManagement.md` |
| Component levels (atoms to pages), the design system package, where a new component goes | `UIUX/AtomicDesign/atomicDesign.md` |
| UI patterns, accessibility, ARIA, WCAG, dark patterns | `UIUX/Affordance/affordance.md` |
| Typography, copy, grids, responsive, progressive enhancement | `UIUX/Implementation/implementation.md` |
| Locales, formatting, right-to-left text | `UIUX/Internationalization/internationalization.md` |
| AI-assisted features | `UIUX/ArtificialIntelligence/artificialIntelligence.md` |
| Acceptance, end-to-end, accessibility, and localization tests | `UIUX/Testing/testing.md` |
| Native components and browser support for the chosen interactions (dialog, popover, drawer, menu, tooltip, form controls, transitions) | The capability skills `ModernWeb/README.md` routes to, and `ModernWeb/BaselinePolicy/baselinePolicy.md`, when installed |
| Visual direction, a visual target before code, mobile app screens, polish, simplifying, and visual audits | `UIUX/VisualDesign/visualDesign.md` |
| Scope trade-offs and stakeholder work | `UIUX/PrinciplesAndIdioms/principlesAndIdioms.md`, `UIUX/SoftSkills/softSkills.md` |

## Workflow

### 1. Confirm readiness and scope

List the requirement and user-story IDs with a user-facing effect. Confirm the checklist marks them **Ready** (or, without a checklist, that the passed plan or spec gives them acceptance criteria). If a UI-affecting item is blocked, leave its decisions out, add its question to section 12, and continue with the independent, ready items. Save section 1 and the **Specification:** line.

### 2. Inspect the existing interface

When `docs/design-system/RULES.md` exists, read the laws and the groups its routing table points to before deciding anything, follow them, and cite their IDs in the decisions ("UX-04 follows L07"). A decision that should hold for every screen goes to `actions/design-rules.md` as a new rule.

Find what already exists before deciding anything new: components that fit, tokens for color, spacing, and type, layout and navigation patterns, form and validation conventions, empty and error state patterns, translation keys and locale setup, accessibility linting, and how tests select elements. Consistency with the existing product beats local novelty.

**Assemble screens; do not draw them.** Before any markup, write an inventory with one line per need: `need → component (path or package@version)`. Search in this order, and stop at the first that has it:

1. The design system package or shared UI library.
2. The app's shared components and layout shell (page, header, toolbar, table, pagination, form).
3. The project's prototype or component kit, as visual reference.
4. Nothing fits: the need becomes a **candidate component**.

```bash
ls <design-system>/src  <app>/src/components
git grep -n "<LikelyName" -- '*.tsx' '*.vue' '*.svelte' | head
```

Rules for the inventory:

- A component that almost fits is the one to use, with different content. Never a second look for the same job.
- Only content changes from screen to screen: text, data, how many rows. Never restyle a shared component for one case with local classes or inline styles; a new variant is added to the component only when it serves every screen.
- A candidate component is built where it belongs (the module that needs it, or the design system), judged in a local copy of the real screen next to its neighbors, and proposed in a pull request with before and after images for design review. Until it is approved, the official screen uses the closest approved component, or waits. Never approve a candidate yourself.

Then write a short **screen block** before the code: route, who uses it and when, the blocks in order with their exact titles, and the one primary action. Save the inventory and screen blocks to section 3.

### 3. Map users, tasks, and flows

For each user story, identify the actor, their goal, the steps, the decision points, and the failure paths. Express each flow as a short list or a Mermaid diagram so `dev` and `tdd` can read it in the repository.

```mermaid
flowchart LR
  A[Cart] --> B{Signed in?}
  B -- no --> C[Sign in] --> D
  B -- yes --> D[Shipping] --> E[Payment] --> F{Paid?}
  F -- yes --> G[Confirmation]
  F -- no --> H[Payment error, retry] --> E
```

Save the flows to section 2.

### 4. Decide screens, components, and states

For every screen or component in scope, decide:

- Information architecture: what appears, in what order, and what is primary.
- Components: which existing component is used, or what new one is needed, and its level in the project's component structure (atom, molecule, organism, template, page, under atomic design, the default; `UIUX/AtomicDesign/atomicDesign.md`), and whether it belongs in the design system package or stays in the app.
- States: default, loading, empty, partial, success, validation error, system error, disabled, permission denied, and offline or slow network where relevant. Every specified failure scenario needs a visible state.
- Interaction rules: what triggers what, when validation runs, how feedback appears, focus movement, confirmation for destructive actions, and undo where it is cheaper than confirmation.
- Content: labels, help text, empty-state text, error messages that say what happened and how to fix it, in the product's voice. Use translation keys when the project is localized.

**Who the screen answers.** Someone who reviews or operates many records (staff, back office, a manager) needs density: open with what needs action now, then the queue, then context, never with a decorative chart. Someone asking about their own situation (a customer, a student, a patient) needs the answer first: the title answers the question that brought them, the first block is the number or status with its reference, and problems come before what is fine. The audience changes the composition, not the components.

**Choose the surface by what it asks of the user.**

| It asks for | Surface |
|---|---|
| nothing; it only informs | toast |
| one short answer: acknowledge, confirm, pick from a few, fits without scrolling (about six fields at most) | modal dialog |
| work while the list behind stays relevant: read a record, edit it, compare | side panel (drawer), most of the width on desktop, full width on small screens |
| an object with a life of its own, worth sharing by link | its own route, with breadcrumbs |
| one row read in place | expand the row |

Ties: if it needs scrolling, it is not a modal; a modal is a gesture (seconds), a panel is a stay (minutes). Small screens do not change the choice.

- **A complex form is a page.** Sections to navigate, steps, more than one screen of scrolling, or something people leave and come back to: give it its own route with breadcrumbs and an exit guard. A panel holds no inner navigation, no pagination, and no panel on top of it; needing those means a route. Content tabs in a detail view are fine; tabs that split a form are the sign it needs a page.
- **Stacking.** A confirmation may open over a panel. Never a panel over a dialog, never a dialog from a dialog. Escape and clicking outside close through the same guard.
- **Exit guard only where something can be lost.** Closing a surface with unsaved changes never discards silently: the actions stay in view and "Discard changes" is offered. A surface with nothing to lose closes at once.

**Honest controls.** Every control leads to a real screen or a dialog in context. A feature not built yet is a non-clickable label ("coming soon"), never a disabled button. Without permission, the control is hidden, not greyed out. Never a form that pretends to save: when the user cannot change the data, the action says what happens instead ("Request sent to support"). A bulk action shows who may run it, previews its impact, and leaves a receipt. Destructive actions are never one click. A submit button is never born disabled: clicking it validates and points to the field to fix.

**A pattern for every state.** Loading: a skeleton shaped like the content, not a generic spinner; a batch shows the real status of each item. Empty: the empty state takes the table's place, says why it is empty, and carries the action that fills it. A failed read: inline, with "Try again". A failed write: a toast with a specific message. No permission: the item is not there. A form the system can prefill arrives prefilled for the person to check.

**Two voices in the text.** Name who is speaking before writing any string:

| Who speaks | Where | How |
|---|---|---|
| The interface | labels, cells, tooltips, statuses, buttons, section titles, empty states, toasts | label and value, short fragments ("Last login: 12+ days ago"), six words or fewer where possible; the interface never explains itself or talks about itself |
| An assistant or agent, when the product has one | its messages and chat | plain conversational sentences, one idea each, keeping the facts and numbers; it speaks only when it has something useful |

State time on the reader's clock ("2 days late", "due today"), not the database's ("Pending", "In progress"). A list of tasks is a list component, never squeezed into an assistant's message.

**Show how each screen behaves.** The user approves behavior they can see, not a list of rules. For every screen or component in scope, section 4 gets a behavior preview drawn from the actions the plan and the specification settled: a Mermaid state diagram whose arrows are the spec's actions and events, an action table with one row per arrow, a sequence diagram where the backend changes what the user sees, and a clickable local prototype when the screen is new or redesigned. An action the spec does not name is an open question, not an invention. Read `actions/uiux/behavior-preview.md` before writing the first preview of a run.

**Design each component like a designer would.** For every interactive component that is new, a new variant, or used in a way the design system does not specify, go through its states (rest, hover, focus visible, pressed, loading, selected, disabled, error, motion, touch), ask each choice the rules and design system leave open the way a designer would, with a recommendation, and record a state spec in section 3. Read `actions/uiux/component-states.md` for the questions and how to ask them. A component whose states the design system already defines is reused as is.

Save sections 3, 4, and 5 before moving on.

### 5. Decide cross-cutting qualities

**Standardize the patterns the whole app repeats.** Long lists and tables, filters and search, saving, removing, feedback after an action, dates, and bulk actions are decided once for the whole app, not per screen. When this change needs one, follow the app's standard (`docs/design-system/RULES.md`, earlier decisions logs, the screens already built). When there is none, read `actions/uiux/app-standards.md`: offer the options with a recommendation, describe the experience, and hand its technical needs, caching first, to dev under **Needs from dev** in section 10.

- **Accessibility target.** Use the level the product or spec set. If none is set, record WCAG 2.2 AA as *proposed*, add the confirmation to the open questions, and design to it meanwhile; do not settle it silently. Record per-component requirements: keyboard operation, visible focus, accessible names, roles and ARIA only where native HTML is not enough, contrast, text resizing, reduced motion, and screen reader announcements for dynamic changes.
- **Devices and layout.** Use the target devices and platforms from the product plan to choose mobile-first or desktop-first, breakpoints, touch target sizes, and whether progressive enhancement is required (core task works without JavaScript or on poor networks).
- **Visual direction and target.** For a new screen or an approved redesign, recommend a visual direction, record it as *proposed*, and put its approval in the open questions; then settle the visual target (a supplied design, an existing screen doing the same job, or a page preview in `docs/design-system/preview/` made on the proposed direction) and record where it is, its viewport, its source, and which parts are placeholders. Follow `UIUX/VisualDesign/visualDesign.md` and the playbook it routes to (`designFirst.md` for web, `mobileApps.md` for phones). The mockup is made in this run and shown in the final message, so the user approves the direction and the mockup in one answer. No paid design service, API key, or account is used.
- **Visual.** Color has a function: state colors only for state, the accent only for the primary action and links, everything from tokens. Check contrast in every state of a control (hover, focus, selected, disabled), in every theme the product ships. A customer's or tenant's brand enters through one set of tokens, never per screen.
- **Motion.** Movement only when it explains something: where a surface came from, that work is happening, what changed. Two durations are enough (a short one, about 150 to 200 ms, for feedback; a longer one, about 250 to 350 ms, for surfaces entering), one easing for entering and one for leaving, and exits faster than entrances. Nothing moves that the user did not cause, except a live indicator. With reduced motion requested, nothing travels: keep only fades.
- **Internationalization.** Use the locales from the plan. Decide formatting of dates, numbers, and currency, text expansion allowance, pluralization, and right-to-left support.
- **Measurement.** Add analytics events, experiments, or heatmaps only when the spec's success criteria require them, and respect the spec's privacy and consent rules.
- **AI-assisted behavior.** When the spec includes it, decide how AI output is labeled, reviewed, corrected, and declined by the user.

Never choose a dark pattern (hidden costs, forced continuity, confirm-shaming, disguised ads, pre-checked consent, obstruction to cancel), even when it would improve a metric.

Save sections 6, 7, and 8 before moving on.

### 6. Collect open questions

Questions are collected during the run and asked once, at the end (see *One run, one record*). For each one, add a numbered entry to section 12:

- Product-level question: it belongs to `spec-definition` or the product plan. Record it as a question to send back there; do not decide it here, and leave the decisions it blocks out of the record.
- Design-level question: the question, your recommendation, the trade-off, and the UX IDs that use the recommendation as a working assumption.
- A front-end architecture decision that outlives this feature (adopting a component library or design system, a state-management approach, a rendering or routing strategy) goes to `adr` in record mode; link the ADR from the decisions log. A decision that `adr` needs the user to accept is an open question too.
- Record every answer as a decision, with its source. Do not interpret silence as consent.

### 7. Choose the implementation approach for dev

This is the part `dev` acts on. Decide and record:

- **Mode.** Recommend TDD mode (via `tdd`) or direct mode, with the reason. Recommend TDD mode for behavior with rules, states, validation, formatting, permissions, or critical flows; direct mode only for low-risk presentational changes.
- **Slice order.** Build the P1 flow end to end first as a thin walking skeleton, then add states, then lower-priority stories. Each slice should be demonstrable.
- **Test levels.** Map each acceptance check to the lowest level that proves it: unit for formatting and validation logic, component tests for states and interactions, end-to-end for critical flows, automated accessibility checks for every new screen, and a manual keyboard and screen reader pass for P1 flows.
- **Native platform features.** When `ModernWeb/README.md` is installed, name the native element or API for each interaction the record specifies (`<dialog>` for a modal, `popover` for a menu, `<details>` for a disclosure, `:user-invalid` for validation timing), the browser support policy it is held to, and which behaviors are critical and need a fallback versus enhancements older browsers may skip.
- **Constraints.** Components to reuse, tokens to use instead of literal values, conventions for test selectors (prefer accessible roles and labels), and things `dev` must not do (new component libraries, inline styles, hard-coded strings in a localized app).

Save sections 9, 10, and 11.

### 8. Close the run

The record already holds every section. When `tools/mermaid-check.mjs` is installed, run it on the record; a diagram that does not parse is fixed first. Then finish the record and say plainly how the run ended. Either way, the last message shows each screen's state diagram and action table in the chat, not only a link, and the prototype's path when there is one, so the user approves the behavior with it in front of them:

- **Open questions remain.** Leave **Status: Draft** (or **Blocked on Clarification** when a product question blocks a P1 flow) and keep section 12's numbered list. End with one message: "UI/UX is a draft with N open questions", the record's path, the behavior previews, the mockup's or prototype's path when there is one, and every question in one numbered block with its recommendation and trade-off. The stage is not done; the user answers, then runs `uiux` again to finish.
- **No open questions.** Set **Status: Ready for Implementation**, write **Open Questions: None.** in section 12, run `node harness/gate.mjs validate uiux <record>` when the harness is installed, and give the handoff below. Say "UI/UX is done".

## Output format

```markdown
# UI/UX Decisions: [FEATURE NAME]

**Status:** Draft | Ready for Implementation | Blocked on Clarification
**Specification:** [path, or "plan and spec passed in the request: <what>"] — requirements covered: FR-01, FR-02, US-1, ...
**References read:** [the reference files this run read, at most four plus the visual design files]

## 1. Scope and Surfaces
Screens, components, and channels in scope; explicitly out of scope.

## 2. Users, Tasks, and Flows
One flow per user story (list or Mermaid), including failure paths.

## 3. Screens and Components
| Screen / component | Requirements | Surface (page, route, panel, dialog, toast, expand) | Component (reuse / extend / candidate) | States | Notes |

Inventory: one line per need, `need → component (path or package@version)`; candidates listed with who approves them.

State spec, per interactive component designed in this run: rest, hover, focus visible, pressed, loading, selected, disabled, error, motion, and touch, each with how it looks and the tokens it uses.

## 4. Interaction and Feedback Rules
UX-01 ... each a testable rule: trigger, response, feedback, focus.

Behavior preview, per screen or component: the state diagram (Mermaid `stateDiagram-v2`), the action table (action or event, source, from, the user sees, to, UX ID), a sequence diagram where the backend changes what the user sees, and the prototype's path when there is one.

## 5. Content and Microcopy
Labels, messages, empty and error text, or the translation keys that hold them.

## 6. Accessibility
Target level and per-component requirements.

## 7. Layout, Devices, and Progressive Enhancement
Visual direction and who approved it; the visual target (location, viewport, source, placeholders) and the mockup files, or "none".

## 8. Internationalization
Locales, formatting, text expansion, right-to-left.

## 9. Design System Impact
New or changed tokens and components, and who must approve them.

## 10. Implementation Approach for Dev
Mode and reason, slice order, constraints, must-not-do.

Needs from dev: the technical needs the experience depends on (keep loaded data in a client cache, keep the scroll position, debounce search, prefetch the next page), each with the UX ID it serves. `dev` decides how.

## 11. UI Acceptance Checks for TDD
| ID | Given / When / Then | Requirement / UX ID | Test level |

## 12. Decisions Log and Open Questions
Decisions with their source (spec, user with date and words, existing convention).

Open questions, numbered, while the record is a draft:
1. [question] — Recommendation: [answer, marked proposed where used]. Trade-off: [...]. Used by: UX-NN.

**Open Questions: None.** (only when the list above is empty; required for Ready for Implementation)
```

Omit sections that do not apply, and say "not applicable" rather than leaving them empty. Give every decision a stable `UX-NN` ID and trace it to a requirement ID.

A UI acceptance check reads like this:

```gherkin
Scenario: UX-07 Payment declined keeps the order and explains the fix
  Given a cart ready for payment
  When the card is declined
  Then the payment step shows "Your card was declined. Try another card or contact your bank."
  And focus moves to that message
  And the cart contents are unchanged
```

## Handoff to dev and tdd

Use a compact handoff. Point to the record instead of copying it:

- **Record:** path and status.
- **Mode:** TDD or direct, and why.
- **Slice order:** the first slice to build and what follows.
- **Must-follow decisions:** the few UX IDs whose violation would most change the outcome.
- **Acceptance checks:** the IDs `tdd` should turn into tests first.
- **Needs from dev:** the technical needs from section 10 (caching first), each with its UX ID.
- **Deferred or out of scope:** anything consciously left out.

`dev` then:

- Follows the recorded mode unless the user overrides it.
- Implements the decisions as recorded. When a decision proves infeasible or conflicts with the codebase, `dev` stops on that item and returns to `uiux` and the user instead of improvising.
- Reports which UX IDs were implemented and how each was verified.

`tdd` then derives its test list from section 11, in slice order, alongside the functional requirements. When `bdd` scenarios exist, section 11 holds only UI-specific checks (states, focus, accessibility, layout) and cites the scenario IDs whose outcome it presents.

## Guardrails

- Never change product intent, scope, or business rules, and never invent requirements.
- Never choose a dark pattern.
- Accessibility is a requirement. Do not defer it for a P1 flow unless the user explicitly accepts the risk, and record that acceptance.
- Prefer the existing design system and conventions over new components or styles.
- Refer to design tokens and components rather than literal pixel and color values.
- Do not write production code or tests.
- Do not claim a design was validated with users unless evidence exists. Label untested design assumptions as such.
- Preserve unrelated user changes in the repository.

## Completion criteria

A run is finished when the record holds every section and its last message says which of the two states it ended in. A draft with open questions is a finished run but not a finished stage: the record existing is not enough.

The UI/UX stage is done when every in-scope requirement with a user-facing effect has recorded decisions, every specified failure has a visible state, every screen in scope has a behavior preview in which every action the spec names leads to a state and the user has seen it, every new interactive component has a state spec the user approved or accepted as recommended, the accessibility target is agreed, the implementation approach and slice order are set, every acceptance check is traceable and testable, the record says **Ready for Implementation** and **Open Questions: None.**, and `dev` has a concise handoff.

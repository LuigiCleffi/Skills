---
name: dev
description: Implement software changes from an approved task or specification. Coordinate spec-checklist, ddd, bdd, uiux, tdd, and review when appropriate; for a task from a Scrum sprint board, use the records its ceremonies already produced instead. Own production code, verification, and final reporting.
---

# dev — Implementation Orchestrator

## Purpose and ownership

Implement the requested behavior in the existing repository with the smallest correct change.

`dev` owns production-code changes and coordinates the workflow. Delegate requirement analysis to `spec-checklist` when applicable, domain modeling to `ddd` when the change adds or alters domain concepts or rules, examples and executable scenarios to `bdd` when the change has business behavior worth illustrating, UI/UX decisions to `uiux` when the change has a user-facing surface, architecture decision records to `adr` whenever the change depends on or makes an architectural decision, test-first preparation to `tdd` when appropriate, and independent code-quality analysis to `review`.

## Skill boundaries

- `spec-checklist`: expands a specification into a detailed, feature-specific requirements checklist and identifies ambiguities. It does not implement or test the code.
- `ddd`: turns the approved requirements into a domain model record (`DomainModel.md`) and maintains the ubiquitous language glossary: bounded context, entities, value objects, aggregates and their invariants, services, events, repositories, and layer placement. It does not implement or test the code.
- `bdd`: turns the approved requirements into confirmed examples and executable Gherkin scenarios, automates them as failing acceptance tests, and owns feature files and step definitions. It does not modify production code.
- `uiux`: turns the approved requirements into a UI/UX decisions record (`UIUXDecisions.md`): flows, screens and states, components, accessibility, copy, the recommended implementation mode and slice order, and UI acceptance checks. It does not implement or test the code.
- `design-preview`: draws the classes and tables a plan will create or change, from the model and the ADRs, so the user approves what they can see. It does not decide the design or write code.
- `adr`: owns the architecture decision records in `docs/adr/` and the ADR gate (`docs/adr/README.md`) that routes a task to the decisions that govern it. It records decisions; it does not implement them.
- `tdd`: writes or updates tests before the corresponding production implementation and reports the observed test result. It must not modify production code.
- `dev`: implements production code, runs validation, decides how to address review findings, and reports completion.
- `review`: independently analyzes changed code for security, quality, and architecture. It reports findings but does not fix them unless explicitly asked to take on implementation.

Do not copy another skill's full workflow into this skill. Invoke it and use its output.

## Working a Scrum task

When the task comes from a sprint board (`scrum/README.md`), Backlog Refinement and Sprint Planning have already run `spec-checklist`, `ddd`, `bdd`, `uiux`, and the ADR gate for its item. Do not run them again:

- Skip step 1. Read the task's item, acceptance criteria, and the records and ADRs linked from it instead. If they are missing or contradict the code, move the task to Blocked with the reason; the Tech Lead routes it.
- Run steps 2 to 6 for this task only. The Tech Lead's review in the Daily Scrum is the final review of the task.
- Replace the final report with the task note on the board: what changed, which checks ran and their results, what remains. Then move the task to Review.
- Never commit, push, or merge; the Tech Lead asks the user first (commit approval).

## Workflow

### 1. Understand the task and requirements

Identify the source of truth: user request, approved specification, bug report, or existing contract.

If a specification is provided, named, or required for a substantial feature, invoke `spec-checklist` before implementation. Pass the task and the relevant specification/context.

- If the checklist identifies unresolved product decisions, contradictions, or material ambiguity, ask the user before implementing the affected behavior.
- Do not block on ordinary engineering choices that can be resolved consistently with repository conventions.
- If no specification exists and the task is small or clear, derive a concise internal scope from the request rather than inventing a specification.

Use the checklist as a requirements-quality gate, not as a progress tracker for implementation.

If the change adds or alters domain concepts, rules, or boundaries and `ddd` is available, invoke it after `spec-checklist`, or use the existing `DomainModel.md` and glossary for the scope.

- Implement the model as recorded: the same names, the same aggregate boundaries (one aggregate per transaction), invariants enforced inside the aggregate root or value object, repositories per aggregate root, and domain code free of persistence and framework concerns.
- If the code shows the model is wrong or awkward, stop on that item and return to `ddd` and the user; the model and the code change together.
- When the change does not touch the model, note "DDD: not applicable" and continue.

If the change has business behavior worth illustrating and `bdd` is available, invoke it after `ddd` (or after `spec-checklist` when DDD does not apply), or use the existing feature files for the scope. Treat its confirmed scenarios as acceptance criteria, and do not implement behavior whose scenarios are held back by open questions. When BDD does not apply, note "BDD: not applicable" and continue.

If the change adds or alters a user-facing surface and `uiux` is available, invoke it after `bdd` (or after `spec-checklist` when BDD does not apply) and before implementation, or use an existing `UIUXDecisions.md` for the scope. Build from it only when it says **Ready for Implementation**; a draft with open questions means the `uiux` run is not finished, so ask the user its questions and finish it first.

- Treat its recorded decisions as requirements for the UI: components, states, interaction rules, copy, accessibility, layout, and internationalization.
- Build every item under **Needs from dev** in its section 10. The record says what the person must experience; you choose the mechanism inside the ADRs and conventions. Caching comes first: keep data the person has already seen in a client cache unless an ADR says otherwise, and when no convention says how, raise it through `adr` with a recommendation.
- Do not implement UI behavior whose decisions are still open in the record.
- If a decision proves infeasible or conflicts with the codebase, stop on that item and return to `uiux` and the user instead of improvising a different design.
- When the change has no user-facing surface, note "UI/UX: not applicable" and continue.

### 2. Inspect the repository

Inspect only the context needed for the task:

- Applicable repository instructions and contribution conventions.
- Relevant source files, abstractions, interfaces, and integration boundaries.
- Tests, fixtures, and the narrowest useful test commands.
- Build, dependency, lint, type-check, and formatting configuration as needed.
- Working-tree state and existing user changes.

Preserve unrelated work. Run baseline checks when practical if existing failures could affect confidence.

Pass the ADR gate before choosing an approach: run `adr` in consult mode with what the task is about to decide or touch, and follow the accepted ADRs it routes to. When an ADR blocks the task, stop on that item and raise it with the user instead of working around it. When no ADR records exist, note "ADR gate: no records yet" and continue.

When `knowledge` is installed, also pass the knowledge gate: run it in consult mode with the business subject of the task, and implement the confirmed rules it routes to. A rule you find in the code or learn from the user during the task is captured through `knowledge`, and every rule you implement gets the code path in its *Where it is enforced*.

When `harness` is installed and the task changes guarded code, work inside its active run: the run records which stages are settled, and `harness/gate.mjs` blocks code edits until they are.

### Plan the tasks, when the change is risky

When the change hits a harness trigger (schema, permission, public contract, concurrency, new entity, cross module), or touches more than a handful of files without one, write the tasks before code. With the harness, this is the `tasks` stage and the file is its record: `docs/harness/tasks/<run slug>.md`.

One task per object that changes, in the order they can be done:

```markdown
### TASK-01 Add the refund window to orders
**Files:** `db/migrations/20261118_refund_window.sql` (new), `src/orders/order.ts`
**Change:** add `refund_window_days` (default 30); `Order.canRefund(today)` uses it (BR-0004)
**Depends:** none
**Status:** todo
**Verify:** `npm test -- orders/order.test.ts`
```

Mark a file the task creates with `(new)` after it; every other file must exist. **Depends** names the tasks that must be done first (no circles). **Status** is `todo`, `doing`, `done`, or `blocked`; update it as you go. With the harness, `node harness/gate.mjs board` shows what is done and which tasks can start now, and the gate checks the files, dependencies, and circles once the tasks stage is done.

Every task names its files, what changes and why (the requirement, rule, or decision it serves), and the command that proves it is done. A task without a command to prove it is not ready; find the check first. The task points to the spec, model, and ADRs; it does not repeat them.

### Show the design before code

When the plan adds or changes a class, interface, table, or column, run `design-preview` (`actions/design-preview.md`) before any code: a class view of the classes with their public and private attributes and methods, every type in the project's language, the constructors the ADRs shape, and each relationship's multiplicity as the code will hold it; and a table view of the tables, columns, keys, and relationships the migration will create. Put it in the tasks record above the tasks, show it to the user with the plan, and start code only once they approve it. When the plan changes no class or table, note "Design preview: no class or table changes". The preview is for any plan, not only a risky one: a direct-mode change that adds a class shows it in the chat before the code.

Then implement one task at a time and run its **Verify** before the next.

### When the plan turns out wrong

Building often shows that an earlier artifact is wrong. Route it instead of quietly coding around it:

| What is wrong | Example | What to do |
|---|---|---|
| A slip that changes no behavior | a file path, a typo, a renamed function | Fix the artifact in place and go on. |
| A task's plan | two tasks must swap, a file is missing from Files | Update the tasks record and go on. |
| The spec, a model, or a scenario | the rule cannot work as written, a case is missing | Stop that slice and ask the user; record the answer in the spec. |
| A confirmed rule or an accepted ADR | the decision no longer fits | Stop and ask; a change goes through `knowledge` or `adr`. |

### Fix the class, not the line

When a fix lands, search for the same mistake elsewhere (`git grep` the pattern, the call, the missing check) and fix every occurrence in scope, or list the ones out of scope for the user. When the base branch is merged into the branch, run every task's **Verify** command again: the merge can undo a task.

### 3. Select the implementation mode

When a `uiux` handoff exists, use its recommended mode and slice order unless the user overrides them.

When `bdd` scenarios exist, they are the outer loop: take one failing scenario at a time, build what it needs through the inner loop below (TDD mode) or directly, and re-run the scenario. A slice is done when its scenarios pass. Do not edit feature files or step definitions to make them pass; disagreements go back to `bdd` and the user.

**TDD mode:** Use when the user requests TDD, explicitly asks to use `tdd`, or test-first development is appropriate for the risk and scope.

1. Invoke `tdd` with the scoped requirements, the UI acceptance checks from `UIUXDecisions.md` when present, and relevant repository context.
2. Inspect the actual changed tests and the reported execution result.
3. Implement production code only after test-first preparation is complete, or after `tdd` documents a justified exception (for example, meaningful RED is not possible because the behavior already exists).
4. Do not claim strict TDD unless a meaningful failing test was observed before the corresponding production change.
5. Work red, green, refactor for each test: make the failing test pass with the smallest change, run the tests, then remove the duplication the change introduced (including duplication between test and code) while everything stays green. Only then ask `tdd` for the next test from the test list.

When `TDD/README.md` is installed, use `TDD/Patterns/GreenBarPatterns/greenBarPatterns.md` to choose how to get to green (Fake It, Triangulate, Obvious Implementation, One to Many), `TDD/Patterns/Refactoring/refactoring.md` for the refactoring step, and `TDD/Patterns/DesignPatterns/designPatterns.md` when a design pattern emerges from removing duplication.

**Direct mode:** Use when the user asks for direct implementation or TDD is unnecessary for a small/low-risk change. Inspect existing tests, implement directly, and add or update focused tests when appropriate. Do not describe this as strict TDD.

If `tdd` is unavailable, explain the limitation and ask whether to proceed directly rather than silently claiming it was used.

### 4. Implement the smallest correct change

Write code, tests, and every example in the project's language, listed under *Project Languages* in `AGENTS.md`. Library skills show examples in their book's language (Python, Java, and others); translate the idea into the project's language and idioms, and never copy an example in another language.

When the project is JavaScript or TypeScript and `JavaScript/README.md` is installed, read the language skills it routes to for the code you are about to write (functions, data structures, objects and classes, errors, modules, async, DOM and events, HTTP, Node.js) and follow their idioms and red flags.

When the change adds or changes a client component, follow the component structure the ADRs chose. Under atomic design, the default, read `UIUX/AtomicDesign/atomicDesign.md` when installed: place each component at its level, use only lower levels, keep data at the page, put reusable parts in the design system package and import them from its public API, and add a workbench story per state.

When the change touches HTML, CSS, or browser JavaScript and `ModernWeb/README.md` is installed, name each capability the change needs as its platform primitive ("modal confirmation dialog", "tooltip anchored to a button", "auto-growing textarea"), read the skill it routes to, and use the native feature before writing JavaScript or adding a library. Read `ModernWeb/BaselinePolicy/baselinePolicy.md` the first time: follow the project's browser support policy (or propose one for the user to confirm), give critical behavior a fallback where the feature is not Widely available, and do not use Origin Trial or volatile features without the user's consent. Check the change against the skill's "MANDATORY" rules and "Red flags", and list in your summary every feature that is not Widely available and how older browsers behave.

When the change touches authentication, authorization, secrets, cryptography, a protocol, payments, personal data, or a trust boundary and `Security/README.md` is installed, read the chapter skills it routes to, name the opponent and what they want before choosing a defence, and check the change against their red flags.

When the change uses a large language model or another ML model and `LLM/README.md` is installed, read the skills it routes to for the component you are building (prompts, retrieval, agents and tools, fine-tuning, embeddings, inference, data pipelines, deployment) and check the change against their red flags.

- Follow approved requirements, established architecture, and the accepted ADRs the gate routed to.
- When the change needs an architectural decision no ADR covers (a new dependency, datastore, integration style, layer or module boundary, security model, or deployment choice), stop before building on it: recommend an option, confirm it with the user, and run `adr` in record mode so the decision gets its own ADR and a gate entry in the same change.
- Reuse existing abstractions where appropriate.
- Preserve compatibility and existing behavior unless the task requires a change.
- Implement specified validation, error handling, permissions, and integration behavior.
- Avoid unrelated refactors, speculative features, unnecessary dependencies, and hardcoded behavior designed only to satisfy a test. In TDD mode a faked constant is an acceptable intermediate step to reach green, but it must be generalized away during the refactor step before the behavior is reported as done.
- Do not silently expand scope.

### 5. Verify incrementally

Run the narrowest relevant checks first, then broader checks as warranted:

1. New or modified tests.
2. Related module or regression suite.
3. Integration or end-to-end tests when relevant.
4. Build, type checking, linting, formatting, security checks, or other project-required validation.

Investigate failures instead of rerunning them blindly. Distinguish implementation defects, test defects, pre-existing failures, and environment problems. Never suppress failures or weaken meaningful assertions merely to get a green run.

### 6. Review incrementally and at completion

After the final review, when `actions/qa.md` is installed, hand the change to `qa` for behavior the user or another system will notice. A scenario it reports as failed comes back here: fix it, rerun its check, and ask `qa` to rerun.

Invoke `review` after a coherent behavior or meaningful implementation slice has passed its relevant tests, especially for security-sensitive or architecturally significant changes. Keep each incremental review scoped to the test, production diff, and relevant context; do not trigger a full-project review after every individual test.

Always invoke `review` once on the complete task diff before declaring completion, unless the user explicitly declines review. The final review must assess the changes together, including cross-file interactions, architecture, and regressions. Pass the task requirements/checklist, relevant test results, and changed-file context.

Review is independent analysis, not automatic approval. For each finding:
- Fix confirmed, in-scope issues.
- For disputed or uncertain findings, inspect the evidence and resolve deliberately.
- Do not expand scope for unrelated issues without authorization.
- Re-run relevant tests and re-review affected changes after fixes.
- Report unresolved findings and accepted risks honestly.

### 7. Final report

Provide a concise report containing:

- **Implemented:** behavior and important files changed.
- **Requirements:** checklist status or unresolved items, when applicable.
- **DDD:** model elements and `DM` invariants implemented, glossary terms added, model changes agreed with the user, or "not applicable".
- **BDD:** scenarios passing, failing, or held back, with the command and result, or "not applicable".
- **UI/UX:** UX decision IDs implemented and how each was verified, deviations agreed with the user, or "not applicable".
- **ADRs:** ADRs consulted through the gate, ADRs written or superseded (with status), or "no architectural decisions".
- **Business rules:** `BR` rules consulted and implemented, rules captured or proposed during the task, or "Knowledge gate: no matching records".
- **Tests and validation:** commands actually run and observed results; distinguish passed, failed, skipped, and not run.
- **Review:** material findings fixed, accepted, or still open.
- **Remaining:** blockers, unverified requirements, known failures, and limitations.

Never claim a command passed or a review occurred unless the result was observed. Passing tests do not prove complete requirement coverage or guarantee security.

## Test-change boundaries

Test changes are allowed in direct mode or during implementation when justified by a regression, an approved requirements change, a demonstrably incorrect expectation, or necessary fixture maintenance.

Never delete a failing test, weaken an assertion, mock away the behavior under test, or change the contract merely to obtain a green run. Investigate discrepancies between tests, requirements, and existing behavior.

## Completion criteria

The task is complete only when scoped behavior is implemented, every architectural decision it made has an ADR routed from the gate, relevant validation has been run as appropriate, the complete diff has been reviewed, and unresolved requirements or risks are reported honestly.

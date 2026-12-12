# AGENTS.md

## Purpose

This file is the entry point for AI agents working in this repository. It defines which project instructions to consult and how to apply them.

**Before starting a task, read this file and consult the relevant instruction files below.** Do not duplicate their contents here.

## Instruction Sources

### Clean Code Standards

`CleanCode_Uncle_Bob/README.md`

Read when writing, reviewing, refactoring, or modifying code. Apply its principles to clarity, simplicity, elegance, cohesion, error handling, maintainability, and attention to detail.

### Product Definition

- `ProductDefinition/plan.md` — product vision, goals, and planning context.
- `ProductDefinition/specs/spec-definition.md` — specification structure and requirements.
- `ProductDefinition/specs/spec-checklist.md` — specification completeness and validation.

Consult the relevant files when planning features, defining requirements, changing product behavior, or implementing functionality that depends on product specifications.

### Development Workflows

- `actions/dev.md` — development and implementation workflow.
- `actions/design-preview.md` — before a plan is approved: the classes (attributes, methods, types, constructors, relationships) and tables (columns, keys, relationships) it will create or change, as diagrams the user can see.
- `actions/review.md` — code review workflow.
- `actions/code-review.md` — standards and spec review of a committed diff against a named fixed point, using the repository's standards and the installed knowledge base.
- `actions/tdd.md` — test-driven development workflow.
- `actions/strategy.md` — strategy review of a checked spec against the marketing knowledge base, before the domain model.
- `actions/architecture.md` — after a technology-agnostic plan and spec: suggests code and infrastructure architectures, then technologies, then settles the engineering conventions with the engineer, who decides each choice; each decision becomes an ADR.
- `actions/ddd.md` — domain model and ubiquitous language from specs, before scenarios, screens, and code.
- `actions/bdd.md` — examples and executable scenarios from specs, the outer loop for dev and tdd.
- `actions/uiux.md` — UI/UX decisions and design handoff from specs to dev and tdd, with a behavior preview per screen (state diagram and action table, and a prototype for a new screen) the user sees before approving.
- `actions/adr.md` — architecture decision records: one ADR per architectural decision, and the ADR gate (`docs/adr/README.md`) that routes a task to the ADRs that govern it.
- `actions/knowledge.md` — business knowledge base: glossary, one file per business rule, and research notes in `docs/knowledge/`, behind the knowledge gate (`docs/knowledge/README.md`).
- `actions/research.md` — cited domain research after the plan and before the spec, proposing rules for the user to confirm.
- `actions/harness.md` — runs the stages below in order with a run record in `docs/harness/`, enforced by `harness/gate.mjs`.

Follow the applicable workflow for the task. Consult multiple workflows when necessary.

### Workflow Order

For a feature, follow the stages in this order: `ProductDefinition/plan.md`, then `actions/research.md` when the domain is unfamiliar, regulated, or rule-heavy, then `spec-definition.md`, then `spec-checklist.md`, then `actions/strategy.md` when the change is customer-facing or the product is a marketing tool, then `actions/architecture.md` for a new product or when the change needs a structure, technology, or convention the ADRs do not settle, then `actions/ddd.md` when the change touches domain concepts or rules, then `actions/bdd.md` when the change has business behavior to illustrate, then `actions/uiux.md` when the change has a user-facing surface, then `actions/dev.md` (scenarios as the outer loop, `actions/tdd.md` as the inner loop), then `actions/review.md`, then `actions/code-review.md` from a fresh session on the committed diff. Apply the other instruction sources where the task needs them.

### Architecture Decisions

`actions/adr.md` is not a single stage; it runs alongside every stage that designs, builds, or reviews structure. Before designing or implementing, pass the ADR gate: open `docs/adr/README.md`, state what the task is about to decide or touch, and read only the ADRs it routes to. Accepted ADRs are binding. Every new architectural decision gets its own ADR file and a gate entry in the same change.

### UI/UX Design

`templates/UIUX/README.md`

Read when making UI/UX decisions for an approved specification: users and tasks, flows, screens and states, design system reuse, accessibility, copy, responsive layout, internationalization, AI-assisted features, UI testing, and visual design. It routes to one skill per section of the *UI/UX Design Guide*, consulted by `actions/uiux.md`, plus a visual design skill: a visual direction, a free local mockup before code, mobile app design and build, and craft modes for polish, simplifying, and audits, and an atomic design skill (Brad Frost's *Atomic Design*): the default component structure for every client and the project's own design system package.

### Databases (DBA): Oracle and PostgreSQL

`templates/DBA/README.md`

Read when writing SQL, designing or changing a schema, handling database security, loading or moving data, tuning queries, or administering a database. It routes to one folder per engine (`Oracle/`, `PostgreSQL/`); read only the folder for the engine the project uses.

### Data-Intensive Systems

`templates/DataSystems/README.md`

Read when choosing a data model or datastore, designing storage, encoding or schema evolution, replicating or partitioning data, picking transaction isolation, reasoning about faults, clocks, consistency or consensus, or building batch and stream pipelines. It routes to one skill per chapter of Martin Kleppmann's *Designing Data-Intensive Applications*.

### DevOps and Cloud Infrastructure

`templates/DevOps/README.md`

Read when building or changing CI/CD pipelines, infrastructure as code, configuration management, deployments, monitoring and logging, or cloud resources. It routes to one folder per infrastructure (`Practices/` for platform-neutral practice, `AWS/`, `Azure/`); read `Practices/` plus only the folder for the platform the project uses.

### Security Engineering

`templates/Security/README.md`

Read when threat-modeling, designing or reviewing authentication, access control, cryptography, protocols, payments, personal data, monitoring, or anything with a trust boundary, or when weighing security against usability, cost, and incentives. It routes to one skill per chapter of Ross Anderson's *Security Engineering* (3rd edition), merged with what the 1st and 2nd editions add, consulted by `actions/architecture.md`, `actions/dev.md`, `actions/review.md`, and `actions/code-review.md`.

### Marketing

`templates/Marketing/README.md`

Read when planning marketing or business strategy, positioning a product, writing a value proposition, segmenting and targeting, branding, pricing, planning campaigns and channels, or writing persuasive copy. It routes to one folder per book (Rumelt's *Good Strategy Bad Strategy*, Dunford's *Obviously Awesome*, Kotler, Keller and Chernev's *Marketing Management*, Cialdini's *Influence*), each with one skill per chapter, consulted by `actions/strategy.md`.

### Domain-Driven Design

`templates/DDD/README.md`

Read when naming domain concepts, modeling entities, value objects, aggregates, services, events, factories, or repositories, isolating the domain from infrastructure, refactoring toward a deeper model, or deciding bounded contexts, context maps, and the core domain. It routes to one skill per chapter of Eric Evans's *Domain-Driven Design*, consulted by `actions/ddd.md`.

### BDD Patterns

`templates/BDD/README.md`

Read when discovering examples for a feature, writing Gherkin scenarios, automating acceptance criteria through the UI or APIs, connecting scenarios to unit tests, or publishing living documentation. It routes to one skill per chapter of John Ferguson Smart's *BDD in Action*, consulted by `actions/bdd.md`.

### TDD Test Patterns

`templates/TDD/README.md`

Read when writing tests first, choosing the next test, getting a failing test to pass, or refactoring under green. It routes to one skill per chapter of Kent Beck's *Test-Driven Development: By Example*.

### JavaScript

`templates/JavaScript/README.md`

Read when writing, testing, or reviewing JavaScript or TypeScript: values and coercion, functions and closures, arrays and objects, higher-order functions, classes, errors, regular expressions, modules, async code, the DOM and events, canvas, HTTP and forms, or Node.js. It routes to one skill per chapter of Marijn Haverbeke's *Eloquent JavaScript*, consulted by `actions/dev.md`, `actions/tdd.md`, `actions/bdd.md`, and `actions/review.md` when the project is JavaScript.

### Modern Web Platform

`templates/ModernWeb/README.md`

Read when writing, reviewing, or modernizing HTML, CSS, or browser JavaScript: modals, popovers, menus, tooltips, forms and validation, responsive layout, theming, motion and view transitions, page and interaction performance, accessible native components, passkeys and untrusted HTML, built-in JavaScript APIs that replace utility libraries, and on-device AI. It routes by capability to one skill each, with the Baseline browser support policy and a catalog of legacy patterns to replace, consulted by `actions/dev.md`, `actions/review.md`, `actions/code-review.md`, `actions/uiux.md`, and `actions/ui-review.md`.

### LLMs and Machine Learning Systems

`templates/LLM/README.md`

Read when building, adapting, evaluating, or reviewing features that use large language models or other ML models: choosing a model, prompts, RAG, agents and tools, fine-tuning, embeddings and semantic search, evaluation and AI-as-judge, inference cost and latency, model internals in PyTorch, training data and features, deployment, and production failures. It routes to one folder per book (Huyen's *AI Engineering*, Alammar and Grootendorst's *Hands-On Large Language Models*, Raschka's *Build a Large Language Model (From Scratch)*, Huyen's *Designing Machine Learning Systems*), each with one skill per chapter.

## Working Rules

1. **Understand before changing.** Inspect the relevant code, architecture, dependencies, existing conventions, and applicable instructions.
2. **Follow project context.** Treat existing, valid project patterns and product specifications as the default. Identify conflicts before making assumptions.
3. **Keep changes focused.** Implement the requested outcome without unrelated refactoring, unnecessary abstractions, or scope expansion.
4. **Preserve quality.** Prioritize correctness, security, clarity, simplicity, and maintainability. Do not sacrifice them merely to deliver faster.
5. **Verify changes.** Run appropriate tests and checks when possible. Never claim verification that was not performed.
6. **Report clearly.** Summarize what changed, relevant verification results, and any unresolved issues or limitations. Write in plain, declarative sentences: never use an internal code, ID, or abbreviation on its own ("waiting on G4"); say what you are waiting for, from whom, and why ("waiting for you to approve the commit").

## Sessions and Context

Only the person can type these commands. Suggest the right one, in the tool
they use, at the moment it helps, in one line with the command ready to type:

| Moment | Claude Code | Codex | OpenCode |
|---|---|---|---|
| A new request unrelated to the work in this conversation | `/clear` | `/new` (`/clear` also clears the screen) | `/new` (Ctrl+X N) |
| The middle of a long task, with the context filling up | `/compact <what to keep>` | `/compact` | `/compact` (Ctrl+X C) |

- A follow-up, a correction, or the next step of the current task is not a
  new request: it depends on what this conversation knows, so it stays.
- Before suggesting either, save the work where a fresh context finds it:
  changes in the working tree or committed, decisions in their records (the
  spec, the tasks or run record, the board). A cleared conversation is gone.
- With Claude Code, write the focus for them:
  `/compact keep the API changes and the open refund question`.
  Codex and OpenCode take no focus text, so first write a short status (done,
  next, open questions) in the task's record or your reply; the summary keeps it.
- Never stop the work to wait for the command.

## Project Rules

Each rule this repository enforces lives once, as a row below. Docs explain a rule by linking to its ID; they never restate it. Add a row when a review catches the same mistake twice.

| ID | Rule | Applies to | Enforced by | Checkable | Why |
|---|---|---|---|---|---|
| ROOT-01 | An installed script runs only when it is the entry point, decided by `realpathSync(process.argv[1]) === realpathSync(<the script's file>)`, so it runs the same through a symlinked path. | `templates/**/*.mjs` | test | yes | Node resolves symlinks in `import.meta.url`, not in `process.argv[1]`; unresolved, the check skips `main` and exits 0. `tests/entry-points.test.mjs` runs every script through a symlink. |
| ROOT-02 | An installed script that cannot finish (a crash, a broken config, outside git) says why on stderr and exits 2, never 1, which means the check found problems. A hook that 2 would block reports and lets the action through instead. | `templates/**/*.mjs` | test | yes | CI reads exit 1 as a failing check, so a crash that exits 1 looks like a real finding and nobody fixes the check. `tests/exit-codes.test.mjs` breaks every script and checks its code. |
| ROOT-03 | A message to the user names things in plain words. An ID or internal code may follow its plain name in parentheses, never stand alone, and the Scrum approvals are called by name (sprint plan approval, architecture approval, item acceptance, commit approval, merge approval), not by code. | `templates/scrum/**/*.md`, every message to the user | test, review | partly | Users saw "waiting for G4" and could not tell what was being asked of them. `tests/plain-language.test.mjs` fails if a gate code comes back into the Scrum templates; the rest is caught in review. |
| ROOT-04 | Every fenced code block in a template or published skill names its language after the opening fence (`text` for trees and plain output). Library examples keep their book's language; agents translate them into the project's language, which the installer detects and lists under *Project Languages* in the generated `AGENTS.md`. | `templates/**/*.md`, `skills/**/*.md` | test | yes | An unlabeled Python example read as pseudocode was copied into a TypeScript project. `tests/code-languages.test.mjs` fails on an unlabeled block; `tests/languages.test.mjs` covers the detection. |

## Instruction Priority

When instructions conflict:

1. Follow applicable system and developer instructions.
2. Follow the most specific applicable project instructions and task requirements.
3. Use the general principles in `CleanCode_Uncle_Bob/README.md` and the established repository conventions.
4. If a material conflict remains unresolved, explain it rather than silently choosing an interpretation.

## Completion Standard

A task is complete when the requested outcome is implemented, relevant requirements are respected, appropriate verification has been performed where possible, and the result is maintainable.

**Read the relevant instructions, understand the problem, make the smallest appropriate change, and leave the codebase clear and reliable.**
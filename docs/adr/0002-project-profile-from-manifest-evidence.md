# ADR-0002: The project profile is detected from manifest evidence and kept in one table

**Status:** Accepted
**Date:** 2026-12-06
**Deciders:** the user (2026-12-06: agreed to the plan's recommendations)
**Areas:** Technology, Cross-cutting conventions
**Related:** [Plan](../harness/project-intelligence/plan.md), [ADR-0001](0001-optional-project-dependencies-for-installed-tools.md)

## Context
The installer detects languages from root build files (`bin/languages.ts`) and writes them into `AGENTS.md`. The project-intelligence plan extends this to frameworks, database access layer, test runner, linter, type checker, package manager, and continuous integration service. A detection that is wrong becomes a wrong instruction to every agent, so how facts are found, recorded, and corrected matters more than how many are found.

## Options considered
### Option A — Ask the user to fill in a form
Always correct, but it is the manual configuration the plan wants to remove.
### Option B — Infer from source code (imports, folder names)
Finds more, but is slow, wrong often, and cannot be explained to the user.
### Option C — Detect from manifests and config files, with evidence, from one table
A table maps a dependency name or config file to a fact (`prisma` in `package.json` means "Prisma"; `.github/workflows/` means "GitHub Actions"). Each detected fact stores the file that proved it. Facts without evidence are omitted.
### Option D — Run the project's own tools to ask them
Exact for some tools, but executes project code during install and needs the dependencies installed.

## Decision
Option C. It is explainable, offline, runs no project code, and the user can see why each fact is there. The table lives in one source file and covers a small, named set of ecosystems; adding a tool is one table row. The profile is written twice: a marked block in `AGENTS.md` for agents and `.skills-code-kit/profile.json` for tools, and both are regenerated from the same detection result. An edit by the user to the block is kept on rerun, as for every installed file.

## Consequences
- **Positive:** every fact can be traced to a file; nothing runs; adding a tool is a one-row change.
- **Negative:** tools the table does not name are not detected; a dependency listed but unused is detected anyway.
- **Follow-up:** the first release covers JavaScript and TypeScript, Python, and Java (plan, 2026-12-06).

## Compliance
- Detection reads manifest and config files only. It MUST NOT execute project code, run the project's package manager, or call a network service.
- Every detected fact MUST carry the path of the file that proved it, and a fact with no evidence MUST be omitted rather than guessed.
- Detection rules live in one table in one source file; a rule is a dependency name or file pattern mapped to a fact, never inline conditions scattered through the installer.
- User edits to the generated profile block are kept on rerun unless `--overwrite` is given.
- Where it applies: `bin/**`.
- Enforced by a test that detects a fixture project and checks each fact's evidence, and by review.

## Gate entries
| Detect or describe the project's stack, framework, test runner, or linter | profile, detect, framework, orm, test runner, linter, stack | `bin/**` | [ADR-0002](0002-project-profile-from-manifest-evidence.md) |

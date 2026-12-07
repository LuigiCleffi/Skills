# Feature Specification: Project profile and kit health

**Feature Branch**: `feat/project-profile`

**Created**: 2026-12-06

**Status**: Ready for Implementation

**Input**: User description: a strategy proposal to make the kit an "engineering operating system for AI agents", narrowed in the [plan](plan.md) (approved 2026-12-06) to project detection plus `doctor`, `update`, and `audit` commands, then split here because the plan holds more than three stories.

## 1. Problem Statement

The installer detects only the project's programming languages (`bin/languages.ts`) and writes them into the generated `AGENTS.md`. The agent is not told which framework, database access layer, test runner, linter, or continuous integration service the project already uses, so it guesses or the developer types it in. The checks the kit enforces (`checks/config.json`) start empty, so a fresh install protects nothing until the developer lists the commands by hand. After install, `verify` reports changed files, but no command says whether the kit as a whole still works (hooks wired, configuration valid, files present).

## 2. Goals and Scope

### Goals

- After install, `AGENTS.md` states what the project is built with, and each statement names the file that proves it.
- A fresh install can offer the project's own test, lint, and type-check commands as quality checks, so the developer confirms instead of authors them.
- One command tells the developer whether the kit is healthy and, if not, how to fix each problem.

### In Scope

- Detection for the JavaScript and TypeScript, Python, and Java ecosystems ([ADR-0002](../../adr/0002-project-profile-from-manifest-evidence.md), plan decision).
- The facts: framework, database access layer, test runner, linter, formatter, type checker, package manager, and continuous integration service. Languages stay as they are.
- A generated "Detected Project" section in `AGENTS.md` and a machine-readable `.skills-code-kit/profile.json`.
- A confirmed write of detected commands into `checks/config.json`.
- A `doctor` command on the kit CLI, whose report is titled "kit health".

### Out of Scope

- Detecting architecture patterns or conventions from source code.
- Security scanning, benchmarking generated code, learned rules, packs, `uninstall`, `explain`, and renaming the default command to `init`.
- Changing the installed `tools/doctor.mjs`, which checks the machine, not the kit.
- Ecosystems other than the three named. The installer keeps detecting their languages as today.

Next features, each its own specification:

1. `update` command: rerun the install from the lock's recorded groups and answers.
2. `audit` command: a readable report of profile, configured gates, health findings, and startup context.

## 3. User Scenarios & Testing

### User Story 1 — See what the project is built with (Priority: P1)

**Story:** As a developer installing the kit into an existing project, I want the generated `AGENTS.md` to state the project's stack with evidence, so that the agent follows what the project already uses without my describing it.

**Why this priority:** Every other capability reads this profile.

**Independent Test:** Run the installer on fixture projects and compare the generated section and `.skills-code-kit/profile.json` with the expected facts and evidence files.

**Acceptance Scenarios:**

1. **Given** a project whose `package.json` lists `next`, `prisma`, `vitest`, `eslint`, and `typescript`, and which has `.github/workflows/ci.yml`, **When** the developer installs the kit, **Then** the "Detected Project" section names Next.js, Prisma, Vitest, ESLint, TypeScript, and GitHub Actions, each followed by the file that proved it.
2. **Given** an empty folder, **When** the developer installs the kit, **Then** the section says nothing was detected and lists no fact.
3. **Given** a section the developer edited after install, **When** the developer reruns the installer, **Then** the edit is kept and the installer says the section was kept.
4. **Given** a Python project with `pyproject.toml` listing `django`, `pytest`, and `ruff`, **When** the developer installs the kit, **Then** the section names Django, pytest, and Ruff with `pyproject.toml` as evidence.

### User Story 2 — Start with real quality checks (Priority: P2)

**Story:** As a developer with a fresh install, I want the installer to offer my project's own test, lint, and type-check commands as quality checks, so that the checks protect the project from the first day.

**Why this priority:** An unconfigured gate protects nothing, but the profile is useful without it.

**Independent Test:** Install into a fixture with `package.json` scripts and check `checks/config.json` after each answer.

**Acceptance Scenarios:**

1. **Given** `checks/config.json` has no commands and `package.json` defines `test` and `lint` scripts, **When** the developer installs and confirms, **Then** `checks/config.json` lists `npm test` and `npm run lint`.
2. **Given** the same project, **When** the developer declines, **Then** `checks/config.json` is unchanged and the installer prints the commands it found.
3. **Given** `checks/config.json` already lists commands, **When** the developer reruns the installer, **Then** the installer does not offer or change them.

### User Story 3 — Know whether the kit is healthy (Priority: P3)

**Story:** As a developer, I want one command that says whether the kit is installed correctly and how to fix what is not, so that I find a broken hook before it silently stops protecting the project.

**Why this priority:** It protects the value of the first two stories over time, but nothing depends on it.

**Independent Test:** Run `doctor` on a fresh install and on copies with one thing broken each.

**Acceptance Scenarios:**

1. **Given** a fresh install, **When** the developer runs `npx skills-code-kit doctor`, **Then** the "kit health" report shows every check passing and the command exits 0.
2. **Given** an installed guards hook deleted from `.claude/settings.json`, **When** the developer runs `doctor`, **Then** the report names the missing hook, gives the command that restores it, and the command exits 1.
3. **Given** an installed tool file deleted, **When** the developer runs `doctor`, **Then** the report names the file and the fix, and exits 1.
4. **Given** the command runs outside a project that has the kit installed, **When** the developer runs `doctor`, **Then** it says no install was found and exits 2.

## 4. Functional Requirements

- **FR-001:** The installer MUST detect, from manifest and config files only, the facts named in scope for the JavaScript and TypeScript, Python, and Java ecosystems, and MUST recognize at least these tools:
  - JavaScript and TypeScript: Next.js, React, Express, NestJS, Prisma, Drizzle, Jest, Vitest, ESLint, Prettier, Biome, TypeScript, npm, pnpm, yarn.
  - Python: Django, FastAPI, Flask, SQLAlchemy, pytest, Ruff, Black, mypy, pip, Poetry, uv.
  - Java: Spring Boot, Hibernate, JUnit, Maven, Gradle, Checkstyle.
  - Continuous integration: GitHub Actions, GitLab CI, CircleCI.
- **FR-002:** Every detected fact MUST record the path of the file that proved it, and a fact without evidence MUST be omitted.
- **FR-003:** Detection MUST NOT execute project code, run a package manager, or use the network ([ADR-0002](../../adr/0002-project-profile-from-manifest-evidence.md)).
- **FR-004:** Detection rules MUST live in one table in one source file.
- **FR-005:** The installer MUST write a "Detected Project" block into the generated `AGENTS.md`, beside "Project Languages", delimited by markers, listing each fact with its evidence, or saying that nothing was detected. The rest of `AGENTS.md` is refreshed on rerun as today.
- **FR-006:** The installer MUST write the same facts to `.skills-code-kit/profile.json`, and the file MUST list the same facts as the block. When the installer leaves the block unwritten (an edited block or file is kept), the file keeps the facts it had, so it always lists the facts of the block the kit last wrote.
- **FR-007:** On rerun, the installer MUST keep a "Detected Project" block whose content differs from what it last generated, MUST say the block was kept, and MUST replace it only with `--overwrite`. An unedited block is refreshed. When no hash of the last generated block is recorded (`profile.json` is missing), the installer cannot tell an edit from older output: it keeps the block and says it could not tell.
- **FR-008:** When the checks group is installed, `checks/config.json` lists no commands, and test, lint, or type-check commands are detected, the installer MUST offer them and write them only after the developer confirms; under `--yes` it MUST NOT write them and MUST print them. The commands are: JavaScript and TypeScript, `package.json` scripts named `test`, `lint`, and `typecheck`; Python, `pytest`, `ruff check`, and `mypy`, each when detected; Java, `mvn test` for Maven or `./gradlew test` for Gradle.
- **FR-009:** The installer MUST NOT offer or change commands in a `checks/config.json` that already lists commands.
- **FR-010:** The CLI MUST provide `doctor`, whose report is titled "kit health", that checks: the lock exists; each installed file is present; each hook the install recorded is present in `.claude/settings.json`; each installed configuration file parses; the installed kit version against the running one.
- **FR-011:** For every failed check, `doctor` MUST name the problem and the command that fixes it.
- **FR-012:** `doctor` MUST only read; it MUST NOT change a file or call the network.
- **FR-013:** `doctor` MUST exit 0 when every check passes, 1 when a check fails, and 2 when it cannot run, with the reason on stderr, following the exit-code convention of ROOT-02. It MUST exit 2 when no install is found.
- **FR-014:** `doctor` MUST support `--json`, printing one JSON object with the same checks and nothing else on stdout.
- **FR-015:** The README MUST name the profile, the confirmed checks, and `doctor`.
- **FR-016:** The installer MUST accept `--suggest-checks` and `--no-suggest-checks` to answer the confirmation of FR-008; under `--yes` without either flag the commands are printed and not written.
- **FR-017:** The installer MUST record in the lock which hooks it added, and `doctor` MUST check only those. For a lock without that record, `doctor` MUST skip the hook check and say it was skipped.
- **FR-018:** Detection MUST count a tool only when a manifest declares it (a dependency, a dependency table key, a `[tool.<name>]` section, an artifact id, or a plugin id), never from a name in a comment, description, or longer package name. It MUST skip a folder or file whose name has characters other than letters, digits, `.`, `_`, `-`, `@`, and `+`, with a warning, so no name reaches `AGENTS.md` or a suggested command unsafely. A name that starts with `-` is also unsafe, because a command reads it as an option. For Python, a dependency counts only inside a dependency list, table, or key, not under a project name, keywords, or classifiers.

## 5. Domain Rules and Invariants

- A fact is shown only with its evidence file.
- The kit never overwrites an edit the developer made, unless `--overwrite` is given.
- A confirmed command is written only after the developer's answer.
- The two profile outputs (section and JSON) always come from one detection result.

## 6. Edge Cases and Failure Scenarios

- **Malformed `package.json` or `pyproject.toml`:** that file yields no facts, a warning names it, and the other files are still read.
- **Monorepo with several manifests:** facts are detected per folder that holds a manifest, and each fact names its folder in its evidence.
- **Dependency listed under a dev-only group:** still detected; the evidence names the file.
- **Two test runners listed:** both are reported; none is chosen for the developer.
- **`package.json` script named `test` that runs a placeholder (`echo "no test"`):** not offered as a check.
- **`.skills-code-kit/profile.json` edited by hand:** overwritten on rerun, since the block in `AGENTS.md`, not the JSON, is the editable surface. [Assumed]
- **`doctor` run with a lock from an older kit version:** reported as "installed kit older than the running one" with the update command; not an error by itself.
- **`.claude/settings.json` is not valid JSON:** the hooks check fails with the file named; the other checks still run.
- **Unexpected error in detection or `doctor`:** reason on stderr; `doctor` exits 2, the installer continues without a profile and says so.

## 7. Key Entities

- **Fact**: one detected statement about the project, with a category (framework, database access, test runner, linter, formatter, type checker, package manager, continuous integration), a name, and an evidence path.
- **Project profile**: the facts of one detection run.
- **Suggested check**: a test, lint, or type-check command found in a manifest, offered for `checks/config.json`.
- **Health check**: one item `doctor` verifies, with its result and its fix.

## 8. Success Criteria

### Measurable Outcomes

- **SC-001:** On the Next.js fixture of US1 scenario 1, the section lists all six facts, each with its evidence file, in an automated test.
- **SC-002:** On an empty folder, the section lists zero facts, in an automated test.
- **SC-003:** On this repository, detection finishes in under one second and every fact it lists resolves to an existing file.
- **SC-004:** `doctor` exits 0 on a fresh install and exits 1, naming the fix, for each broken fixture of US3, in automated tests.
- **SC-005:** `doctor --json` parses and holds the same checks as the text report.
- **SC-006:** Every acceptance scenario and edge case above has an automated test that passes.

## 9. Assumptions and Dependencies

### Assumptions

- Beyond the tools FR-001 requires, further tools may be added to the table at implementation, reviewed with the table.
- Default confirmation for suggested checks is "no" when the installer is not interactive.
- The "Detected Project" block is editable, the JSON is generated.

### Dependencies

- The install lock and its edited-file rule (`bin/lock.ts`).
- The language detection and the generated `AGENTS.md` (`bin/languages.ts`).
- `checks/config.json` from the checks group.
- [ADR-0002](../../adr/0002-project-profile-from-manifest-evidence.md).

### Open Questions

Open Questions: None.

## 10. Traceability and Verification

| Requirement | Verified by |
|---|---|
| FR-001, FR-002 | US1 scenarios 1, 2, 4; SC-001, SC-002 |
| FR-003, FR-004 | review against ADR-0002; a test that detection touches no process or network |
| FR-005, FR-006 | US1 scenario 1; test comparing section and JSON |
| FR-007 | US1 scenario 3 |
| FR-008, FR-009 | US2 scenarios 1 to 3; placeholder-script edge case |
| FR-010, FR-011, FR-012 | US3 scenarios 1 to 3 |
| FR-013 | US3 scenario 4; exit-code test (ROOT-02) |
| FR-014 | SC-005 |
| FR-015 | review of the docs diff |
| FR-016 | US2 scenarios 1 and 2; `--yes` test |
| FR-017 | US3 scenario 2; test with an older lock |

## 11. Change History

| Date | Change | Why | Decided by | Affects |
|---|---|---|---|---|
| 2026-12-06 | Added FR-018: detection reads declared dependencies only and skips unsafe folder and file names | Review of commit bbc3da7 found prose matched as dependencies and folder names reaching shell commands | the user (approved fixing review findings 1 to 4) | FR-001, FR-002, FR-008; `bin/profile.ts`, `tests/profile.test.mjs`; checklist REQ-01, REQ-08 |
| 2026-12-06 | FR-018 extended (leading `-`, Python dependency positions); FR-007 covers a missing `profile.json` | Review of commit 144f4f9, findings 4 to 6 | the user (approved fixing review findings 2 to 7) | FR-007, FR-018; `bin/profile.ts`, `bin/cli.ts` |
| 2026-12-06 | FR-006: `profile.json` keeps its facts when the block was not written | Review of commit 63a5bed: `audit` reported no drift for a stale AGENTS.md | the user (approved fixing review findings 1 to 5) | FR-006; `bin/cli.ts`; audit specification FR-003 |

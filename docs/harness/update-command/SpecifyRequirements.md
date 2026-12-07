# Feature Specification: `update` command

**Feature Branch**: `feat/update-command`

**Created**: 2026-12-06

**Status**: Ready for Implementation

**Input**: The `update` capability of the [project-intelligence plan](../project-intelligence/plan.md) (approved 2026-12-06), split from the [profile and health specification](../project-intelligence/SpecifyRequirements.md), where it is listed as the first of the next features. The user agreed on 2026-12-06 to record install answers in the lock, to offer `--dry-run`, to apply only the running kit's version, and to refresh the profile.

## 1. Problem Statement

Updating the kit means knowing to rerun the installer with the same groups. The update notice prints that command, but the installer asks a dozen more questions (agents, commands, MCP, harness level, Playwright, one per hook), and none of the answers is stored. A rerun with `--yes` applies every default, so it can add a hook the developer declined or change the agent files. A developer who wants to see what an update would touch first has no way to do it without running it.

## 2. Goals and Scope

### Goals

- One command brings the installed kit to the running version, with the choices the developer made at install.
- The developer can see what would change before anything is written.
- Files the developer edited are never overwritten without being asked.

### In Scope

- An `update` command on the kit CLI, with `--dry-run` and `--overwrite`.
- Recording the answers given at install in the lock ([ADR-0003](../../adr/0003-install-answers-recorded-in-the-lock.md)).
- Refreshing the detected-project block as the install does.

### Out of Scope

- Fetching a newer kit. `update` applies the version that is running; `npx skills-code-kit@latest update` runs the newest ([ADR-0003](../../adr/0003-install-answers-recorded-in-the-lock.md) does not change this).
- Adding or removing a group. `install --groups` does that.
- Removing files or hooks. A file or hook the new kit no longer ships is left in place; `uninstall` is a separate feature.
- `audit`, which has its own specification.
- Previewing hook changes, MCP registrations, or the profile in `--dry-run` (it previews files).
- Steps that are not recorded answers: `update` does not set the output style again and does not list suggested checks (`--suggest-checks` still works).
- Changing the update notice and the `doctor` fixes: they now name `update` instead of `install --groups ... --yes` (review of commit 2b4400b).

## 3. User Scenarios & Testing

### User Story 1 — Bring the kit up to date (Priority: P1)

**Story:** As a developer with the kit installed, I want one command that applies the running kit version with my earlier choices, so that I do not repeat the install questions or undo my choices.

**Why this priority:** It is the command; the other stories refine it.

**Independent Test:** Install with non-default answers into a fixture, change one untouched template file and one file the developer edited, run `update`, and compare files and the lock.

**Acceptance Scenarios:**

1. **Given** an install whose lock records groups and answers, and a template file that changed in the running kit, **When** the developer runs `update`, **Then** the changed file is updated, files already current are listed as up to date, and the command asks no question.
2. **Given** a file the developer edited after install, **When** the developer runs `update`, **Then** the file is kept, the output names it with the `--overwrite` hint, and the command exits 0.
3. **Given** the same edited file, **When** the developer runs `update --overwrite`, **Then** the file is replaced.
4. **Given** an install where the developer declined the guards hook and chose `--agents claude`, **When** the developer runs `update`, **Then** the guards hook is not added and no agent files for other tools appear.
5. **Given** a project with nothing to change, **When** the developer runs `update`, **Then** the output says everything is up to date.

### User Story 2 — See what would change first (Priority: P2)

**Story:** As a developer, I want to preview the update, so that I can decide before any file changes.

**Why this priority:** It makes the command safe to try, but the command works without it.

**Independent Test:** Run `update --dry-run` on the fixture of story 1 and compare the project, byte for byte, before and after.

**Acceptance Scenarios:**

1. **Given** the fixture of story 1, **When** the developer runs `update --dry-run`, **Then** the output lists the files that would be installed, updated, and kept, and no file in the project, the lock, or `.claude/settings.json` changes.
2. **Given** the same fixture, **When** the developer runs `update`, **Then** the files written are the ones the preview listed as installed or updated.

### User Story 3 — Update a project installed by an older kit (Priority: P3)

**Story:** As a developer whose install predates the recorded answers, I want `update` to still work and to tell me what it assumed, so that I can fix it.

**Why this priority:** It covers projects installed before this change; new installs do not need it.

**Independent Test:** Delete `answers` from a fixture's lock and run `update`.

**Acceptance Scenarios:**

1. **Given** a lock with groups but no `answers`, **When** the developer runs `update`, **Then** the groups are reinstalled, every answer takes its default, the output says so, and the lock now holds `answers`.
2. **Given** no lock, **When** the developer runs `update`, **Then** it says no install was found, points to `npx skills-code-kit`, and exits 2.
3. **Given** a lock written by a newer kit than the running one, **When** the developer runs `update`, **Then** it refuses, names both versions, and exits 2.

## 4. Functional Requirements

- **FR-001:** The CLI MUST provide `update`, which reinstalls the groups recorded in the lock with the answers recorded in the lock, using the running kit's templates. It MUST NOT use the network.
- **FR-002:** `update` MUST ask no question and MUST work without a terminal.
- **FR-003:** A command-line flag given to `update` MUST replace the recorded answer for that option, and the new answer MUST be recorded. `update` MUST reject `--groups`, saying that `install --groups` adds or removes a group, and exit 2.
- **FR-004:** `update` MUST write files by the same rules as the install: a new file is written, a file unchanged since the last install is updated, a file the developer edited is kept and named with the `--overwrite` hint, and `--overwrite` replaces it.
- **FR-005:** `update` MUST refresh the detected-project block and `.skills-code-kit/profile.json` as the install does, keeping an edited block (FR-007 of the [profile specification](../project-intelligence/SpecifyRequirements.md)).
- **FR-006:** `update` MUST add a hook only when its recorded answer is yes, MUST NOT add a hook whose answer is no, and MUST NOT remove a hook or a file. It MUST leave an existing `enforce` value in `harness/config.json` unchanged and record the level it finds; the recorded harness answer applies only to a `harness/config.json` that `update` writes for the first time.
- **FR-007:** `update --dry-run` MUST print, for each file, whether it would be installed, updated, kept, or is up to date, and MUST NOT write a file, the lock, `.claude/settings.json`, or an MCP configuration. It MUST say that hooks and MCP registrations are not previewed, and exit 0.
- **FR-008:** The installer MUST record in the lock's `answers` the answers `playwright`, `agents`, `harness`, `guards`, `checks`, `worktreeHook`, `harnessHelpers`, `updateNotice`, and `mcp`, each as resolved from a flag, a prompt, or a default, keyed by the option's name, holding only a boolean, a fixed word, or a list of known names ([ADR-0003](../../adr/0003-install-answers-recorded-in-the-lock.md)). It MUST NOT record `overwrite`, `yes`, `suggestChecks`, or `dryRun`, which are per run. It MUST record `commands` only when `--commands` was given; otherwise `update` detects the tools again, as a rerun of `install` does.
- **FR-009:** For an answer with no recorded value (an older lock, or a question added by a newer kit), `update` MUST use the default and MUST name each such answer in its output. It MUST name only answers whose question the installed groups would ask: an unasked question, such as a hook of a group that is not installed, is not unrecorded.
- **FR-010:** Code that reads `answers` MUST ignore keys it does not know and MUST treat a value of the wrong type as unrecorded, with a warning.
- **FR-011:** `update` MUST print a summary: the installed version and the running version, and the files installed, updated, kept, and up to date. When nothing changes and the versions match, it MUST say everything is up to date.
- **FR-012:** `update` MUST exit 0 when it finishes (including when files were kept), and 2 when it cannot run, with the reason on stderr (ROOT-02): no lock, a lock without groups, a lock from a newer kit, `--groups` given, or an unexpected error.
- **FR-013:** A group in the lock that the running kit no longer ships MUST be skipped with a warning naming it; the others still update.
- **FR-014:** The README MUST name `update`, `--dry-run`, and what `update` does not do (add groups, remove files, fetch a newer kit).

## 5. Domain Rules and Invariants

- The kit never overwrites an edit the developer made, unless `--overwrite` is given.
- `--dry-run` writes nothing.
- `update` repeats the install the lock describes; it never changes the developer's recorded choices unless a flag says so.
- The lock never holds a path, a command, a secret, or free text.

## 6. Edge Cases and Failure Scenarios

- **Lock without `groups` (before 1.3.1):** exit 2, with `npx skills-code-kit` as the fix.
- **A hook listed as yes whose settings file is not valid JSON:** the installer's existing behavior applies: the file is left unchanged and the hook command is printed.
- **A kit file the developer deleted:** treated as new and written again.
- **`AGENTS.md` edited outside the profile block:** kept as an edited file; the block inside it is not refreshed because the file is not written. The output names the file.
- **An `answers` value of the wrong type or an unknown key:** ignored per FR-010.
- **Two runs in a row:** the second reports everything up to date.
- **`--dry-run` with `--overwrite`:** edited files are listed as updated, since that is what the real run would do.
- **Unexpected error:** reason on stderr, exit 2, no partial lock written beyond what the install already guarantees.

## 7. Key Entities

- **Lock**: `.skills-code-kit/lock.json`: version, groups, hooks, answers, file hashes.
- **Answer**: one resolved install question, keyed by its option name.
- **File state**: new, same, untouched, or modified (already defined by the lock).
- **Update report**: the per-file result and the version line.

## 8. Success Criteria

### Measurable Outcomes

- **SC-001:** In an automated test, an install with non-default answers followed by `update` leaves every answer in the lock and adds no file or hook the answers excluded.
- **SC-002:** In an automated test, `update --dry-run` leaves every file in the project byte-identical, including the lock and `.claude/settings.json`.
- **SC-003:** In an automated test, the files `update` writes equal the files the preceding `--dry-run` listed as installed or updated.
- **SC-004:** In an automated test, an edited file survives `update` and is replaced by `update --overwrite`.
- **SC-005:** Every exit-2 case of FR-012 has an automated test that checks the code and the stderr message.
- **SC-006:** Every acceptance scenario and edge case above has an automated test that passes.

## 9. Assumptions and Dependencies

### Assumptions

- Hook questions are answered per hook, so each is one `answers` key; declining one is recorded as false.
- `update` runs the same code path as `install` with options built from the lock, rather than a second implementation. [Assumed]
- `suggestChecks` is not recorded and not applied by `update`: suggested checks stay an install-time confirmation.

### Dependencies

- The install lock, file states, and hooks record (`bin/lock.ts`).
- The installer and its options (`bin/cli.ts`).
- [ADR-0003](../../adr/0003-install-answers-recorded-in-the-lock.md) and [ADR-0002](../../adr/0002-project-profile-from-manifest-evidence.md).

### Open Questions

Open Questions: None.

## 10. Traceability and Verification

| Requirement | Verified by |
|---|---|
| FR-001, FR-002 | US1 scenario 1; test that runs `update` with no terminal |
| FR-003 | test with a flag override and with `--groups` |
| FR-004 | US1 scenarios 2 and 3; SC-004 |
| FR-005 | test with an edited and an unedited profile block |
| FR-006 | US1 scenario 4; SC-001; test with a hand-edited `enforce` |
| FR-007 | US2 scenarios 1 and 2; SC-002, SC-003 |
| FR-008 | SC-001; test that lists the keys of the lock |
| FR-009, FR-010 | US3 scenario 1; tests with a wrong-typed and an unknown key |
| FR-011 | US1 scenario 5; two-run test |
| FR-012 | US3 scenarios 2 and 3; SC-005 |
| FR-013 | test with an unknown group in the lock |
| FR-014 | review of the docs diff |

## 11. Change History

| Date | Change | Why | Decided by | Affects |
|---|---|---|---|---|
| 2026-12-06 | Created, from the `update` capability of the project-intelligence plan | The first slice delivered profile and `doctor` only | the user | all |
| 2026-12-06 | FR-006, FR-008, FR-009 made exact: which answers are recorded, `commands` only when given, only asked questions named as unrecorded, an existing harness level kept | Checklist questions C-1, C-2, C-3, C-5 | the user (agreed to all recommendations) | FR-006, FR-008, FR-009; ADR-0003 compliance; checklist REQ-07, REQ-08, REQ-14 |
| 2026-12-06 | Out of scope now says `update` skips the output style and suggested-check listing; the update notice and `doctor` name `update` | Review of commit 2b4400b, findings 1 to 3 | the user (approved fixing review findings 1 to 4) | `bin/cli.ts`, `bin/doctor.ts`, `templates/tools/kit-update.mjs`, README |

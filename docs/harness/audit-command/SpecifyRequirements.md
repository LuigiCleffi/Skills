# Feature Specification: `audit` command

**Feature Branch**: `feat/audit-command`

**Created**: 2026-12-06

**Status**: Ready for Implementation

**Input**: The `audit` capability of the [project-intelligence plan](../project-intelligence/plan.md) (approved 2026-12-06), listed as the second of the next features in the [profile and health specification](../project-intelligence/SpecifyRequirements.md), after the [update command](../update-command/SpecifyRequirements.md). The user decided on 2026-12-06 that `audit` does not run the installed `tools/context-audit.mjs`.

## 1. Problem Statement

A project that installed the kit has several protections, and each one is only as good as its configuration. The guards block secrets and destructive commands by default, but `protectedPaths`, `protectedBranches`, and the production markers start empty. The checks hook refuses a pull request from an unchecked commit, but the list of commands it runs starts as a placeholder. The harness gate can be installed and not wired into Claude Code. `doctor` says whether the kit is installed correctly; nothing says what the installed kit protects, what is still unconfigured, and whether `AGENTS.md` still describes the project.

## 2. Goals and Scope

### Goals

- One readable report of where the project stands: what it is built with (and whether what the kit recorded still holds), which gates are on and how they are configured, whether the kit is healthy, and where to measure the startup context.
- The same report for an agent, as one JSON object.
- Every line of the report traces to a file the developer can open and edit.

### In Scope

- An `audit` command on the kit CLI with `--json`.
- Four sections: project profile (with drift against what `AGENTS.md` was told), gates, kit health, and startup context.
- Gates: harness, guards, checks.

### Out of Scope

- Running the installed `tools/context-audit.mjs` or any other project code ([ADR-0002](../../adr/0002-project-profile-from-manifest-evidence.md)). `audit` names the command and prints no token count.
- Security scanning, dependency or license audits, benchmarking, and learned rules (separate plans).
- Changing any file. The report names the fix; it never applies one.
- A threshold that makes `audit` fail for an unconfigured gate (`--strict`).
- Other installed tools (`worktree-slot`, `kit-update`, `cycle-metrics`) beyond what kit health already checks.

## 3. User Scenarios & Testing

### User Story 1 — See where the project stands (Priority: P1)

**Story:** As a developer or team lead, I want one report of the project's stack, its gates, and the kit's health, so that I know what is protected and what is left to configure.

**Why this priority:** It is the command.

**Independent Test:** Install into fixture projects, change one thing each, run `audit`, and compare the report with the files.

**Acceptance Scenarios:**

1. **Given** a fresh install of the checks, guards, and harness groups with all hooks accepted, **When** the developer runs `npx skills-code-kit audit`, **Then** the report shows the detected facts with their evidence, harness `on` with its enforcement level, guards `on` with `protectedPaths`, `protectedBranches`, and production markers listed as empty and the file to edit, checks `on` with zero commands and `checks/config.json` as the file to edit, kit health passing, and the command to measure startup context.
2. **Given** the guards hook was declined at install, **When** the developer runs `audit`, **Then** guards is reported as installed but not wired into Claude Code, with `npx skills-code-kit update --guards` as the fix.
3. **Given** the checks group is not installed, **When** the developer runs `audit`, **Then** checks is reported as not installed, with the install command, and this is not a failure.
4. **Given** a dependency added to `package.json` after install, **When** the developer runs `audit`, **Then** the profile section lists the new fact as "new since install" with `update` as the fix, and lists a fact that is no longer found as "no longer found".
5. **Given** a kit-health check fails (a deleted installed file), **When** the developer runs `audit`, **Then** the failure appears in the kit health section with its fix and the command exits 1.

### User Story 2 — Read the report from an agent (Priority: P2)

**Story:** As an agent working in the project, I want the report as one JSON object, so that I can read the gates and the profile without parsing text.

**Why this priority:** It extends the report to tools; the text report works without it.

**Independent Test:** Run `audit --json` on the fixture of story 1 and compare its facts with the text report.

**Acceptance Scenarios:**

1. **Given** the fixture of story 1 scenario 1, **When** the developer runs `audit --json`, **Then** stdout holds one JSON object and nothing else, with the same facts, gates, and health checks as the text report.

### User Story 3 — Audit a project with a partial or broken setup (Priority: P3)

**Story:** As a developer, I want `audit` to report what it can and say what it cannot read, so that one broken file does not hide the rest.

**Why this priority:** It protects the other stories from failing on messy projects.

**Independent Test:** Break one file per fixture and run `audit`.

**Acceptance Scenarios:**

1. **Given** `guards/config.json` is not valid JSON, **When** the developer runs `audit`, **Then** the guards line says its configuration could not be read and names the file, and the other sections are still reported.
2. **Given** no install (no lock), **When** the developer runs `audit`, **Then** it says no install was found, points to `npx skills-code-kit`, and exits 2.
3. **Given** a lock written before hooks were recorded, **When** the developer runs `audit`, **Then** gate status still comes from `.claude/settings.json` and the report says the hook record is missing only in the kit health section.

## 4. Functional Requirements

- **FR-001:** The CLI MUST provide `audit`, which prints four sections in this order: project profile, gates, kit health, startup context.
- **FR-002:** `audit` MUST only read. It MUST NOT write a file, call the network, or run project code, including the installed tools ([ADR-0002](../../adr/0002-project-profile-from-manifest-evidence.md)).
- **FR-003:** The profile section MUST list the facts detected now by the same detection as the install, each with its evidence file, and the detection warnings. It MUST compare them with the facts the kit recorded in `.skills-code-kit/profile.json` at the last install or update, treating two facts as the same when category, name, and folder match (a changed evidence file is not drift), and list those "new since install" and "no longer found", with `npx skills-code-kit update` as the fix, adding that the kit keeps an `AGENTS.md` the developer edited (add the lines, or `update --overwrite`). When `profile.json` is missing it MUST say there is no record to compare with and list no drift. It MUST also say, from the block hash the kit stores, whether the Detected Project block in `AGENTS.md` `matches what the kit generated`, was `edited by you`, or is `missing from AGENTS.md`.
- **FR-004:** The gates section MUST report each of harness, guards, and checks with one status: `not installed` (its group is absent from the lock), `installed, not wired into Claude Code` (its hook command is absent from `.claude/settings.json`, or the file is missing), or `on`. A status other than `on` MUST name its fix: `update --guards`, `update --checks`, or `update --harness warn` (for harness, also `node harness/gate.mjs check` from a git hook or CI), and `npx skills-code-kit install` when the lock has no groups.
- **FR-005:** A gate's hook is present when `.claude/settings.json` holds the command the installer adds for it, whether or not the lock recorded it.
- **FR-006:** For a gate that is installed, the report MUST show its configuration read from its file: harness, the `enforce` level; guards, the number of `protectedPaths`, the number of `protectedBranches`, the number of production `markers`, and `worktreeIsolation`; checks, the number of commands, where the shipped placeholder counts as zero. Each empty list MUST name the file and key to edit. Unconfigured is information, not failure.
- **FR-007:** A configuration file that is missing or not valid JSON MUST be reported for that gate, with the file named, and MUST NOT stop the other sections.
- **FR-008:** The kit health section MUST show the same checks, in the same order and with the same fixes, as `doctor`.
- **FR-009:** The startup context section MUST say whether `tools/context-audit.mjs` is installed. When it is, it MUST print `node tools/context-audit.mjs` and say that `audit` does not run it; when it is not, it MUST name the group that installs it. It MUST print no token count.
- **FR-010:** `audit` MUST support `--json`, printing one JSON object and nothing else on stdout, with the same content as the text report under these top-level keys: `kit` (the running version); `profile` (`facts`, `warnings`, `drift` with `added` and `removed`, and `block`); `gates` (an array of objects with `name`, `status`, `file` (its configuration file), `configuration`, `fix` when the status is not `on`, and `todo` when a list is empty and names the file and key to edit); `health` (the checks of `doctor`); and `context` (`installed` and `command`).
- **FR-011:** `audit` MUST exit 0 when the report is printed and no health check failed, 1 when a health check failed, and 2 when it cannot run, with the reason on stderr (ROOT-02): no lock, or an unexpected error.
- **FR-012:** The README MUST name `audit`, its sections, and that it only reads.

## 5. Domain Rules and Invariants

- Every line of the report traces to a file the developer can open.
- `audit` never changes a file and never runs project code.
- An unconfigured gate is information; only a failed health check changes the exit code.
- The text report and the JSON report come from one result.
- Health checks have one definition, shared with `doctor`.

## 6. Edge Cases and Failure Scenarios

- **Empty project:** the profile section says nothing was detected, as the install does.
- **Monorepo:** facts name their folder in the evidence path, as in the profile.
- **Unsafe folder name:** detection warnings are shown, as in the install.
- **`.claude/settings.json` missing or not valid JSON:** every installed gate reads "not wired into Claude Code", and kit health reports the file; the report is still printed.
- **Lock from an older kit (no hooks, no answers):** the report is printed; only the hook check in kit health is skipped, as in `doctor`.
- **`checks/config.json` holds only the shipped placeholder:** it counts as zero commands; the placeholder next to other commands counts as one command.
- **Unexpected error:** reason on stderr, exit 2.

## 7. Key Entities

- **Gate**: an installed protection (harness, guards, checks) with a status and a configuration.
- **Gate status**: `not installed`, `installed, not wired into Claude Code`, or `on`.
- **Drift**: a fact detected now but not in `profile.json` ("new since install"), or in `profile.json` and not detected now ("no longer found").
- **Audit report**: the four sections, as text or JSON.

## 8. Success Criteria

### Measurable Outcomes

- **SC-001:** In an automated test, the report of the fresh-install fixture matches US1 scenario 1 line for line.
- **SC-002:** In an automated test, `audit` leaves every file in the project byte-identical.
- **SC-003:** In an automated test, `audit --json` parses and holds the same facts, gates, and health checks as the text report.
- **SC-004:** In an automated test, each gate status of FR-004 is produced by a fixture, and each configuration read of FR-006 shows the right count.
- **SC-005:** In an automated test, drift appears for an added and for a removed dependency.
- **SC-006:** Every acceptance scenario and edge case above has an automated test that passes, and `audit` exits 0, 1, and 2 as FR-011 says.

## 9. Assumptions and Dependencies

### Assumptions

- The hook command strings the installer adds move to one place, so the installer and `audit` read the same constants. [Assumed]
- "Placeholder" means the shipped single `npm test` command, as the installer defines it for suggested checks.
- The harness `enforce` value is `warn` or `block`; any other value is shown as it is.

### Dependencies

- Detection and the stored profile (`bin/profile.ts`).
- Kit health (`bin/doctor.ts`).
- The lock and the hook record (`bin/lock.ts`).
- The configuration files of the harness, guards, and checks groups.
- [ADR-0002](../../adr/0002-project-profile-from-manifest-evidence.md).

### Open Questions

Open Questions: None. The user agreed on 2026-12-06 to the checklist recommendations: drift against `profile.json` with a block-status line, a fixed JSON shape, no startup context number (`context-audit` writes no result and the user ruled out running it), only a failed health check changes the exit code, and gate status read from `.claude/settings.json` so an older lock still works.

## 10. Traceability and Verification

| Requirement | Verified by |
|---|---|
| FR-001 | US1 scenario 1; SC-001 |
| FR-002 | SC-002; a test that `bin/audit.ts` uses no process or network |
| FR-003 | US1 scenario 4; SC-005; test with an edited and an unedited block |
| FR-004, FR-005 | US1 scenarios 2 and 3; US3 scenario 3; SC-004 |
| FR-006 | US1 scenario 1; SC-004 |
| FR-007 | US3 scenario 1 |
| FR-008 | US1 scenario 5; test that compares with `doctor` |
| FR-009 | US1 scenario 1; test with the tool absent |
| FR-010 | US2 scenario 1; SC-003; test of the top-level keys |
| FR-011 | US1 scenario 5; US3 scenario 2; SC-006 |
| FR-012 | review of the docs diff |

## 11. Change History

| Date | Change | Why | Decided by | Affects |
|---|---|---|---|---|
| 2026-12-06 | Created, from the `audit` capability of the project-intelligence plan | The first slices delivered profile, `doctor`, and `update` | the user | all |
| 2026-12-06 | FR-003 compares by category, name, and folder and reports the block status; FR-010 fixes the JSON keys; FR-004 names each gate's fix; the placeholder edge case is reworded | Checklist questions C-1, C-2, C-4, C-6 | the user (agreed to the recommendations) | FR-003, FR-004, FR-010; checklist REQ-04, REQ-10 |
| 2026-12-06 | FR-010 names the `file` and `todo` keys of a gate | Found at implementation: FR-006 needs the file and key of each empty list in the JSON too | the user (approved implementing the audit) | FR-010; `bin/audit.ts` |
| 2026-12-06 | FR-003 fix names the kept-file case; the recorded facts are those of the block the kit last wrote; odd file shapes are reported, not fatal | Review of commit 63a5bed, findings 1 to 3 | the user (approved fixing review findings 1 to 5) | FR-003, FR-006; `bin/audit.ts`, `bin/checksConfig.ts` |

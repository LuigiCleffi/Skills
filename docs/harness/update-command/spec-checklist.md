# Spec checklist: `update` command

Source: [SpecifyRequirements.md](SpecifyRequirements.md) (Ready for Implementation, 2026-12-06), [plan](../project-intelligence/plan.md), [ADR-0003](../../adr/0003-install-answers-recorded-in-the-lock.md), the installer in `bin/cli.ts`.

| ID | Requirement and acceptance condition | Source | Status |
|---|---|---|---|
| REQ-01 | `update` reinstalls the lock's groups with the lock's answers, from the running kit's templates, without the network and without asking | FR-001, FR-002, US1 sc. 1 | Ready |
| REQ-02 | A flag given to `update` replaces that recorded answer and the new answer is recorded; `--groups` is rejected with exit 2 | FR-003 | Ready |
| REQ-03 | Files follow the install's rules: new written, untouched updated, edited kept and named with the `--overwrite` hint, `--overwrite` replaces | FR-004, US1 sc. 2, 3, SC-004 | Ready |
| REQ-04 | The profile block and `profile.json` refresh as in the install; an edited block is kept | FR-005 | Ready |
| REQ-05 | A hook is added only when its recorded answer is yes; nothing is removed | FR-006, US1 sc. 4, SC-001 | Ready (C-4 answered below) |
| REQ-06 | `--dry-run` lists installed, updated, kept, and up-to-date files; writes no file, lock, settings, or MCP configuration; says hooks and MCP are not previewed; exits 0; the real run then writes the listed files | FR-007, US2, SC-002, SC-003 | Ready |
| REQ-07 | Which answers the lock records. The spec says "every answer", but four installer questions are not install choices: `--overwrite`, `--yes`, `--suggest-checks`, and the update's own `--dry-run`. `--commands` has no question at all | FR-008, ADR-0003 | Ready (C-1, C-2 answered: FR-008 lists the answers) |
| REQ-08 | An answer with no recorded value takes its default and is named, but only for a question the installed groups would ask | FR-009, US3 sc. 1 | Ready (C-3 answered: FR-009) |
| REQ-09 | Unknown `answers` keys are ignored; a wrong-typed value is treated as unrecorded with a warning | FR-010 | Ready |
| REQ-10 | The summary shows the installed and running versions and the four file counts, and says "up to date" when nothing changes | FR-011, US1 sc. 5 | Ready |
| REQ-11 | Exit 0 when finished (kept files included); exit 2, with the reason on stderr, for no lock, no groups, a newer lock, `--groups`, or an unexpected error | FR-012, US3 sc. 2, 3, SC-005 | Ready (C-6 noted) |
| REQ-12 | A group the running kit no longer ships is skipped with a warning | FR-013 | Ready |
| REQ-13 | The README names `update`, `--dry-run`, and what `update` does not do | FR-014 | Ready |
| REQ-14 | Reapplying the recorded harness level. The installer rewrites `enforce` in `harness/config.json` on every run, so `update` would reset a level the developer changed by hand after install | FR-001, FR-006 | Ready (C-5 answered: FR-006) |

## Questions (all answered by the user on 2026-12-06: agreed to every recommendation)

- **C-1 (REQ-07).** FR-008 and ADR-0003 say "every answer". Recommended: record exactly these, keyed by option name: `playwright`, `agents`, `harness`, `guards`, `checks`, `worktreeHook`, `harnessHelpers`, `updateNotice`, `mcp`. Do not record `overwrite`, `yes`, `suggestChecks`, or `dryRun`: they are per-run, not choices about the install. Name the list in FR-008.
- **C-2 (REQ-07).** `--commands` has no question: when the flag is absent the installer detects Claude Code and OpenCode configuration at run time. Recommended: record `commands` only when the flag was given; otherwise `update` detects again, so a tool added later gets its commands, as a rerun of `install` does today.
- **C-3 (REQ-08).** A hook question is asked only when its group is installed. Recommended: an unasked question is not "unrecorded"; `update` names only answers whose question the installed groups would ask, so a project without the guards group is not told about `guards`. Add this to FR-009.
- **C-4 (REQ-05, answered).** A hook already in `.claude/settings.json` stays when its recorded answer is no; `update` never removes a hook (FR-006). No change to the spec.
- **C-5 (REQ-14).** Recommended: `update` leaves an existing `enforce` value in `harness/config.json` alone and records the level it finds, instead of rewriting it from the recorded answer. The recorded level then applies only to a file `update` writes for the first time. Add this to FR-006.

## Noted, no decision needed

- **C-6.** FR-012 cites ROOT-02, which governs installed scripts under `templates/`; `update` lives in `bin/`. The exit codes still follow it, as for `doctor`.
- **C-7.** "A lock from a newer kit" needs the version comparison already in `bin/doctor.ts`; `update` should reuse it, not copy it. A pre-release tag counts as its release (`1.16.0-beta` equals `1.16.0`), as `doctor` does today.
- **C-8.** `--dry-run` runs detection and file generation, which only read, so it can classify every file without writing. The installer's early writes (profile, checks suggestions, hooks, MCP) all happen after the file step and are skipped.

## Gate

**Ready for implementation:** all items (REQ-01 to REQ-14), with FR-006, FR-008, and FR-009 made exact from the answers.
**Blocked:** none.
**Assumptions:** the spec's three, unconfirmed: hook answers are one key each, `update` shares the install's code path, and `update` does not apply suggested checks.
**Out of scope:** `audit`, `uninstall`, fetching a newer kit, adding or removing groups, previewing hooks and MCP.

Next stage: `ddd`, `bdd` and `uiux` do not apply (no new domain rules, business scenarios, or screens); then `dev`, with `tdd` as the inner loop.

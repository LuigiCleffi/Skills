# Spec checklist: `audit` command

Source: [SpecifyRequirements.md](SpecifyRequirements.md) (Ready for Implementation, 2026-12-06), [plan](../project-intelligence/plan.md), [ADR-0002](../../adr/0002-project-profile-from-manifest-evidence.md), the installer and `doctor` in `bin/`.

| ID | Requirement and acceptance condition | Source | Status |
|---|---|---|---|
| REQ-01 | `audit` prints four sections in order: profile, gates, kit health, startup context | FR-001, US1 sc. 1, SC-001 | Ready |
| REQ-02 | `audit` writes nothing, uses no network, runs no project code or installed tool | FR-002, SC-002 | Ready |
| REQ-03 | Profile section lists facts detected now with evidence and the detection warnings | FR-003, US1 sc. 1 | Ready |
| REQ-04 | Drift: what the profile is compared against, and what makes two facts the same. The spec compares with `profile.json`, but the Goals say "what `AGENTS.md` was told", and `profile.json` is rewritten on every install even when an edited block is kept | FR-003, Goals, US1 sc. 4 | Ready (C-1 answered: FR-003) |
| REQ-05 | Gate status: `not installed`, `installed, not wired into Claude Code`, or `on`, read from `.claude/settings.json`; each non-`on` status names a fix | FR-004, FR-005, US1 sc. 2, 3, US3 sc. 3 | Ready (C-2, C-5 applied) |
| REQ-06 | Gate configuration: harness `enforce`; guards counts and `worktreeIsolation`; checks command count with the placeholder as zero; each empty list names its file and key | FR-006, US1 sc. 1 | Ready (C-6 applied) |
| REQ-07 | A missing or invalid configuration file is reported for its gate and does not stop the report | FR-007, US3 sc. 1 | Ready |
| REQ-08 | Kit health is the `doctor` result, same checks, order, and fixes | FR-008, US1 sc. 5 | Ready |
| REQ-09 | Startup context names `node tools/context-audit.mjs` when installed, names its group when not, and prints no number | FR-009 | Ready |
| REQ-10 | `--json` prints one object holding what the text holds, and nothing else on stdout. The spec does not say which keys the object has, so a test cannot check it | FR-010, US2, SC-003 | Ready (C-4 answered: FR-010) |
| REQ-11 | Exit 0 when printed and no health check failed, 1 when one failed, 2 when it cannot run (no lock, unexpected error) | FR-011, US3 sc. 2, SC-006 | Ready (C-7 noted) |
| REQ-12 | README names `audit`, its sections, and that it only reads | FR-012 | Ready |

## Questions (answered by the user on 2026-12-06: agreed to both recommendations)

- **C-1 (REQ-04).** Two things make the drift line unreliable as written. First, when the developer edited the Detected Project block and the kit kept it, `profile.json` is still rewritten with the fresh facts, so comparing with it hides that `AGENTS.md` is stale. Second, "the same fact" is not defined. Recommended: compare with `profile.json` ("recorded at the last install or update"), match a fact by category, name, and folder (a changed evidence file is not drift), and add one line about the block itself, from the `blockSha256` the kit already stores: `matches what the kit generated`, `edited by you` (kept on update), or `missing from AGENTS.md`. Word the goal as "what the kit recorded", not "what `AGENTS.md` was told".
- **C-4 (REQ-10).** Recommended: fix the top-level keys in FR-010 so the shape is tested: `kit` (version), `profile` (`facts`, `warnings`, `drift` with `added` and `removed`, `block`), `gates` (an array of `name`, `status`, `configuration`, and `fix` when not `on`), `health` (the `doctor` checks), and `context` (`installed`, `command`).

## Applied, no decision needed

- **C-2.** `harness` can be installed with the hook declined on purpose (`--harness none`, run from CI). The status stays `installed, not wired into Claude Code`, since that is what it is, and its fix names both ways: `update --harness warn`, or `node harness/gate.mjs check` from a git hook or CI.
- **C-5.** The hook is looked up under `PreToolUse` in `.claude/settings.json`, by the exact command string the installer adds, as `doctor` does. The command strings move to one place (already a spec assumption).
- **C-6.** The edge case "lists commands but also the placeholder only" is garbled. It means: the placeholder alone counts as zero; the placeholder next to other commands counts as one command.
- **Gate fixes.** `update --guards`, `update --checks`, `update --harness warn`; for a lock without groups, `npx skills-code-kit install`, as `doctor` does.

## Noted, no decision needed

- **C-7.** FR-011 cites ROOT-02, which governs installed scripts under `templates/`; `audit` lives in `bin/`. The exit codes still follow it, as for `doctor` and `update`.
- **C-8.** `audit` needs a `doctor` function that returns the checks without printing them. `kitHealth` already does; the text printing in `runKitHealth` is shared or moved.

## Gate

**Ready for implementation:** all items (REQ-01 to REQ-12), with FR-003, FR-004, and FR-010 made exact from the answers.
**Blocked:** none.
**Assumptions:** the spec's three, unconfirmed, and the four open questions of section 9, of which questions 1 to 4 are answered by C-1 and the applied items above.
**Out of scope:** running `context-audit`, security scanning, `--strict`, other installed tools, changing any file.

Next stage: `ddd`, `bdd` and `uiux` do not apply (no new domain rules, business scenarios, or screens); then `dev`, with `tdd` as the inner loop.

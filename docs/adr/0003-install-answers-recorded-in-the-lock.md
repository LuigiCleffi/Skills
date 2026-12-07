# ADR-0003: The install lock records the answers given at install

**Status:** Accepted
**Date:** 2026-12-06
**Deciders:** the user (2026-12-06: agreed to the recommendations for `update`)
**Areas:** Technology, Cross-cutting conventions
**Related:** [Plan](../harness/project-intelligence/plan.md), [Update specification](../harness/update-command/SpecifyRequirements.md), [ADR-0002](0002-project-profile-from-manifest-evidence.md)

## Context
`.skills-code-kit/lock.json` records the installed files, the groups, and (since the project-profile change) the hooks the installer added. An `update` command has to repeat the install the developer made. The install asks more than that: which agents, which commands, whether to register an MCP server, the harness level, Playwright, and one question per hook. None of those answers is stored, so an update that reused only the groups would apply every default and could undo a choice, for example by adding a hook the developer declined.

## Options considered
### Option A — Ask every question again on each update
Always right, but it cannot run in CI or for an agent, and it makes "update" as slow as the first install.
### Option B — Reuse the groups and take the defaults
Simple, and what the update notice suggests today. It silently reverses declined hooks and changed agent choices.
### Option C — Record the resolved answers in the lock
The lock already exists, is committed with the project, is read by `verify` and `doctor`, and is written after every install. One more field keeps one source of truth.
### Option D — Record them in a second file
Separates concerns but adds a file that can disagree with the lock.

## Decision
Option C. The installer records in the lock's `answers` object every answer it resolved for the run, whether it came from a flag, a prompt, or a default. `update` reads `answers` and the groups from the lock and asks nothing. An answer with no recorded value takes its default, and `update` names it. A lock without `answers` (written by an older kit) behaves as if every answer were unrecorded.

## Consequences
- **Positive:** `update` is repeatable, scriptable, and keeps the developer's choices; the lock stays the single record of what the install did.
- **Negative:** the lock format grows, and an older kit reading a newer lock ignores `answers` (it never fails on an unknown key).
- **Follow-up:** a future `uninstall` can use the same record.

## Compliance
- Every answer that is a choice about the install (not a per-run switch such as `--overwrite`, `--yes`, `--suggest-checks`, or `--dry-run`) MUST be recorded in `answers`, keyed by the name of its command-line option. The update specification lists them.
- An answer is a boolean, one of a fixed set of words, or a list of known names. It MUST NOT hold a path, a command, a secret, or free text typed by the developer, because the lock is committed.
- Code that reads the lock MUST ignore keys it does not know and MUST treat a value of the wrong type as unrecorded.
- Where it applies: `bin/lock.ts`, `bin/cli.ts`.
- Enforced by a test that installs with non-default answers, runs `update`, and checks that the answers survive, and by review.

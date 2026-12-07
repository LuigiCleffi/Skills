# Plan: Project intelligence and kit health commands

Status: Approved by the user on 2026-12-06.

## Problem

The kit installs the same instructions into every project. It detects only the programming languages (`bin/languages.ts`), so the agent is not told which framework, database access layer, test runner, linter, or continuous integration service the project already uses. The agent then guesses, or the user writes that into `AGENTS.md` by hand. After install, the user also has no single command that says whether the kit is healthy: `verify` reports changed files, the installed `tools/doctor.mjs` checks the machine rather than the kit, and updating means knowing to rerun the installer with the same groups.

## Goal

After one command, the project's `AGENTS.md` states what the project is built with, backed by evidence from its own files, and the user can ask the kit whether it is installed correctly, bring it up to date, and see a readable report of where the project stands.

## Users

- A developer installing the kit into an existing project who does not want to describe the stack by hand.
- A developer or team lead who wants to know whether the kit still works after a tool, config, or kit version changed.

## Capabilities (MVP)

1. **Project profile.** The installer detects, from manifests and config files only, these facts: languages (already done), frameworks, database and database access layer, test runner, linter and formatter, type checker, package manager, and continuous integration service. Each fact records the file that proved it. A fact with no evidence is left out, not guessed.
2. **Where the profile goes.** A generated "Detected Project" section in `AGENTS.md`, next to "Project Languages", and a machine-readable copy the tools can read. Facts the user edited are kept on rerun, as for every other installed file.
3. **Quality checks suggested, not imposed.** When `checks/config.json` has no commands, the installer lists the detected test, lint, and type-check commands as suggestions and asks before writing them. It never changes the project's own conventions.
4. **`doctor` command.** `npx skills-code-kit doctor` reports kit health: lock present, installed files unchanged or edited or missing, hooks present and valid in `.claude/settings.json`, configuration files that parse, installed kit older than the published one, and detected commands that no longer exist. Each problem names its fix. It only reads. Exit 0 when healthy, 1 when it found problems, 2 when it could not run.
5. **`update` command.** `npx skills-code-kit update` reruns the install with the groups and answers recorded in the lock, keeps files the user edited, and prints what changed.
6. **`audit` command.** `npx skills-code-kit audit` prints a readable report: the detected profile, which gates are configured and which are not, doctor findings, and the startup context size from the context audit when installed. `--json` prints the same for an agent.

## Out of scope

- Detecting architecture patterns or inferring coding conventions from the code itself.
- Security scanning (dependency vulnerabilities, injection detection, licenses). That is a separate plan.
- Benchmarking generated code with and without the kit. That is a separate plan.
- Learned rules proposed from repeated review findings. That is a separate plan.
- Packs and a marketplace.
- `uninstall` and `explain`.
- Renaming the default command to `init`. The default command stays `install`.

## Decisions

- The new kit command is named `doctor`; its report says "kit health" so it is not confused with the installed `tools/doctor.mjs`, which checks the machine (user, 2026-12-06).
- The machine-readable profile lives in `.skills-code-kit/profile.json`, beside the lock (user, 2026-12-06).
- The installer writes detected test, lint, and type-check commands into `checks/config.json` only after the user confirms (user, 2026-12-06).
- First release detects the JavaScript and TypeScript, Python, and Java ecosystems (user, 2026-12-06).
- `update` repeats the install with the answers recorded in the lock ([ADR-0003](../../adr/0003-install-answers-recorded-in-the-lock.md)), offers `--dry-run`, applies the running kit's version without the network, and refreshes the profile (user, 2026-12-06). Specified in [update-command](../update-command/SpecifyRequirements.md).
- `audit` does not run the installed `tools/context-audit.mjs`; it names the command and summarizes a recorded result only if one exists, so the kit runs no project code (user, 2026-12-06). Its specification follows `update`.

## Open Questions

Open Questions: None. The user agreed to all four recommendations on 2026-12-06.

## Accepted assumptions

None yet.

## Risks

- **A wrong detection becomes a wrong instruction.** Handled by recording the evidence file for each fact, leaving out facts without evidence, and keeping user edits on rerun.
- **`update` overwrites edits.** Handled by reusing the lock's existing behavior: edited files are kept unless `--overwrite` is given.
- **Detection grows into a framework catalog nobody can maintain.** Handled by detecting by manifest dependency name from a small table in one file, and by the ADR that bounds it.

## Success criteria

- In a project with `next`, `prisma`, `vitest`, `eslint`, and a GitHub Actions workflow, the generated "Detected Project" section names all five, each with its evidence file.
- In an empty folder, the section says nothing was detected and invents no facts.
- Rerunning the installer after the user edited that section keeps the edit.
- `doctor` exits 1 with a named fix when a hook was deleted from `.claude/settings.json`, and exits 0 on a fresh install.
- `update` on a project with one edited file updates the untouched files and keeps the edited one.
- `audit --json` parses and holds the same facts as the text report.

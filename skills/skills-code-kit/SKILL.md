---
name: skills-code-kit
description: Installs Skills Code Kit into the current project with `npx skills-code-kit`, adding workflow instructions (plan, spec, dev, TDD, review, code review, QA), a stage-gated harness, safety guards, and knowledge libraries (Clean Code, TDD, BDD, DDD, JavaScript, LLM, databases, data systems, DevOps, marketing, UI/UX). Use when the user asks to set up the kit in a project that does not have it yet, wants a test-first or spec-first workflow with gates, or asks for one of its instruction groups by name. Checks first whether the kit is already installed or vendored, and never reinstalls it then.
---

# Skills Code Kit

This skill does not hold the kit itself. It tells you how to install it with
the kit's own installer. The installer adds what `npx skills add` cannot: the
group dependencies, the harness gate script, Claude Code hooks, safety guards,
and a lock file that `update` uses later.

## First, check whether the kit is already here

Do not run the installer in a project that already has the kit. Look for any
of these:

- `AGENTS.md` (or `CLAUDE.md`) mentions `skills-code-kit`, lists workflows
  such as `actions/harness.md`, or says not to run the installer;
- `.skills-code-kit/lock.json` exists;
- a copy of the kit's templates exists anywhere in the project, for example
  a folder holding `actions/harness.md` and `harness/gate.mjs` (some
  projects vendor it, such as `.agents/skills-code-kit/`).

If you find one, the kit is installed: use the files already there and follow
the project's `AGENTS.md`, which wins over this skill. Update only the way that
`AGENTS.md` describes. When it names no update procedure and the project has
`.skills-code-kit/lock.json`, `npx skills-code-kit@latest` updates it, after the
user agrees. Never run the installer to add an option such as `--no-guards` or
`--harness none`: changing the gate or the guards is the project owner's call.

## Before installing

1. Run the command from the root of the project the user wants to change.
2. Show the user what will be installed and get their OK. The installer writes
   files into the project and, depending on the answers, adds hooks to
   `.claude/settings.json`.
3. Pick the groups with the user. Run `npx skills-code-kit list` to see every
   group, what it does, and the groups it also installs.

## Install

With a terminal, run the installer and answer its questions:

```bash
npx skills-code-kit
```

Without a terminal (an agent or CI), name the groups and take the defaults:

```bash
npx skills-code-kit install --groups dev,review,tdd --yes
```

- `--all` installs every group. `--groups a,b` installs those groups and the
  groups they require.
- `--harness warn|block|none` sets how the harness gate reacts when code is
  edited before the planning stages are done. `--no-guards` and `--no-checks`
  leave out those hooks.
- Files the user edited since the last install are kept unless `--overwrite`
  is given.
- Without a terminal and without `--yes`, the installer stops with exit code 2
  instead of waiting for an answer.

`npx skills-code-kit --help` lists every command and option.

## After installing

Read the installed `AGENTS.md`. It names the instruction files and the order
of the workflow stages, and it is the entry point for every later task.

## Skills you can install alone

This repository also publishes some library chapters as stand-alone skills, for
example `tdd-green-bar-patterns` and `clean-code-functions`. They work without
the kit. Where a chapter refers to a part of the kit that is not published on
its own, it names that part and says it comes with `npx skills-code-kit`.

Source: <https://github.com/LuigiCleffi/Skills>

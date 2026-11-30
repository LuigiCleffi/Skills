---
name: skills-code-kit
description: Installs Skills Code Kit into the current project with `npx skills-code-kit`, adding workflow instructions (plan, spec, dev, TDD, review, code review, QA), a stage-gated harness, safety guards, and knowledge libraries (Clean Code, TDD, BDD, DDD, JavaScript, LLM, databases, data systems, DevOps, marketing, UI/UX). Use when the user asks to set up the kit, wants a test-first or spec-first workflow with gates, or asks for one of its instruction groups by name.
---

# Skills Code Kit

This skill does not hold the kit itself. It tells you how to install it with
the kit's own installer. The installer adds what `npx skills add` cannot: the
group dependencies, the harness gate script, Claude Code hooks, safety guards,
and a lock file that `update` uses later.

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

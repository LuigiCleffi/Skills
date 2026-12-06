# Spec checklist: Project profile and kit health

Source: [SpecifyRequirements.md](SpecifyRequirements.md) (Ready for Implementation, 2026-12-06), [plan](plan.md), [ADR-0002](../../adr/0002-project-profile-from-manifest-evidence.md).

| ID | Requirement and acceptance condition | Source | Status |
|---|---|---|---|
| REQ-01 | Detection reads manifest and config files only; runs no project code, no package manager, no network; rules live in one table in one source file | FR-001, FR-003, FR-004, ADR-0002 | Ready |
| REQ-02 | Each fact carries its evidence path; a fact without evidence is omitted; empty folder lists no fact and says nothing was detected | FR-002, US1 sc. 2, SC-002 | Ready |
| REQ-03 | Next.js fixture (`next`, `prisma`, `vitest`, `eslint`, `typescript`, a GitHub Actions workflow) yields all six facts with evidence; Python fixture (`django`, `pytest`, `ruff` in `pyproject.toml`) yields three | US1 sc. 1, 4, SC-001 | Ready |
| REQ-04 | Which dependency names and files make a fact. The spec leaves the table to implementation; the acceptance fixtures name only 9 tools, and Java has none | FR-001, Assumptions | Ready (C-1 answered: FR-001 lists the minimum tools) |
| REQ-05 | "Detected Project" section in `AGENTS.md` and `.skills-code-kit/profile.json` list the same facts, from one detection result | FR-005, FR-006 | Ready |
| REQ-06 | A section the developer edited is kept on rerun, and the installer says so; `--overwrite` replaces it | FR-007, US1 sc. 3 | Ready (C-2 answered: marked block, FR-005, FR-007) |
| REQ-07 | Monorepo: facts per folder holding a manifest, evidence names the folder; two test runners are both reported; malformed manifest yields a warning and no facts from that file | Edge cases | Ready |
| REQ-08 | Suggested checks are offered only when `checks/config.json` lists no commands, and written only after confirmation; `--yes` prints them and writes nothing; existing commands are never touched; placeholder scripts are not offered | FR-008, FR-009, US2 | Ready |
| REQ-09 | Which command each detected tool maps to. Only JavaScript scripts are specified (`npm test`, `npm run lint`); Python and Java tools have no stated command | FR-008, US2 sc. 1 | Ready (C-3 answered: FR-008 maps commands) |
| REQ-10 | The confirmation has a command-line flag, as every installer question does, and it applies only when the checks group is installed | README "Without questions", FR-008 | Ready (C-4 answered: FR-016) |
| REQ-11 | `doctor` checks lock, installed files present, installed hooks present, configuration files parse; each failure names its fix; it only reads | FR-010 to FR-012 | Ready (C-5 answered: FR-017) |
| REQ-12 | `doctor` compares the installed kit version with the running one (no network, since FR-012 forbids it); an older lock is reported with the update command, not as a failure | FR-010, edge cases | Ready (C-6 noted) |
| REQ-13 | `doctor` exits 0 healthy, 1 on a failed check, 2 when it cannot run (including no install found); `--json` prints one object and nothing else | FR-013, FR-014, US3 sc. 4, SC-005 | Ready (C-7 noted) |
| REQ-14 | README names the profile, the confirmed checks, and `doctor` | FR-015 | Ready |

| REQ-15 | Detection counts a tool only when a manifest declares it, and skips folders and files whose names have unsafe characters, with a warning | FR-018 (added 2026-12-06) | Ready |

## Questions (all answered by the user on 2026-12-06: agreed to every recommendation)

- **C-1 (REQ-04).** FR-001 cannot be checked without knowing what must be detected. Recommended: list in the spec the minimum tools that must be recognized, one line per ecosystem (JavaScript and TypeScript: Next.js, React, Express, NestJS, Prisma, Drizzle, Jest, Vitest, ESLint, Prettier, Biome, TypeScript, npm, pnpm, yarn; Python: Django, FastAPI, Flask, SQLAlchemy, pytest, Ruff, Black, mypy, pip, Poetry, uv; Java: Spring Boot, Hibernate, JUnit, Maven, Gradle, Checkstyle; CI: GitHub Actions, GitLab CI, CircleCI), so FR-001 has a testable floor.
- **C-2 (REQ-06).** `AGENTS.md` is regenerated whole, and the install lock tracks it as one file, so "keep an edited section" has two readings: keep the whole file when it was edited (today's behavior, so a generated profile never refreshes), or keep only the edited section while refreshing the rest. Recommended: put the profile in its own marked block inside `AGENTS.md`, refresh the rest as today, and keep a block whose content differs from what was last generated.
- **C-3 (REQ-09).** Recommended: JavaScript and TypeScript from `package.json` scripts named `test`, `lint`, `typecheck`; Python as `pytest`, `ruff check`, `mypy` when each is detected; Java as `mvn test` or `./gradlew test`. Each is offered, not assumed to be right.
- **C-4 (REQ-10).** Recommended: add `--suggest-checks` / `--no-suggest-checks`; under `--yes` the default stays "print, do not write", as the spec says.
- **C-5 (REQ-11).** The lock records files and groups, not which hooks the installer added, and a developer can decline hooks. `doctor` cannot tell a deleted hook from one never installed. Recommended: the install records the hooks it added in the lock, and `doctor` checks only those; a lock written before this change skips the hook check and says so.

## Noted, no decision needed

- **C-6.** The plan said "older than the published one"; the spec compares with the running version because it forbids the network. This narrows the plan; the update notice hook already covers the published version.
- **C-7.** FR-013 cites ROOT-02, which governs installed scripts under `templates/`; `doctor` lives in `bin/`. The exit codes still follow it; the citation is loose.

## Gate

**Ready for implementation:** all items (REQ-01 to REQ-14), with the spec's FR-016 and FR-017 added from the answers.
**Blocked:** none.
**Assumptions:** the spec's three, unconfirmed: `profile.json` is overwritten on rerun, a non-interactive install declines suggested checks, and extra table entries beyond FR-001 are reviewed at implementation.
**Out of scope:** `update`, `audit`, architecture detection, security scanning, benchmarking, learned rules, packs, `uninstall`, `explain`, renaming `install` to `init`.

Next stage: `ddd`, `bdd` and `uiux` do not apply (no new domain rules, business scenarios, or screens); then `dev`, with `tdd` as the inner loop.

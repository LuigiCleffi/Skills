# Harness Configuration

Part of `actions/harness.md`. Read it when opening the first run in a project, or when changing what is guarded, a trigger, a mode, or a record check.

`harness/config.json` sets what is guarded, what each mode and trigger requires, and how each record is checked:

```json
{
  "enforce": "warn",
  "state": "docs/harness/active.json",
  "guarded": ["src/**", "lib/**", "app/**", "packages/**", "server/**", "client/**", "test/**", "tests/**"],
  "unguarded": ["**/*.md", "docs/**"],
  "triggers": {
    "schema": { "description": "changes a database schema, a migration, or persisted data", "paths": ["**/migrations/**", "**/*.prisma"] },
    "concurrency": { "description": "two requests, jobs, or users can race on the same data", "paths": [] }
  },
  "modes": {
    "feature": { "stages": ["plan", "research", "spec", "spec-checklist", "strategy", "architecture", "bdd", "uiux", "knowledge-gate", "adr-gate"], "triggered": ["ddd", "tasks"] },
    "fix": { "stages": ["reproduce", "knowledge-gate", "adr-gate"], "triggered": ["spec", "ddd", "tasks"] },
    "chore": { "stages": ["adr-gate"], "triggered": [] }
  },
  "records": {
    "spec": { "headings": ["Problem Statement", "Functional Requirements", "Edge Cases", "Success Criteria"], "forbid": ["[NEEDS CLARIFICATION"], "maxWords": 3000 },
    "ddd": { "headings": ["Bounded Context", "Ubiquitous Language", "Invariants"], "require": ["Open Questions: None."], "maxWords": 2500 },
    "tasks": { "blocks": { "pattern": "^#{2,4} TASK-\\d+", "fields": ["Files", "Change", "Verify"], "commands": ["Verify"] } },
    "qa": { "headings": ["Scenarios"], "require": ["**Verdict:** PASS"], "forbid": ["| FAIL |"] }
  }
}
```

(Abridged: the installed file lists every trigger and record check.) A record check can list `headings` the record must have, text it must `require` or must not contain (`forbid`), `blocks` (every block starting with a matching line must fill the named fields, and `commands` fields must hold a command in backticks), `limits` (at most `max` lines matching a pattern, such as three user stories per spec), and a `maxWords` budget. The budget is there because an agent reads every record of the run before writing code, and a 6,000-word spec crowds out the code it is about; when a record is over, split the work or cut repetition, and raise the budget only if the user agrees.

Adjust `guarded`, the trigger `paths`, and the record checks to the project when the run is first opened, and tell the user what changed. The gate can be switched off with `"enforce": "off"` or, for one shell, `HARNESS_GATE=off` (`warn` and `block` work there too). Only the user turns it off.

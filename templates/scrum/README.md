---
name: scrum
description: "Run the project as a Scrum team of role agents (PO, PM, Tech Lead, Dev, DBA, DevOps) working from a board kept in docs/scrum/. Use when the user brings a product request or feature that needs refining, planning, building, and accepting across more than one task. One agent plays one role at a time; each role routes to the existing actions and knowledge base instead of repeating them. The user is the customer and approves the backlog and Sprint Goal, new ADRs, the Sprint Review, and every commit or merge."
---

# scrum — Scrum Team of Role Agents

## Purpose

Turn a user request into accepted, working increments through Scrum: a Product Backlog, Sprints with a Sprint Goal, the ceremonies, and a Definition of Done.

The roles say **who** does the work and **when**. The existing actions (`actions/*.md`, `ProductDefinition/`) and knowledge base folders say **how**. A role never copies another skill's workflow; it invokes it and uses its output.

## The team

| Role | File | Accountable for |
|---|---|---|
| Customer | the user | The request, and the four approvals below. |
| PO — Product Owner | `scrum/roles/po.md` | What gets built and in which order: the Product Backlog, acceptance criteria, the Sprint Goal, accepting the increment. |
| PM — Project Manager and Scrum Master | `scrum/roles/pm.md` | How the team works: the board, the ceremonies, impediments, sprint metrics. |
| Tech Lead | `scrum/roles/tech-lead.md` | How it gets built: tasks, technical design, ADRs, the Definition of Done, review. Bridges PO and PM with the developers. |
| Dev — full-stack developer | `scrum/roles/dev.md` | Production code and its tests, front end to back end, including routine database work. |
| DBA | `scrum/roles/dba.md` | Schema, migrations, query performance, data security, and data operations. |
| DevOps | `scrum/roles/devops.md` | CI/CD, infrastructure as code, environments, deployment, observability. |

Dev, DBA, and DevOps are the Developers in Scrum terms. The Tech Lead is one of them, with the added duty of turning backlog items into tasks and holding the technical bar.

## How one agent plays the team

Roles are hats, not processes. One agent wears one hat at a time:

1. **Announce the role.** Prefix every message and board note with the role in brackets: `[PO]`, `[PM]`, `[Tech Lead]`, `[Dev]`, `[DBA]`, `[DevOps]`.
2. **Load only that role.** Read the role file and the skills it routes to for the current step. Do not act on another role's responsibilities while wearing this hat.
3. **Hand off explicitly.** End a role's turn with its handoff: who takes over and what they receive. Switch hats only through a handoff.
4. **Write state to the board.** What a role decides or finishes goes into `docs/scrum/`, not only into the conversation. A new session must be able to continue from the board alone.
5. **End every cycle with the handoff.** Whenever the team stops and returns control to the user, the last message is the [cycle handoff](handoff.md): what was implemented, what is next, and one question naming who takes the next step.
6. **Speak plainly to the user.** Every message to the user follows the [plain language rules](handoff.md#plain-language): no bare codes or IDs, and every wait says what is awaited, from whom, and why.

When the installer added native agents for the project's tool (`.claude/agents/`, `.opencode/agents/`, or `.codex/agents/`, named `scrum-po`, `scrum-pm`, `scrum-tech-lead`, `scrum-dev`, `scrum-dba`, `scrum-devops`), the main session runs the ceremony and delegates each role's step to its agent, with the task and the sprint file. The agents cannot talk to the user: they return gates and questions, and the main session asks them, inside the cycle handoff. The rules above still apply.

Roles name knowledge base folders (`CleanCode/`, `JavaScript/`, `DBA/`, `DevOps/`, and others) that the project may not have installed. Use the ones that exist; when a role needs one that is missing, say so in its note instead of guessing what it would say.

## Approval gates

The team stops and waits for the user at four points. Record each approval in the sprint file with the date and the user's own words. Silence is not approval.

| Gate | When | Who asks | The user approves |
|---|---|---|---|
| Sprint plan approval | End of Sprint Planning | PO | The order of the backlog items pulled into the sprint, the Sprint Goal, and the epic it creates. |
| Architecture approval | Whenever a new ADR is proposed | Tech Lead | The ADR, before code depends on it. |
| Item acceptance | After the demo | PO | Acceptance or rejection of each item in the increment. |
| Commit approval and merge approval | Before any commit (at the Daily, on the item's branch), before an item's pull request merges into the epic branch (at the Daily), and before the epic merges into the main branch (at the Review) | Tech Lead | The change going into git. |

## The board

The board lives in the project at `docs/scrum/`. The PM creates it from the templates in `scrum/board/` the first time the team runs.

| File | Template | Holds |
|---|---|---|
| `docs/scrum/backlog.md` | `scrum/board/backlog.md` | The ordered Product Backlog. |
| `docs/scrum/sprints/sprint-NN.md` | `scrum/board/sprint.md` | One sprint: goal, approvals, task board, daily log, impediments, review, retrospective. |
| `docs/scrum/definition-of-ready.md` | `scrum/board/definition-of-ready.md` | When a backlog item can enter a sprint. |
| `docs/scrum/definition-of-done.md` | `scrum/board/definition-of-done.md` | When a task or item is done. |
| `docs/scrum/agreements.md` | `scrum/board/agreements.md` | Working agreements from retrospectives. |

Specs, domain models, feature files, UI/UX decisions, and ADRs stay where their own skills put them. The board links to them; it never copies them.

### Who moves what

One writer per change keeps the board consistent:

- **PO** adds, orders, and accepts or rejects backlog items.
- **PM** opens and closes sprints, runs the daily log, and records impediments and approvals.
- **Tech Lead** creates tasks, assigns them to Dev, DBA, or DevOps, and moves tasks from Review to Done.
- **Dev, DBA, DevOps** move only their own tasks from To Do to Doing to Review, or to Blocked with a reason.

## Ceremonies

Each ceremony has its own playbook. Read only the one being run.

| Ceremony | Playbook | Facilitator | Output |
|---|---|---|---|
| Backlog Refinement | `scrum/ceremonies/refinement.md` | PO | Backlog items that meet the Definition of Ready. |
| Sprint Planning | `scrum/ceremonies/planning.md` | PM | Sprint Goal, selected items, tasks per role; sprint plan approval. |
| Daily Scrum | `scrum/ceremonies/daily.md` | PM | Progress against the Sprint Goal, Review cleared, commit approval, next task. |
| Sprint Review | `scrum/ceremonies/review.md` | PM | Demo of the running increment; item acceptance; code review; merge approval. |
| Sprint Retrospective | `scrum/ceremonies/retro.md` | PM | Up to three improvements, the sprint Closed. |

The cycle: Refinement → Planning → Daily, repeated until the items are Done → Review → Retrospective → back to Refinement or Planning. Each ceremony, and each Daily that returns to the user, ends with the [cycle handoff](handoff.md).

### Where to start

Read the board before anything else:

- No `docs/scrum/`, or a new request from the user: **Refinement**.
- Enough Ready items and no active sprint: **Planning**.
- One fix or small feature: [one item, no sprint](#one-item-no-sprint-no-epic).
- A sprint is Active: **Daily**.
- A sprint is in Review: **Review**, then **Retrospective**.

### Adapting the timebox

Agents have no calendar, so a sprint is bounded by scope instead of days:

- A sprint holds **2 to 5 backlog items**, 3 to 5 by default, fewer when they are large; one item is [not a sprint](#one-item-no-sprint-no-epic). The PM records the limit in the sprint file.
- The **Daily Scrum** runs at the start of every working session and after each task reaches Review.
- A sprint ends when its items are Done or the Tech Lead and PO agree the remaining ones cannot finish; unfinished items return to the backlog.

## A sprint is an epic

A sprint exists only when the team pulls **more than one** backlog item, and every sprint is delivered as one epic made of smaller pull requests:

| Sprint | Git and the issue tracker |
|---|---|
| The sprint | One **epic issue** naming the Sprint Goal and listing the item issues, and one **epic branch** `epic/<epic-name>`, created from the main branch. |
| Each selected item | One **item issue** linked to the epic issue, one **item branch** `feature/<item-name>` or `fix/<item-name>` created from the epic branch, and one **item pull request** from the item branch into the epic branch. |
| The whole sprint | One **epic pull request** from the epic branch into the main branch, listing every item pull request and closing the epic issue and every item issue. |

- **Branch names.** A branch is named after what it delivers, never after the sprint or an internal ID: the epic after the Sprint Goal, each item after its title, in short lowercase words joined by hyphens. For example, the epic `epic/order-tracking` holds `feature/order-status-page` and `fix/missing-tracking-number`. The PO proposes the names in the sprint plan approval.
- **When it happens.** The PO asks for the epic and its issues as part of the sprint plan approval; the PM creates them only after the user approves, and records their links in the sprint file.
- **Item pull requests.** The commit approval for an item's last task also covers pushing its branch and opening its pull request. The item merges into the epic branch after `actions/review.md` passes and the user gives the merge approval for that item, so the epic branch always holds the items finished so far.
- **The epic pull request.** It opens and merges at the [Sprint Review](ceremonies/review.md), after item acceptance and code review, with the merge approval for the epic. A rejected item is reverted on the epic branch first.
- **Without an issue tracker or a remote.** Record the epic and item issues in the sprint file only, and merge item branches into the epic branch locally, with the same approvals.

## One item: no sprint, no epic

A fix or a small feature is one backlog item, and one item never opens a sprint or an epic. When the user asks for one, or the PO would pull only one item into Planning:

1. **[PO]** Writes the item with its acceptance criteria and asks the user to approve it before work starts.
2. **[Tech Lead]** Designs it as in [Sprint Planning](ceremonies/planning.md) step 3 and lists its tasks under the item in `docs/scrum/backlog.md`.
3. **[Dev, DBA, DevOps]** Build it on one branch `feature/<item-name>` or `fix/<item-name>`, named after the item and created from the main branch, with the commit approval.
4. **[Tech Lead]** Runs `actions/review.md` and `actions/code-review.md`, the PO asks for item acceptance, and the Tech Lead asks for the merge approval of one pull request into the main branch.

No sprint file, no epic issue, no Daily or Retrospective; the [cycle handoff](handoff.md) names the cycle after the item's title in place of the sprint number.

Skip the team altogether for a question, an explanation, or a one-file fix that needs no product decision; use `actions/dev.md` directly.

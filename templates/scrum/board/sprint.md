# Sprint NN

Copied to `docs/scrum/sprints/sprint-NN.md` by the PM when Sprint Planning starts. Each section names the role that writes it.

- **Status:** Planning | Active | Review | Closed
- **Item limit:** _2 to 5 items, 3 to 5 by default_ (PM)
- **Sprint Goal:** _One sentence on the outcome this sprint delivers for the user._ (PO)

## Epic (PM records)

Created after the sprint plan approval. See "A sprint is an epic" in the Scrum README.

- **Epic issue:** _link_
- **Epic branch:** `epic/<epic-name>`, from the main branch
- **Epic pull request:** _link, opened at the Sprint Review_ into the main branch

## Approvals (PM records)

Record the date and the user's own words. Silence is not approval.

| Gate | Date | Subject | User's answer |
|---|---|---|---|
| Sprint plan approval | | | |

Add one row per architecture approval (ADR), item acceptance (Sprint Review), commit approval, merge approval of an item into the epic branch, and merge approval of the epic into the main branch.

## Selected items (PO)

| Item | Acceptance criteria | Issue | Branch | Pull request into the epic |
|---|---|---|---|---|
| _Order status page_ | `backlog.md#order-status-page` | _link_ | `feature/order-status-page` | _link_ — open / merged |

## Task board (Tech Lead creates; owners move)

**Status:** To Do → Doing → Review → Done, or Blocked with a reason.
Owners move their own tasks up to Review; only the Tech Lead moves Review to Done.

| Item | Task | Owner | Status | Note |
|---|---|---|---|---|
| _Order status page_ | _Clear output, e.g. "migration adds orders.status with rollback"_ | DBA | To Do | |
| _Order status page_ | _e.g. "order page shows the current status"_ | Dev | To Do | |

## Daily log (PM)

One entry per Daily Scrum, newest last.

### _Date or session_

- **[Dev]** Moved: _…_ Next: _…_ Blocked by: _nothing_
- **[DBA]** Moved: _…_ Next: _…_ Blocked by: _nothing_
- **[DevOps]** Moved: _…_ Next: _…_ Blocked by: _nothing_
- **Toward the Sprint Goal:** _on track / at risk, and why_

## Impediments (PM)

| Opened | Task | Owner | Impediment | Routed to | Closed | Resolution |
|---|---|---|---|---|---|---|

## Sprint Review (PM facilitates; PO asks for item acceptance)

- **Demo:** _how the increment was run and what was shown_
- **Results:**

| Item | Meets Definition of Done | User's decision | Follow-up |
|---|---|---|---|

- **Backlog changes:** _items added, reordered, or returned_

## Retrospective (PM)

- **Helped:** _…_
- **Hurt:** _…_
- **Improvements (at most three, each with an owner role):**
  1. _…_ — owner: _role_ — goes to: `agreements.md` | backlog

## Metrics (PM, at close)

- Items committed: _n_ — accepted: _n_ — rejected: _n_ — returned to backlog: _n_
- Tasks that were Blocked: _n_, longest block: _…_

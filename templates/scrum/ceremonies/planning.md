---
name: scrum-planning
description: "Sprint Planning ceremony of the Scrum team. The PM opens the sprint file, the PO proposes the Sprint Goal and the Ready items that serve it, the Tech Lead designs them (ADR gate, ddd, uiux) and breaks them into tasks owned by Dev, DBA, or DevOps, and the user approves the backlog and Sprint Goal (sprint plan approval) before any work starts."
---

# Sprint Planning

## Purpose

Agree why this sprint matters, what it delivers, and how the team will build it, and get the user's approval before work starts.

| | |
|---|---|
| **Facilitator** | PM |
| **With** | PO, Tech Lead, Dev, DBA, DevOps; the user for the sprint plan approval |
| **When** | The previous sprint is Closed, and enough items are Ready |
| **Input** | Ready items in `docs/scrum/backlog.md`, `docs/scrum/agreements.md`, records linked from the items |
| **Output** | `docs/scrum/sprints/sprint-NN.md` with the Sprint Goal, selected items, task board, and the sprint plan approval recorded; status Active |

If fewer items are Ready than the sprint needs, run [Backlog Refinement](refinement.md) first.

A sprint needs **more than one** item. When the request is a fix or a small feature, or the PO would pull only one item, stop here and follow [one item, no sprint, no epic](../README.md#one-item-no-sprint-no-epic).

## Steps

### Why: the Sprint Goal

1. **[PM] Open the sprint.** Copy `scrum/board/sprint.md` to `docs/scrum/sprints/sprint-NN.md`, numbering from the last sprint. Set status Planning and the item limit (2 to 5, 3 to 5 by default). Read the working agreements aloud to the team.
2. **[PO] Propose the Sprint Goal and the items.** One sentence on the outcome for the user, and the top Ready items that serve it, within the limit. An item that does not serve the goal waits for a later sprint.

### How: design and tasks

3. **[Tech Lead] Design each item.**
   - Pass the ADR gate with what the item is about to decide or touch, and the knowledge gate (`actions/knowledge.md`) with its business subject, when installed.
   - When `actions/harness.md` is installed, open one harness run for the item and record each design step below as its stage, so the gate script lets its tasks change code only once the item is designed.
   - A new product, or a structure, technology, or convention the ADRs do not settle yet: `actions/architecture.md`, when installed. It suggests the architectures and technologies; the user, as the engineer, decides each one.
   - New or changed domain concepts or rules: `actions/ddd.md`.
   - A user-facing surface: `actions/uiux.md`. It ends either done or as a draft with open questions; a draft's questions go into the sprint plan approval below, not to the user one by one.
   - A new architectural decision: propose it with `actions/adr.md` and ask the user for **architecture approval**. Tasks that depend on it stay To Do until it is approved.
4. **[Tech Lead] Break items into tasks.** Each task has one owner role (see the assignment table in `scrum/roles/tech-lead.md`), one clear output that names it, and its item's title. Order them so the work others depend on comes first: usually DBA and DevOps tasks, then Dev.
5. **[Dev, DBA, DevOps] Check the tasks.** Each owner confirms its tasks are clear and small enough to finish in one session, or asks the Tech Lead to split or clarify them. Dev draws the class view and the DBA the table view of what their tasks create or change (`actions/design-preview.md`).
6. **[Tech Lead and PO] Fit the sprint.** If the tasks show the selection is too large for the Sprint Goal, the PO drops the lowest-value items; the goal changes only if the PO agrees.

### Approval

7. **[PO] Ask the user for the sprint plan approval.** Show the Sprint Goal, the selected items in order with their acceptance criteria, a one-line summary of the tasks, the design previews from step 5 (the classes and tables each item creates or changes) and the screen behavior previews from `uiux` (each screen's state diagram and action table, and the prototype's path when there is one), all drawn in the chat, not only linked, and the [epic](../README.md#a-sprint-is-an-epic) the approval will create: the epic issue, one issue per item, the epic branch `epic/<epic-name>`, and one item branch per item, each with the name it will have. List any open UI/UX questions from step 3 with their recommendations, so one answer settles them too. Ask one question: approve, or what to change. Record the answers in each `UIUXDecisions.md` and finish those `uiux` runs before their items' tasks start.
8. **[PM] Record and start.** Record the user's answer in the Approvals table. If approved, create the epic issue, the item issues linked to it, and the epic branch from the main branch, and record their links in the sprint file; then set the sprint to Active, the selected items to In Sprint, and run the first [Daily Scrum](daily.md). If changes were requested, return to the step they affect.

## Exit

- The sprint plan approval is recorded with the user's words.
- The epic issue, the item issues, and the epic branch exist and are linked from the sprint file.
- Every selected item has tasks with an owner, and every task blocked by a pending architecture approval is marked so.

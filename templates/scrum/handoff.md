---
name: scrum-handoff
description: "Cycle handoff of the Scrum team: the short message the team writes to the user every time it stops and hands control back. Says which cycle ended, what was implemented, what is next, and ends with one question naming who takes the next step. Use at the end of every ceremony, every task that reaches Done, and every turn that returns to the user."
---

# Cycle Handoff

## Purpose

Make the next step obvious. Whenever the team stops and hands control back to the user, it ends with this message, so the user never has to read the board or the log to know where things stand and what to say next.

A **cycle** is any stretch of work that ends by returning to the user: a ceremony, a task that reached Done, a gate that needs an answer, or the end of a session.

| | |
|---|---|
| **Written by** | PM, from the sprint file; with native agents, the main session |
| **When** | The last message of every turn that returns control to the user |
| **Input** | The active `docs/scrum/sprints/sprint-NN.md` and `docs/scrum/backlog.md` |
| **Output** | The message below, in the conversation; nothing new on the board |

## The message

Copy this shape. Keep the headings and the emojis; replace everything in braces.

```markdown
# We are at the end of cycle {NN}, {cycle}

### Here is what we implemented:

1. {Item title}

   1.1 {What was implemented, in one or two plain sentences: what the user can now do or see}

2. {…}

## Here is what is next, champ 🏆 🚀

{One line on where the feature stands: "We are still cooking to finish this feature", "This feature is done and accepted", or "We are blocked on your answer".}

Here is what you need to know about the next steps:

1. {Next step, with its owner role in brackets}
2. {…}

{The question}
```

## Filling it in

- **Cycle name.** `{NN}` is the sprint number; `{cycle}` is the title of the finished task's item ("Order status page") when a task finished, or the ceremony name (`Refinement`, `Planning`, `Daily`, `Review`, `Retro`) otherwise. Before the first sprint, use `00`; for [one item without a sprint](README.md#one-item-no-sprint-no-epic), write only the item's title.
- **What we implemented.** Only what changed in this cycle, read from the board, not from memory. Write in the user's terms: behavior and outcomes, not files and functions. When nothing was built, as in Refinement or Planning, list what was decided instead and rename the heading to "Here is what we decided".
- **Next steps.** At most three, in order, each with the role that owns it. The first one is what happens if the user says "go". Take them from the task board, the backlog, and open impediments.
- **No new facts.** Every line must already be on the board. If it is not, write it to the board first.

## The question

End with exactly one question. It names the first next step and who takes it, and offers two answers, the recommended one first:

1. **Call the role that owns step 1** to work it with the user. For example: "Would you like to call the PO to help you plan 1. {ABC}?"
2. **Let the team move on alone** up to the next gate. For example: "Or can I move along and brainstorm it with the product team (PO, Tech Lead)?"

When an approval (sprint plan, architecture, item acceptance, commit, or merge) is pending, the approval *is* the question: ask it instead, in the words its ceremony uses, and list it as next step 1. Never ask for an approval and another question in the same handoff.

## Plain language

The user reads the handoff without the board open. Every sentence must make sense to someone who has never seen the team's files.

- **No bare codes.** Never write an ID, abbreviation, or internal label on its own: no "waiting on the merge gate", "item 4 blocked", "task 2 in Review". Say what it is: "the shipping email still has no acceptance criteria". Backlog items have no codes: call them by their title. Any other ID may follow its plain name in parentheses, never replace it.
- **Say what you are waiting for, from whom, and why.** Not "waiting for approval" but "I am waiting for you to approve the commit of the order status page, because nothing goes into git without your yes".
- **Name the action, not the process step.** "I will commit these three files to `feature/order-status-page`" instead of "moving to commit approval".
- **One status per line, as a full sentence.** Subject, verb, and object: who is doing what, or what is blocked by what.

The same rules apply to every message the team writes to the user, not only the handoff.

## Example

```markdown
# We are at the end of cycle 02, Order status page

### Here is what we implemented:

1. Order status page

   1.1 Customers now see whether their order is Paid, Shipped, or Delivered, updated as soon as the status changes. Committed on its branch `feature/order-status-page` after you approved the commit.

## Here is what is next, champ 🏆 🚀

We are still cooking to finish this feature.

Here is what you need to know about the next steps:

1. [PO] Refine the shipping email: it still has no acceptance criteria.
2. [Tech Lead] Break the shipping email into tasks for the Dev.

Would you like to call the PO to help you plan 1. the shipping email? Or can I move along and brainstorm it with the product team?
```

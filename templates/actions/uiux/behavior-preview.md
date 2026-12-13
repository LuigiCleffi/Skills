# Behavior Preview

Part of `actions/uiux.md`. Read it before writing the first behavior preview of a run (step 4); it holds the method and an example.

**Show how each screen behaves.** The user approves behavior they can see, not a list of rules. For every screen or component in scope, write a behavior preview in section 4, drawn from the actions the plan and the specification settled during refinement:

1. **List the actions.** Every action a user story or acceptance criterion names (submit, filter, delete, retry, open a record), and every system event the screen reacts to (response ok, response error, session expired, no permission). Use the spec's own words and IDs. An action the spec does not name is a question for the open questions, not an invention.
2. **Draw the state diagram.** A Mermaid `stateDiagram-v2` per screen or component (`UIUX/ModelingDiagrams/modelingDiagrams.md`, *State machines*): the states from the states list in step 4 of `actions/uiux.md` as boxes, each action or event as an arrow labeled `action [guard] / what the user sees (FR-NN, UX-NN)`. Every state has a way out, and every failure in the spec reaches a visible state.

   ```mermaid
   stateDiagram-v2
     [*] --> Loading
     Loading --> Empty : response ok, no orders (FR-01)
     Loading --> List : response ok (FR-01)
     Loading --> LoadFailed : response error / inline message, Try again (UX-04)
     LoadFailed --> Loading : Try again
     List --> ConfirmCancel : Cancel order (US-2)
     ConfirmCancel --> List : Keep order / focus back on the row (UX-06)
     ConfirmCancel --> Cancelling : Cancel order [order not shipped] (FR-05)
     Cancelling --> List : response ok / toast "Order cancelled" (UX-07)
     Cancelling --> ConfirmCancel : response error / message in dialog, focus on it (UX-08)
   ```

3. **Fill the action table**, one row per arrow, so a reader checks coverage line by line:

   | Action or event | Source | From | The user sees | To | UX ID |
   |---|---|---|---|---|---|
   | Cancel order | US-2, AC-2.1 | List | confirmation dialog naming the order | ConfirmCancel | UX-06 |

4. **Add a sequence diagram** (`sequenceDiagram`) for an action whose screen waits on the backend, when the order of calls changes what the user sees (optimistic update, retry, timeout).
5. **Make a prototype when the screen is new or redesigned**, or when the user asks: a page preview (`actions/uiux/design-system.md`: `index.html`, `styles.css`, and `script.js` in the page's folder) on the visual target (step 5 of `actions/uiux.md`), where every action in the table can be clicked and leads to the state the diagram says, with the copy from section 5. It stays outside the production code; record its folder in section 7. The diagram stays in the record either way, because `tdd` writes one test per arrow.

Every action in the spec appears in a diagram, and every arrow traces to the spec or a UX ID.

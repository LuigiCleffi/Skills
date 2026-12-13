# App-Wide Standards

Part of `actions/uiux.md`. Read it when a change needs a pattern the whole app repeats and the app has no standard for it yet (step 5).

**Standardize the patterns the whole app repeats.** Some choices recur on every screen, and deciding them screen by screen gives the user a different app on each page. When this change needs one of them, look for the app's standard first: `docs/design-system/RULES.md`, earlier decisions logs, and the screens already built. Follow a standard that exists. When there is none, decide it for the whole app, not for this screen:

| Pattern | Typical options |
|---|---|
| Long lists and tables | page numbers, infinite loading, a "Load more" button |
| Filters, sort, and search | where they sit, whether they live in the URL, search as you type or on Enter |
| Saving | autosave, an explicit Save, save per field |
| Removing | confirm first, or remove with Undo |
| Feedback after an action | toast, inline message, or both |
| Dates and times | relative ("2 days ago"), absolute, or both with one on hover |
| Bulk actions | where they appear, how the selection is shown and cleared |

Put each one to the user as options, the way a designer would: two or three choices, what the person using the app experiences with each, when it fits, its trade-off, and your recommendation tied to who the screens answer. For example:

> Should the whole app use page numbers or infinite loading on tables?
>
> 1. **Page numbers.** People know how many records there are, jump to page 7, and share a link to it. Fits back-office tables people work through. More clicks on long lists.
> 2. **Infinite loading.** Rows keep coming as people scroll; coming back to the list returns to the same row, already loaded. Fits browsing and phones. The footer is hard to reach, and a specific record is found by search, not by position.
> 3. **"Load more" button.** Infinite loading people control, with the footer still reachable.
>
> Recommendation: 2, with search and filters at the top, because the users browse more than they look up.

**Describe the experience, leave the mechanism to dev.** A pattern often needs something technical to feel right: infinite loading needs the loaded rows kept so coming back is instant, search as you type needs debounced requests, autosave needs conflict handling. `uiux` does not decide those. Write what the person must experience ("coming back to the list shows the same rows at the same scroll position, with no spinner"), and list the technical need under **Needs from dev** in section 10, where `dev` and the architecture decisions settle how. Caching is the default: when a pattern shows data the person has already seen, record "keep loaded data in a client cache" as a need, unless the user or an ADR says otherwise.

**Record it once.** An app-wide choice gets a UX ID marked **app-wide** in the decisions log and an entry in `docs/design-system/decisions.md` once the user approves it, and, when `actions/design-rules.md` is installed, a rule in `docs/design-system/RULES.md` through it, so the next run follows it instead of asking again. Changing a standard later is a new decision with the user, and lists the screens it changes.

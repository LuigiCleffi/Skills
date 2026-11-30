---
name: rebase
description: "Bring a pull request's branch up to date with its target branch and fix the conflicts, from a pull request link on any code host (GitHub, GitLab, Azure DevOps, Bitbucket, Gitea or Forgejo, cloud or self-hosted) or a branch name: fetch every remote, update the local target branch, switch to the pull request's branch, rebase it onto the target, resolve each conflict keeping what both sides meant, run the checks, and push with a lease only after the user approves. Use when the user pastes a pull request or merge request link and asks to fix its conflicts, rebase it, update it with main, or says \"this PR is out of date\" or \"resolve the conflicts on feat/x\"."
---

# rebase — Update a Pull Request and Fix Its Conflicts

## Purpose

A pull request falls behind its target branch and stops merging cleanly. `rebase` replays its commits on top of the latest target, resolves the conflicts the way both authors meant, proves nothing broke, and hands the result back for the user to push.

It only updates the branch. It does not review the change (that is `actions/pr-review.md`) or open a pull request (that is `actions/pr.md`).

## Workflow

### 1. Read the link

When the user gives a link, run:

```bash
node tools/pr-link.mjs <link>
```

It reports the host, the repository, the pull request number, which git remote of this project is that repository, and the command that reads the pull request's branches on that host:

| Host | Link shape |
|---|---|
| GitHub, GitHub Enterprise | `<server>/<owner>/<repo>/pull/<n>` |
| GitLab, cloud or self-hosted | `<server>/<group>/<repo>/-/merge_requests/<n>` |
| Azure DevOps | `dev.azure.com/<org>/<project>/_git/<repo>/pullrequest/<n>`, `<org>.visualstudio.com/…`, or an on-premises server |
| Bitbucket Cloud | `bitbucket.org/<workspace>/<repo>/pull-requests/<n>` |
| Bitbucket Data Center | `<server>/projects/<KEY>/repos/<repo>/pull-requests/<n>` |
| Gitea, Forgejo, Codeberg | `<server>/<owner>/<repo>/pulls/<n>` |

- **Not a link it knows**, or the user named a branch instead: ask for the branch name and the target branch. Never guess a branch from a similar name.
- **No matching remote:** say so and ask which clone to use. Do not add a remote on your own.

### 2. Find the two branches

Run the branches command the tool printed (`gh`, `glab`, `az repos`, or the host's API), and read the **source branch** (the pull request's branch) and the **target branch** (where it merges).

- When the host's command line tool is missing or not signed in, ask the user for the two branch names. Never ask for a token or a password; they sign in themselves.
- When the target is unknown, use `main`, and say so.
- **A branch on someone else's fork** (`isCrossRepository` on GitHub, or a source in another repository): say that pushing back needs write access to that fork, and ask before going on.

### 3. Check the working tree

Run `git status --short`. If anything is uncommitted, stop and show it: the user decides whether to commit it, keep it aside, or drop it. Never stash or discard it on your own.

### 4. Update from every remote

```bash
git fetch --all --prune
git fetch <remote> <target>:<target>
```

The second line is `git pull <remote> <target>` without switching to the target branch: it moves the local target forward only when that is a fast-forward, and never creates a merge commit there. It refuses when the local target has commits of its own or is checked out in another worktree; say which, and go on, since the rebase uses `<remote>/<target>`, which the first line already updated.

### 5. Switch to the pull request's branch

```bash
git switch <source>
```

When there is no local branch yet, `git switch --track <remote>/<source>`. When the local branch is behind `<remote>/<source>`, someone pushed to it: bring it up with `git merge --ff-only <remote>/<source>` first, and if that fails, stop and show both histories.

Before the rebase, keep a way back:

```bash
git branch backup/<source> HEAD
```

### 6. Rebase onto the target

```bash
git rebase <remote>/<target>
```

`git rebase -i` opens an editor, which an agent cannot use. The plain rebase replays the same commits in the same order. When the user also wants commits squashed, reordered, or reworded, show `git log --oneline <remote>/<target>..HEAD`, agree on the new order with them, and give it to git without an editor:

```bash
GIT_SEQUENCE_EDITOR="cp <todo-file>" git rebase -i <remote>/<target>
```

where `<todo-file>` holds the agreed lines (`pick`, `squash`, `fixup`, `reword`). Or the user runs `git rebase -i <remote>/<target>` in their own terminal.

### 7. Resolve each conflict

The rebase stops at each commit that conflicts. List the files with `git diff --name-only --diff-filter=U`, then for each file:

1. **Know which side is which.** During a rebase, *ours* (`git show :2:<file>`) is the target branch with the commits replayed so far, and *theirs* (`git show :3:<file>`) is the pull request's commit being replayed: the reverse of a merge.
2. **Learn what each side meant.** Read the replayed commit's message, and the target's commits that touched the file since the branch started: `git log --oneline <merge-base>..<remote>/<target> -- <file>`, where `<merge-base>` is `git merge-base backup/<source> <remote>/<target>`.
3. **Keep both intents.** Write the version that does what both sides set out to do. Take one side whole only when the other side's change is gone or replaced, and say so.
4. **Regenerate, do not hand-merge,** lock files and generated files: take the target's version, then rerun the tool that writes them (the package manager's install, the code generator).
5. **Stop and ask** when the two sides disagree on behavior (a different rule, value, or contract), not only on text. Show both versions and what each does; the user decides.

Then `git add <file>` and `GIT_EDITOR=true git rebase --continue`, which keeps the commit's message. When a resolution goes wrong, `git rebase --abort` returns the branch to where it started.

### 8. Prove it still works

- Run the project's build and tests, and the checks a commit would run (`node checks/checks.mjs` when installed).
- Compare with the branch before the rebase: `git range-diff <merge-base>..backup/<source> <remote>/<target>..HEAD` pairs each of the pull request's commits before and after, so a resolution that changed behavior stands out.
- Fix what broke as part of the commit that broke it (`git commit --fixup` and an autosquash), or as a new commit when it is new work.

### 9. Ask before pushing

The rebase rewrote the branch's history, so it can only go back with a force push. Show the user:

- the commits replayed, and how many were dropped because the target already had them;
- each conflict, and how it was resolved;
- the checks that ran, and their results.

Push only after the user approves, and with a lease, so a push someone made in the meantime is refused instead of lost:

```bash
git push --force-with-lease=<source>:<remote>/<source> <remote> <source>
```

When the lease refuses, fetch and show what arrived; never retry with `--force`. After the push, say that `backup/<source>` still holds the old branch, and delete it when the user agrees.

## Guardrails

- Never rebase, reset, or push the target branch itself, or any protected branch.
- Never use `--force` without a lease, and never push without the user's approval.
- Never stash, discard, or overwrite uncommitted work.
- When other people push to the branch, say so before rewriting it, since their next pull will need a rebase too.
- Never merge the pull request; that is the reviewer's call.

## Completion criteria

`rebase` is complete when the branch sits on top of the latest target branch, every conflict is resolved with its reason given, the checks pass (or what fails is reported), and the user either approved the push and it went through with a lease, or chose not to push.

---
name: git-file-checkpoint
description: Explicit-only Git workflow that commits and pushes each changed file before another file is edited. Do not use for ordinary local development or routine commits.
---

# Git File Checkpoint

`.agents/AGENTS.md` and `.agents/CLAUDE.md` remain authoritative. This skill
changes checkpoint mechanics only; it does not authorize design or architecture
changes, unrelated files, deployment, history rewriting, or production work.

Use this skill only after the user explicitly invokes `$git-file-checkpoint`, asks to enable per-file checkpoints, or requests that every file change be committed and pushed separately. It establishes a strict remote-backup workflow for the current task. A local commit is not a checkpoint until its push succeeds.

Git identity setup (`CLAUDE.md` section 1) is mandatory in every session. Checkpointing is not: never start it on your own.

## Activate safely

Before editing:

1. Inspect status, the current branch, upstream state, remotes, and unpushed commits without exposing credential-bearing URLs.
2. Require a clean working tree. If pre-existing changes exist, stop and ask whether to preserve them outside this workflow or checkpoint each path separately. Never include them silently.
3. Use the current task branch (`feat/`, `fix/`, `chore/` or `docs/`, per `CLAUDE.md` section 2). Never checkpoint onto `main`, a protected branch, or a release branch unless the user explicitly names and authorizes it. Moving work into `main` happens only through a pull request the user reviews.
4. If the branch already exists on the remote, confirm it tracks its upstream and is neither ahead nor diverged. If it has never been pushed, the first checkpoint push creates it with `git push -u origin <branch>`. Do not pull, merge, rebase, or rewrite history without direction.
5. Perform a non-mutating authentication check (for example `git ls-remote --heads origin`). If it fails, stop and ask the user; do not begin edits.
6. Verify the existing commit identity with `git config user.name` and `git config user.email`. If either is missing, run the identity setup from `CLAUDE.md` section 1. Never invent or substitute a different identity.
7. State the active branch and that strict file-checkpoint mode is enabled.

## Mandatory per-file cycle

For exactly one logical path at a time (a rename's old and new paths count together):

1. Verify the working tree is clean and the branch has no unpushed commits.
2. Name the one path to change, then edit only that path.
3. Do not run formatters, generators, installs, builds, or tests that may modify other files.
4. Inspect status and the diff. Stop if any other path changed.
5. Stage only the intended path with an explicit pathspec; never use `git add .`, `git add -A`, or `git commit -a`.
6. Review the staged file list and diff for secrets, generated artifacts, unrelated edits, and forbidden sparkle/magic icons (`AGENTS.md` section 2). Run `git diff --cached --check`.
7. Commit with the repository's message style: one imperative sentence in sentence case, no prefix and no emoji (`CLAUDE.md` section 2), for example `Add shimmer skeleton to gallery grid`.
8. Push that commit immediately to the task branch.
9. Verify the branch is no longer ahead and the tree is clean. Report the commit ID before touching another file.

There is no next-file step until the push and verification succeed.

## Credential and safety boundaries

- The GitHub token is a secret. Follow `CLAUDE.md` section 4 for every token: it lives only in `~/brightstart/.brightstart-pat` and is read by the git credential helper at push time.
- Never print, log, inspect, embed, or persist tokens in files inside the repository (including gitignored ones), output, remote URLs, configuration, or commit messages. Redact any output that might contain one.
- Never stage `.env*` files, credentials, secrets, build output (`dist`, `admin/dist`), local uploads (`public/_local-uploads`, `.local-dev-store`), or unrelated user work.
- Never force-push, rewrite history, or resolve divergence automatically.
- If a hook, authentication check, or push fails, stop all project edits and resolve only that failure before retrying the same push.
- If a command unexpectedly changes another file, stop before staging and ask how to proceed.

## Completion

The mode ends when the task is complete or the user explicitly disables it. Confirm the branch and remote, the last pushed commit, that no commits remain unpushed, and any work deliberately left unfinished. Do not merge, open a pull request, or delete branches without a separate explicit request.

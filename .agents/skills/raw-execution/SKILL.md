---
name: raw-execution
description: >
  Execute a precisely bounded mechanical repository edit while skipping optional
  planning and validation. Explicit-only; use only when the user invokes
  $raw-execution or /raw, and never infer it from “just do it” or similar wording.
---

# BrightStart Raw Execution

Use this skill only when the user explicitly invokes `$raw-execution` or
`/raw`. It shortens procedure for a mechanical edit; it is not a policy bypass.

## Authority that remains active

Read and follow `.agents/AGENTS.md` and `.agents/CLAUDE.md`. The following can never be disabled:

- the rule to ask before assuming: an unresolved product, design, or scope decision stops the edit (`CLAUDE.md` section 6);
- workspace boundaries (`src/`, `admin/`, `packages/ui/`) and the shared-component rules in `AGENTS.md` section 4;
- the design rules in `AGENTS.md`: no sparkle, star, or magic icons; `Public`/`Private` and `Categorize` terminology; brand tokens only;
- protection of existing uncommitted work;
- secret, credential, and token rules (`CLAUDE.md` section 4);
- explicit authorization for commits, pushes, deployments, destructive actions, and external communication;
- the prohibition on committing or pushing directly to `main` (`CLAUDE.md` section 2);
- direct user scope and higher-priority safety requirements.

If the requested edit requires an unresolved product, design, architecture, security, data, dependency, or operational decision, stop and ask. Raw execution
does not permit the agent to decide it.

## Raw workflow

1. Run the session-start checks in `CLAUDE.md` section 0 and confirm the named
   files do not overlap existing uncommitted work.
2. Verify that the request is mechanical and its destination already follows an
   existing pattern in the codebase.
3. Edit only the explicitly requested paths and behavior.
4. Inspect `git status` and the focused diff to ensure no unrelated file changed.
5. Stop and report the edit plus every intentionally unrun check.

Skip plans, broad discovery, optional refactoring, the full validation run
(`CLAUDE.md` section 5), staging, commits, and pushes unless the user explicitly
requested them. Do not claim the result is verified when checks were skipped.

## Explicit additions

- If the user names a check, run only that check unless a failure requires a
  narrower diagnostic.
- If the user explicitly requests commit or push, follow all branch, staging,
  diff-review, and secret-scan rules in `CLAUDE.md` sections 2 to 4.
- If an unexpected file changes or the edit exposes a conflict with the project
  guidelines, stop immediately and report it.

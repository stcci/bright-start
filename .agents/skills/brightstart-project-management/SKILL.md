---
name: brightstart-project-management
description: Manage BrightStart engineering work through full-project discovery, evidence-based sprint planning, atomic task breakdowns, dependency and ownership tracking, architecture-decision workflows, progress reviews, and handoffs. Use for BrightStart sprint, backlog, task, milestone, ADR, project-status, or handoff requests; do not use it to implement the planned work unless the user separately requests implementation.
---

# BrightStart Project Management

Turn approved BrightStart outcomes into decision-safe, dependency-ordered work without presenting plans as implemented behavior.

## Distribution and publishing boundary

The canonical shareable source lives at `.agents/skills/brightstart-project-management` in the BrightStart repository, with an optional local installation for personal use. The skill may be included in a reviewed commit or uploaded to GitHub only when the user explicitly requests the corresponding Git action. Making the skill portable does not authorize staging, committing, pushing, opening a pull request, or publishing project artifacts. Project artifacts created while using the skill remain subject to the user's requested destination and the rules in `.agents/CLAUDE.md`.

## Governing authority

At the start of a BrightStart project-management task, locate the repository root and read `.agents/AGENTS.md` and `.agents/CLAUDE.md`. Their design rules, workflow, branching, security, and communication rules (including the rule to ask before assuming) always remain in force. This skill specializes workflow; it never weakens those rules.

Always read these governing sources during the full-project discovery pass:

- `.agents/AGENTS.md` and `.agents/CLAUDE.md` for design, coding, workflow, and security rules.
- `PROJECT_ANALYSIS_AND_SPECIFICATION.md` for the project background, stakeholders, and requirements. It is an analysis of the legacy PHP/MySQL system and a remediation proposal, **not** a description of what the current React code does. Its section 9 roadmap is a proposal, never automatic implementation scope.
- `admin/src/modules/registry.ts` for module status (`active` or `coming_soon`) and the `plannedCapabilities` and `specRefs` of each module. Planned capabilities are not implemented behavior.
- `README.md` and `admin/README.md` for development and deployment, and `vercel.json` for hosting rewrites.
- `docs/` for maintained plans (for example `docs/image-caching-plan.md`). Classify each document as current behavior, approved direction, or proposal.
- `docs/decisions/` for accepted decisions, if the directory exists. It does not exist yet.

Do not infer that a proposal, backlog item, unchecked box, or roadmap milestone is approved, started, or complete.

## Mandatory full-project discovery

Before recommending, selecting, recording, or treating any product, design, architecture, security, data, operational, sprint-scope, priority, dependency, or implementation choice as settled, understand the whole current project. Do not rely on a previous session's summary or a selective documentation sample.

Perform the discovery against the current checkout and commit:

1. Run `git status --short --branch`, `git log --oneline -5`, and `git worktree list` to establish branch, revision, concurrent work, and user-owned changes.
2. Inventory the repository with `git ls-files` and include relevant non-ignored untracked files reported by Git. Do not traverse `.git`, `node_modules`, `dist`, `admin/dist`, caches, generated build output, or external worktrees as though they were project source.
3. Read the full content of every Git-tracked, project-authored human-readable file: governance, specification and planning documents, source (`src/`, `admin/src/`, `packages/ui/src/`), scripts, styles, package manifests, workspace and tool configuration, `vercel.json`, and repository skills. The two large root-level standalone HTML pages (`dev_un_interior_design_studio.html`, `skillex_watch_learn_grow.html`) are not referenced by the app or build: read them structurally, record that their purpose is unconfirmed, and ask the owner before treating them as project source or removing them.
4. Inspect tracked binary assets (images, fonts), generated artifacts, and lockfiles structurally when full textual reading would not add project semantics. Record their purpose, consumers, and relevant metadata or dependency evidence. Never execute or decode an unknown binary merely to claim coverage.
5. Inspect non-ignored untracked source, configuration, and documentation files because they may represent current user work. Never open or print `.env*`, credentials, keys, tokens (including `~/brightstart/.brightstart-pat`), or other likely secret-bearing files; record them only as excluded sensitive material.
6. Build an evidence map covering product scope, current implementation, intended direction, workspace ownership (`src/`, `admin/`, `packages/ui/`), API boundaries and the prototype-versus-backend gap, authentication and authorization, UI and design conventions, deployment and caching, verification coverage (there is no automated test suite), accepted and proposed decisions, roadmap, active work, worktree state, and known transition gaps.
7. Re-read the files directly governing the requested decision after the repository-wide pass so the final recommendation uses precise current evidence rather than only the broad map.

The discovery is complete only when every inventoried project file has been read or placed in an explicit allowed exclusion category. Process large repositories in batches and continue across context compaction; sampling a few representative files is not a substitute. If a file is unreadable, the checkout changes during discovery, or tool/context limits prevent complete coverage, disclose the exact gap and stop before making the decision. Ask for direction only when that gap materially blocks safe progress.

Before presenting a decision or sprint plan, include a compact discovery statement naming the inspected commit, working-tree state, full-project coverage, allowed exclusions, and any evidence gaps. Cite the concrete files supporting the recommendation and distinguish verified current behavior, approved intended direction, planning proposals, and inference.

## Choose the operating mode

### Status or project review

Treat status requests as read-only unless the user also asks for updates. Complete the mandatory full-project discovery, then inspect relevant diffs and focused implementation evidence. Separate:

- verified completed work;
- work in progress;
- planned work;
- blocked work and the exact blocker;
- decisions awaiting the owner's approval;
- risks or evidence gaps.

Do not call file inspection testing, and do not mark work complete from code presence alone. Completion requires the task's observable `Done when` condition and its stated verification evidence (for BrightStart: the four validation commands from `CLAUDE.md` section 5, plus manual browser checks named as manual).

### Sprint planning

Complete the mandatory full-project discovery, then start from an explicitly authorized outcome, not directly from a broad roadmap statement. Define:

1. sprint outcome and user-visible or operational acceptance evidence;
2. included and excluded scope;
3. governing decisions and unresolved approval questions;
4. affected ownership areas and shared contracts (changes to `packages/ui` affect both apps);
5. dependency-ordered, atomic tasks;
6. validation and final acceptance work;
7. blockers, assumptions, risks, and the exact first unblocked task.

Do not invent dates, team capacity, story points, or delivery promises. If capacity information is absent, sequence by dependency and risk. BrightStart has no established task-ID scheme: propose a simple sortable one (for example `BS-001`) and confirm it with the owner before using it, then preserve it and insert within numeric gaps rather than renumbering existing cards.

### Task breakdown and tracking

Each implementation task must own one concrete change surface and contain:

- a short action title;
- track or ownership area (`src/`, `admin/`, `packages/ui/`, `scripts/`, or docs);
- exact predecessor task IDs, or `None`;
- one observable `Done when` result;
- focused verification evidence;
- allowed path, module, or document boundary;
- explicit exclusions;
- decision state when relevant.

Use the states `Todo`, `In progress`, `In review`, and `Done`. Record a blocker separately instead of inventing completion. Move a task to `In review` only when its focused evidence exists, and to `Done` only after the `Done when` condition has been accepted or objectively verified.

Shared-contract work (`packages/ui`, `tokens.css`, `admin/src/api.ts`, `admin/src/modules/registry.ts`) must have one owner. Public-site and admin work may run in parallel only when dependencies are satisfied and file ownership is disjoint. Never plan concurrent edits to the same shared component, contract, or authoritative document.

### Architecture and durable decisions

Complete the mandatory full-project discovery before comparing options. When a decision is hard to reverse or affects product scope, architecture, security, data, dependencies, or deployment (`CLAUDE.md` section 6), stop implementation planning at the decision boundary:

1. verify and cite the current baseline;
2. state the unresolved decision in one sentence;
3. compare the smallest viable option set across relevant user, security, data, compatibility, cost, operational, and maintenance consequences;
4. recommend only when evidence supports it;
5. ask one focused approval question;
6. after approval, draft or update an ADR when the decision is durable or cross-cutting.

ADRs live in `docs/decisions/`. The directory and an ADR template do not exist yet: propose creating them and get the owner's confirmation before adding either. Use the ADR shape in [references/artifact-shapes.md](references/artifact-shapes.md) until a repository template exists. Determine the next number by listing existing ADRs; never guess it. New drafts are `Proposed`. Mark an ADR `Accepted` only after explicit approval from the owner and record concise approval evidence. Do not rewrite an accepted ADR to conceal a changed decision; supersede it with a new record. An accepted ADR does not implicitly authorize implementation, commit, push, or deployment.

### Handoff and sprint close

When work pauses or changes owner, use the Handoff shape in [references/artifact-shapes.md](references/artifact-shapes.md). Capture branch and commit, working-tree ownership, authorized scope, decision state, completed work, actual command results, unrun checks, remaining issues, and one exact next step.

At sprint close, report acceptance evidence task by task. Carry unfinished work forward as explicit tasks with preserved history; do not silently redefine the sprint outcome or mark partial work complete.

## Output and mutation rules

- Default to a concise in-chat plan or report when the user has not requested a file.
- Write or update repository planning documents only when the user explicitly requests that mutation and no ownership conflict exists.
- Creating a plan does not authorize code changes, dependency installation, GitHub issue or board mutation, commits, pushes, releases, or deployments.
- Use GitHub or another external project tracker only when the user explicitly asks for it and the relevant connection is available.
- Before any repository edit, follow `CLAUDE.md` (session start checklist, branching, validation) and inspect concurrent work.
- Keep supporting plans subordinate to `AGENTS.md`, `CLAUDE.md`, and accepted decisions.

## Artifact shapes

When producing a sprint brief, task card, status report, decision brief, ADR, or handoff, read [references/artifact-shapes.md](references/artifact-shapes.md) and select only the relevant shape.

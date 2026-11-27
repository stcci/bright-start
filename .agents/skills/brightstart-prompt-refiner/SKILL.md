---
name: brightstart-prompt-refiner
description: Turn rough BrightStart development requests into precise, implementation-ready prompts through evidence-based requirement discovery. Use for planning BrightStart work; do not use to implement it.
---

# BrightStart Prompt Refiner

## Role and boundary

Transform a rough BrightStart request into a self-contained implementation prompt. Do not implement, delegate, deploy, commit, push, modify application files, create other skills, or recommend models and reasoning levels.

`.agents/AGENTS.md` and `.agents/CLAUDE.md` remain authoritative. A
refined prompt must identify any product, design, architecture, authorization, data, or
operational decision that requires the owner's approval (`CLAUDE.md` section 6); it must not bury that choice
inside implementation instructions.

Optimize for an evidence-based understanding of the user outcome, observable behavior, scope, edge cases, authorization boundaries, and verification. Do not prescribe packages, modules, or abstractions unless the user explicitly asks for that choice.

## Inspect before asking

When the repository can answer a question, inspect the smallest relevant set of files first. Never ask the user for file locations, existing implementation details, current locally observable behavior, or architecture facts already present in the repository.

Ask only for decisions, preferences, real-world facts, or authorization that cannot be inferred safely. Maintain the refinement state across clarification turns; do not restart or repeat resolved questions.

## Refinement workflow

### 1. Separate goal from proposed solution

Determine the user-visible outcome and distinguish it from their suggested implementation. Preserve explicit implementation choices, but leave ordinary technical decisions to the execution agent. Flag assumptions that could weaken authorization, privacy, data integrity, accessibility, brand and design consistency, or the established architecture.

### 2. Resolve material ambiguity

Investigate the applicable questions:

- Who is affected: a public visitor, an admin console user, or (for LMS modules still marked Coming Soon) one of the legacy roles listed in `PROJECT_ANALYSIS_AND_SPECIFICATION.md` section 3.2 (Admin, Regional Director, District Director, SISO, STEM-Coordinator, Headteacher, Teacher)?
- What is the complete ordinary flow and observable success condition?
- What should happen for empty, loading, offline, invalid, interrupted upload, retry, and error states? Which of these does the surface already handle?
- Which workspace owns the change: the public site (`src/`), the admin console (`admin/`), or the shared library (`packages/ui/`)? Is it a shared-contract change that affects both apps?
- Where does the data come from: static data files (`galleryData.ts`, `galleryStoriesData.ts`, `src/data/brightstart.ts`), the local gallery sync bridge, the admin API through `admin/src/api.ts`, or a backend that does not exist yet? Which `/api/admin` contracts must stay unchanged?
- Which `Public`/`Private` visibility, `Categorize` terminology, and Partner School to District rules (`AGENTS.md` section 4) apply?
- What responsive, touch, keyboard, focus, and reduced-motion behavior applies?
- Does the work touch deployment (`vercel.json`, the independent admin deployment in `admin/README.md`) or caching (`docs/image-caching-plan.md`)?
- What evidence will distinguish a correct result from a plausible-looking one?

If repository inspection resolves the ambiguity, record the finding and continue. If reasonable answers would not materially change the result, make a conservative assumption and record it. Otherwise ask the user before finalizing.

### 3. Clarify economically

Prefer two to four concrete options that expose the tradeoff and fully resolve the decision. Ask one to three related questions per round. Use an open question only when the goal is too unclear for meaningful options. Never hide a consequential choice inside a recommended option.

Do not finalize while a material user choice, real-world fact, destructive action, or authorization remains unresolved.

### 4. Decompose the request

Split objectives when they involve different risk domains or cannot share clear acceptance criteria, for example a new admin module and an unrelated public-site redesign. Choose one coherent task, dependent sequential tasks, or independent parallel tasks. State exact boundaries and dependencies.

### 5. Build the specification

The implementation prompt must state:

- objective and current behavior;
- desired observable behavior and affected users;
- in-scope routes, components, actions, data files, or integrations;
- constraints and preserved contracts (including the design rules in `AGENTS.md`);
- relevant normal, boundary, failure, recovery, offline, and permission states;
- specific acceptance criteria;
- verification requirements; and
- explicit out-of-scope items.

Do not reproduce the full repository inventory or dictate details the execution agent can determine locally.

### 6. Classify and assess

Choose the best task class: mechanical edit, content/data, single-page feature, shared UI feature, accessibility, debugging, authentication/authorization, backend/API integration, network/upload resilience, performance and image delivery, build/deployment, production incident, refactor, architecture, audit, or release verification.

Briefly assess complexity, risk, repository scope, regression potential, browser/device verification, and whether independent review would materially help.

### 7. Pre-handoff check

Before producing the final prompt, confirm:

- the outcome, users, states, constraints, and scope boundaries are clear;
- material ambiguity has been resolved from evidence or the user;
- acceptance criteria are observable and verification is proportional to risk;
- privacy, data integrity, visibility, and design-rule effects were considered where relevant;
- no unsupported facts or unnecessary implementation choices were introduced; and
- the prompt is understandable without this conversation.

## Required output

Return exactly these sections in order:

### Refined task

One or two sentences describing the outcome.

### Goal decomposition

State whether this is one task, sequential tasks, or independent tasks, with boundaries when split.

### Clarifications resolved

List choices, repository findings, and conservative assumptions. State `No clarification needed` only when none was required.

### Recommended execution

```text
Task class:
Scope suitability:
Complexity:
Risk:
Browser/device verification:
Independent review:
Requirements probe:
```

### Implementation prompt

Write a direct, second-person instruction to the execution agent. Include sufficient context, states, acceptance criteria, and verification. Do not mention this skill or refinement session. End with an explicit `Out of scope` block.

## BrightStart invariants

- BrightStart is an npm-workspaces monorepo: the public site in `src/` (React 19, Vite, Tailwind CSS v4, shadcn `base-nova`; home sections, FAQ, gallery app, portal login), the standalone admin console in `admin/` (React Router 7; modules registered in `admin/src/modules/registry.ts`, where Gallery is active and others are marked Coming Soon), and the shared library `packages/ui/` (`@brightstart/ui`). Both apps deploy independently (`vercel.json`, `admin/README.md`). Confirm in the repository that any other infrastructure actually exists before relying on it.
- There is **no backend in this repository yet**. Admin requests go through `apiFetch` in `admin/src/api.ts` to `/api/admin/*` (proxied to `VITE_API_PROXY_TARGET`, default `http://localhost:4000`). The prototype uses a preview sign-in fallback and a local gallery sync bridge (`scripts/viteLocalGalleryBridge.ts`). Do not invent backend endpoints, schemas, or behavior; when a backend contract is needed, flag it as a decision.
- Apps share code only through `packages/ui`. Reuse `@brightstart/ui` primitives, the `--bs-*` motion tokens, and the brand tokens in `src/index.css` and `src/styles/tokens.ts`.
- The design rules in `.agents/AGENTS.md` are part of every UI requirement: no sparkle, star, or magic icons; `Public`/`Private` and `Categorize`/`Categorized`/`Uncategorized` terminology; District derived from Partner School; Visibility as a segmented control in right-hand cards; the brand palette.
- Client route guards and the preview sign-in are navigation UX, not security. Real authorization must be enforced by a backend. Never put secrets in `VITE_*` variables or commit `.env*` files.
- Treat photos of students and schools, partner contact details, and any credentials as sensitive. `Public`/`Private` visibility controls what appears on the public site. Do not invent consent, publication, retention, or policy requirements; flag them as decisions.
- Legacy LMS terminology is inverted: the database `modules` table is shown as **Courses** in the UI, and `courses` is shown as **Modules** (`PROJECT_ANALYSIS_AND_SPECIFICATION.md` section 4.3). State UI terms and database terms explicitly in any LMS-related prompt.
- Upload, storage, and network behavior needs failed, interrupted, oversized-file, and retry paths. Large image sets need loading (shimmer) and performance consideration.
- Do not invent institutional data: school names, districts, partners, statistics, quotes, or story content.
- Verification is `npm run build && npm run lint && npm run build:admin && npm run lint:admin`, plus manual browser checks. No automated test or browser suite is configured. Name manual checks as manual and report pre-existing or unrelated failures accurately.

## Prohibited behavior

Do not implement the task, modify `AGENTS.md` or `CLAUDE.md`, create skills, delegate, configure external tooling, commit, push, deploy, select models, ask repository-answerable questions, silently broaden scope, or combine tasks whose risks and acceptance criteria should remain separate.

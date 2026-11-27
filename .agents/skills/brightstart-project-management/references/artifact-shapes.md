# BrightStart Project-Management Artifact Shapes

Use only the shape needed for the current request. These are concise working formats, not new sources of product, design, or architecture authority.

## Full-project discovery statement

Include this before a sprint plan, recommendation, or decision brief.

```markdown
## Project discovery
- **Commit / branch:** Exact inspected revision and branch.
- **Working tree:** Clean, or relevant changed and untracked paths with ownership when known.
- **Coverage:** Every inventoried project-authored text/source/config/document file read.
- **Allowed exclusions:** `node_modules`, build output, Git internals, binaries inspected structurally, and sensitive files not opened.
- **Evidence gaps:** `None`, or the exact unreadable/changing/uninspected material that prevents a decision.
```

## Sprint brief

```markdown
# <Sprint name>

## Project discovery
Commit, working-tree state, coverage, exclusions, and evidence gaps.

## Outcome
One observable result authorized for this sprint.

## Acceptance evidence
- Observable behavior, validation command result, review, or manual browser proof.

## Scope
- Included ownership areas and behaviors.

## Exclusions
- Adjacent work intentionally not authorized.

## Governing decisions
- Accepted decisions used.
- Proposed decisions or approval blockers.

## Ordered work
| Task | Track | Depends on | Done when | Verification | Ownership |
| --- | --- | --- | --- | --- | --- |

## Risks and assumptions
- Distinguish verified facts from assumptions.

## First unblocked task
- One exact task and its focused verification.
```

## Atomic task card

```markdown
## Work
One concrete change only.

## Track / ownership
One allowed workspace (`src/`, `admin/`, `packages/ui/`, `scripts/`) or document surface.

## Depends on
Exact task identifiers, or `None`.

## Done when
One observable completion condition.

## Verification
The focused command or manual evidence required.

## Decision state
Accepted decision, proposed decision awaiting approval, or `None`.

## Not part of this task
Neighboring work owned by another task.
```

## Project or sprint status

```markdown
## Outcome summary
Current position in one or two sentences.

## Project discovery
Commit, working-tree state, coverage, exclusions, and evidence gaps.

## Verified complete
- Task: completion evidence.

## In progress
- Task: owner/change surface: latest verified evidence.

## In review
- Task: evidence awaiting acceptance.

## Planned
- Next dependency-ordered tasks.

## Blockers and decisions
- Exact blocker, affected tasks, and required owner decision or external change.

## Risks or evidence gaps
- Unrun checks, uncertain assumptions, or divergence from the plan.

## Exact next step
- One unblocked action with ownership and verification.
```

## Pre-ADR decision brief

Use this only to obtain approval before drafting or accepting a durable decision.

```markdown
## Verified baseline
Current code, contract, or authoritative document evidence.

## Project discovery
Commit, working-tree state, coverage, exclusions, and evidence gaps.

## Decision required
One sentence describing the unresolved choice.

## Options
### Option A: <name>
- Consequences relevant to this decision.

### Option B: <name>
- Consequences relevant to this decision.

## Recommendation
Evidence-backed recommendation, or state that evidence does not support one.

## Approval requested
One focused question.
```

## ADR (convenience shape)

The repository has no ADR template yet. Use this shape in `docs/decisions/NNNN-<short-title>.md` only after the owner has agreed to create that directory. If a repository template is added later, it replaces this shape.

```markdown
# NNNN. <Decision title>

- **Status:** Proposed | Accepted | Superseded by NNNN
- **Date:** YYYY-MM-DD
- **Approval evidence:** Who approved, where, and when (required before `Accepted`).

## Context
The verified baseline and the forces behind the decision.

## Decision
What was decided, in plain terms.

## Consequences
Effects on users, security, data, compatibility, cost, operations, and maintenance.

## Alternatives considered
Options not chosen and why.
```

Determine the next number by listing existing ADRs. Never rewrite an accepted ADR; supersede it with a new one.

## Handoff

Populate this in the task description, final report, or agent message. Do not append running session logs to a repository file.

```markdown
## Handoff
- **Branch / commit:** Exact branch and last commit, and whether anything is pushed.
- **Working tree:** Clean, or the changed paths and who owns them.
- **Authorized scope:** What the owner approved, and what is excluded.
- **Decision state:** Accepted decisions and approvals still pending.
- **Completed work:** What is done, with evidence.
- **Command results:** Actual output summary of `npm run build`, `npm run lint`, `npm run build:admin`, `npm run lint:admin`.
- **Unrun checks:** Anything not run, and why (including manual browser checks).
- **Remaining issues:** Known problems, risks, and open questions.
- **Exact next step:** One unblocked action with ownership and verification.
```

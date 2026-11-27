---
name: backup-design-port
description: Fetch, inspect, and faithfully port designs, tiles, and components from the AttendSys GitHub backup repository (origin/backup) into React 19, CSS Modules, and @attendsys/tokens for staging in apps/previewer. Use only when explicitly requested.
---

# AttendSys Backup Design Port

The root `AGENTS.md` and its mandatory decision gate remain authoritative. This
skill authorizes inspection and previewer staging only; it does not authorize an
architecture change, promotion, commit, push, or deployment.

Port components, cards, tiles, and visual patterns from the legacy AttendSys repository backup (`origin/backup` or tag `v1.0.0-nextjs-final`) into the previewer for a possible later promotion to `apps/web` feature slices or `apps/console`, while strictly respecting repository guidelines:
- React 19 + TypeScript.
- Pure CSS Modules (`[Component].module.css`).
- `@attendsys/tokens` exclusively for all visual tokens (colors, spacing, typography, radii, elevation, motion).
- No Next.js imports, no Tailwind utility classes, no third-party UI libraries.
- Mobile-first, fluid responsiveness with `clamp()`, container queries, and `dvh` units.
- Support `:focus-visible` and `prefers-reduced-motion`.

## 1. When to Use

Use this skill **only when explicitly requested** by the user to:
- Inspect or retrieve a component, tile, card, or layout from the backup repository.
- Compare modern tokens against legacy Tailwind classes in the backup.
- Port a legacy component into `apps/previewer` for evaluation and eventual promotion into a target slice of `apps/web` (`apps/web/src/features/<slice>/`) or into `apps/console`.

Do **not** use this skill for greenfield component design or routine styling tasks.

## 2. STRICT ENFORCEMENT: Never Promote Automatically

**CRITICAL RULE — HARD GATE:**
- When porting any component, card, tile, or layout from the backup, you must **ONLY** write to `apps/previewer/src/staging/`.
- **NEVER** edit, create, or overwrite files in `apps/web` or `apps/console` during the porting workflow.
- **NEVER** promote a component into `apps/web` or `apps/console` on your own initiative or in the same step as porting.
- After staging the component and running `check-port.sh`, you must **STOP**. Report that the component is staged in the previewer, give the preview URL (`http://127.0.0.1:5177`), and wait for the user to review the visual results and explicitly command promotion.
- Directly modifying `apps/web` or `apps/console` before the user reviews the staged preview is a strict violation of repository workflow.

## 3. Clarifying Question Flow

When a user's request is ambiguous (for example: *"Can you fetch the session card from the backup?"* or *"Port the attendance tile"*):

1. **Search the backup repository first**:
   Run `.agents/skills/backup-design-port/scripts/backup.sh find <keyword>` or `backup.sh list` to find matching files.
2. **Present candidate components**:
   List the exact paths found (e.g. `src/components/attendance/AttendanceCard.tsx`, `src/components/attendance/SessionTile.tsx`).
3. **Confirm target component and target slice**:
   Ask the user to confirm:
   - Which specific component to port.
   - Which target slice (`workforce`, `org-admin`, `education/student`, `education/lecturer`, `workspace`, `personal`, `auth`) or `apps/console` the component is intended for.
4. If the request is unambiguous (e.g. *"Port src/components/ui/Badge.tsx from backup to the previewer"*), proceed immediately.

## 4. Step-by-Step Porting Workflow

### Step 1: Inspect the Backup Component
Run the backup script to inspect the legacy component and its styling:
```bash
.agents/skills/backup-design-port/scripts/backup.sh show src/components/<path>/<Component>.tsx
```

### Step 2: Review Porting Rules
Consult `references/porting-rules.md` to map legacy Next.js/Tailwind concepts to modern AttendSys standards:
- Strip `'use client'`, `'use server'`, and Next.js routing imports.
- Convert Tailwind utility classes into semantic CSS Module classes.
- Map hardcoded colors and spacing to `@attendsys/tokens`.

### Step 3: Implement in the Previewer Staging Area
Place the ported component and its CSS module into `apps/previewer/src/staging/`:
- `apps/previewer/src/staging/<Component>.tsx`
- `apps/previewer/src/staging/<Component>.module.css`

Register the component in `apps/previewer/src/staging/registry.ts` with mock props (default, loading, empty, and error variants) so it can be viewed in the preview workbench.

### Step 4: Validate Port Cleanliness
Run the port check script to verify zero leftover Next.js imports, Tailwind utility classes, or hardcoded visual values:
```bash
.agents/skills/backup-design-port/scripts/check-port.sh apps/previewer/src/staging/<Component>.tsx
```

Fix any flagged errors or warnings before proceeding.

### Step 5: Preview & Hand Off
1. Ensure the previewer dev server is running (`pnpm dev:previewer` on `http://127.0.0.1:5177`).
2. Verify rendering across themes (`data-theme="light"` / `data-theme="dark"`) and viewport sizes (Phone, Tablet, Desktop) in the iframe previewer.
3. When the user approves the preview, invoke `ui-previewer` to promote the component into the target slice.

---
name: ui-previewer
description: >
  Stage, preview, and promote UI components in the isolated AttendSys previewer
  workbench. Test responsive viewports, themes, and mock states before promotion.
  Explicit-only; use only when the user asks to stage, preview, or promote UI.
---

# AttendSys UI Previewer

The root `AGENTS.md` and its mandatory decision gate remain authoritative. This
skill does not authorize a new shared abstraction, cross-slice dependency,
architecture change, commit, push, or deployment.

The UI Previewer is a dev-only isolated workbench (`apps/previewer`, running on `http://127.0.0.1:5177`) designed for testing new, refactored, or ported components in isolation before adding them to a feature slice in `apps/web/src/features/<slice>/` or to `apps/console`.

The previewer is **opt-in**. By default, agents skip it and build UI directly in the owning slice. Use this skill only when the user explicitly asks to stage, preview, or port a component here; never infer that request from the type of task.

## 1. When to Use

Use this skill **only when explicitly requested** to:
- Stage a newly designed or ported component for visual verification.
- Test responsive behavior across viewport widths inside an isolated iframe.
- Verify light and dark theme token rendering (`data-theme="light"` / `data-theme="dark"`).
- Test component states (default, loading, empty, error) with mock props.
- Promote an approved component from staging into its destination slice.

Do **not** use this skill for backend, database, or non-UI tasks.

## 2. STRICT ENFORCEMENT: The Promotion Hard Gate

**CRITICAL RULE — HARD GATE:**
- Staging and promoting are two completely separate, decoupled phases.
- When tasked with creating, porting, or modifying a component, an agent must **ONLY** perform Step 1 (Stage) and Step 2 (Preview).
- Step 3 (Promote) is a **hard gate**: agents are **STRICTLY PROHIBITED** from copying, moving, or writing staged components into `apps/web` or `apps/console` unless the user explicitly gives promotion authorization in chat (e.g. *"Promote X to Y"* or *"I approve, copy this to admin"*).
- Never assume approval or combine staging and promotion into a single turn. Always stop after staging and provide the preview URL (`http://127.0.0.1:5177`) for the user's review.

## 3. Core Architecture & Isolation Rules

1. **Dev-Only Sandbox**:
   `apps/previewer` has zero backend or Supabase dependencies. All component states are driven purely by mock props.
2. **Iframe-Isolated Viewport**:
   Components render inside a same-origin `<iframe>`. Plain container resizing does not trigger `@media` queries; rendering in an iframe ensures viewport media queries (`@media (min-width: ...)`) and container queries (`@container`) respond accurately.
3. **Strict App Boundary**:
   Applications never import from `apps/previewer`. When a component is approved, it is **promoted** (copied) into its destination (`apps/web/src/features/<slice>/components/` or `apps/console/src/`), and the staging copy in `apps/previewer` is removed.

## 4. Workflow Steps

### Step 1: Stage Component
1. Place the component and its companion CSS module in `apps/previewer/src/staging/`:
   - `apps/previewer/src/staging/<Component>.tsx`
   - `apps/previewer/src/staging/<Component>.module.css`
2. Register the component in `apps/previewer/src/staging/registry.ts`:
   ```ts
   import { MyComponent } from "./MyComponent";

   registerPreview({
     id: "my-component",
     name: "My Component",
     category: "attendance", // or 'layout', 'cards', 'ui', etc.
     component: MyComponent,
     states: {
       default: { title: "Active Session", count: 42 },
       loading: { isLoading: true },
       empty: { items: [] },
       error: { errorMessage: "Failed to load session data" },
     },
   });
   ```

### Step 2: Preview in Workbench
1. Start the previewer dev server:
   ```bash
   pnpm dev:previewer
   ```
2. Open `http://127.0.0.1:5177` (or use browser inspection tool).
3. Verify:
   - **Viewports**: Test Mobile (375px), Mobile Lg (425px), Tablet (768px), and Desktop (1024px) via the previewer controls.
   - **Themes**: Toggle between Light and Dark themes to verify `@attendsys/tokens` contrast and visibility.
   - **States**: Cycle through `default`, `loading`, `empty`, and `error` states.
   - **Interactions & Focus**: Test keyboard navigation, focus rings (`:focus-visible`), and touch targets.

### Step 3: Promote Component
When the user approves the design (e.g. *"Promote StatCard to the lecturer slice"*):
1. Copy `<Component>.tsx` and `<Component>.module.css` from `apps/previewer/src/staging/` to the destination components folder (for example `apps/web/src/features/<slice>/components/`).
2. Verify imports inside `<Component>.tsx` use relative paths to its companion module.
3. Validate destination integrity (`@attendsys/web` or `@attendsys/console`):
   ```bash
   pnpm --filter @attendsys/<target_app> typecheck
   pnpm --filter @attendsys/<target_app> lint
   pnpm --filter @attendsys/<target_app> test
   ```
4. Unregister and remove the staging files from `apps/previewer/src/staging/` so the staging area stays clean.
5. Report the promoted paths, validation command outcomes, and usage instructions to the user.

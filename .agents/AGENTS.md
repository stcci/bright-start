# BrightStart Web — Agent Design & Coding Guidelines

Source of truth for **what to build and how it should look and read**.
Workflow rules (git, branching, security, validation, communication) live in [`CLAUDE.md`](./CLAUDE.md). Read both before writing any code.

These rules apply across the **entire monorepo**:

| Workspace | Path | Purpose |
| --- | --- | --- |
| Public website & gallery | `src/` | Public outreach site, gallery, FAQ, portal login |
| Admin console | `admin/` | Standalone admin app (routed pages inside an Admin Shell) |
| Shared UI library | `packages/ui/` | `@brightstart/ui` — primitives and motion tokens used by both apps |

> This file includes and extends the rules from the root `AGENTS.md`. If the two ever conflict, this file wins.

---

## 1. Design Philosophy

BrightStart is a **grounded, human-centered STEM education initiative** in Ghana's Western Region (Jubilee & TEN Partners, implemented by STCCI). The interface must feel like a credible editorial publication, not a tech demo.

- **Clean and editorial.** Typography and spacing carry the design. Prefer clear hierarchy over decoration.
- **Human and literal.** Real photography, real schools, real numbers. Use concrete, domain-specific imagery and icons.
- **Calm and purposeful.** Motion confirms an action or eases a transition; it never performs.
- **Consistent across surfaces.** The public site and the admin console share one visual language and one component library.

If a design choice makes the product feel like generic "AI product" styling, it is wrong for this project.

---

## 2. Strict Iconography Rule — No AI / Sparkle / Magic Icons

**NEVER use sparkle, four-point star, or magic-wand icons anywhere in this project.** No exceptions.

Forbidden:
- `Sparkles`, `Sparkle`, `Wand`, `Wand2`, `WandSparkles`, `Stars` from `lucide-react` or any other icon library
- Custom SVG four-point stars, glitters, or "AI sparkle" marks
- Sparkle/star Unicode characters in UI labels or badges (`✨`, `✦`, `✧`, `✴`)

Instead:
- Omit the icon when typography or a clean pill badge already communicates the label (e.g. `Key Impact Metric`, impact count badges).
- When an icon genuinely adds clarity, use a concrete, literal icon (`Building2`, `MapPin`, `BookOpen`, `Quote`, `Tag`, `Settings2`, `Eye`, `EyeOff`) or an official brand asset (`/logo.PNG`).
- Icons come from `lucide-react` (shadcn `iconLibrary: lucide`). Do not introduce another icon library.

Before finishing any change, search the diff for forbidden icon names and characters.

---

## 3. Visual Language

### 3.1 Brand palette

| Role | Hex |
| --- | --- |
| Royal Blue (primary) | `#28458b` |
| Amber (accent) | `#e58d0b` / `#f08a18` |
| STCCI Green | `#0e6b40` |
| Deep Navy (text / overlay) | `#17243a` |
| Destructive / Alert Red | `#cc2222` |

The full primitive and semantic scale (blue 50-900, amber, gray, status) is defined in `src/styles/tokens.ts` and mirrored as `--color-bs-*` theme variables in `src/index.css`. **Use the tokens/theme variables; do not invent new hex values.** If a needed color is missing, add it to the token files rather than hard-coding it in a component.

`tokens.ts` also contains a separate TEN partner green (`ten.green`, `#1a5e2a`). It is a partner color, not the STCCI green above. Do not swap one for the other.

### 3.2 Typography

- **Headings and UI text:** Plus Jakarta Sans (`--font-heading`, `--font-sans`).
- **Editorial accents** (pull quotes, story titles, hero emphasis): Fraunces (`--font-editorial`). Use sparingly.
- Fonts are loaded in each app's `index.html`. Always give a system fallback and never add another typeface without approval.

### 3.3 Shape, spacing and surfaces

- Rounded, soft surfaces. The most common card radii in the codebase are `rounded-[20px]` to `rounded-[24px]` (22px is dominant); small controls use `6px`. Match neighbouring components instead of choosing a new radius.
- Use the Tailwind spacing scale; the Figma spacing tokens are in `tokens.ts`.
- Text on Royal Blue or Navy surfaces must meet WCAG AA contrast.

### 3.4 Motion

All motion comes from the shared tokens in `packages/ui/src/styles/tokens.css`:

- Durations: `--bs-duration-instant` (90ms), `fast` (150ms), `base` (220ms), `slow` (320ms).
- Easings: `--bs-ease-standard`, `--bs-ease-out`, `--bs-ease-in`.
- Reuse the existing classes (`bs-page-enter`, `bs-popover-*`, `bs-surface-enter`, `bs-sheet-enter`, `bs-tactile`, `bs-accordion-body`, `bs-shimmer-layer`) before writing new keyframes.
- Animate explicit properties (`transform`, `opacity`, colors), never `transition: all`.
- Every new animation must have a `prefers-reduced-motion: reduce` fallback.
- Interactive elements get a visible `:focus-visible` ring (`bs-tactile` provides one in Royal Blue).
- Images load behind a shimmer skeleton (`ShimmerImage`), not a blank box or a spinner.

---

## 4. UI & Product Consistency

### 4.1 Unified terminology (user-facing text)

- Use **`Public`** and **`Private`** across all admin modules (Media Library, Impact Stories, Categories, topbar filters). Never `Published` or `Draft` in labels or filters.
- Use **`Categorize` / `Categorized` / `Uncategorized`** across all admin modules (stat cards, badges, filters, bulk actions, placeholders such as `Leave uncategorized`). Never mix in `Tag` / `Tagged` / `Untagged` / `Tagging`.
- Keep wording plain and human. No marketing jargon, no AI-flavoured copy.

### 4.2 Forms and floating right-hand cards

- **Derive District from Partner School.** Never add a separate manual District dropdown beside Partner School. Group Partner Schools by district and show the derived district as a compact `MapPin` pill next to the `Partner School` label.
- **Visibility placement.** In floating right-hand cards (`Batch Defaults`, `Story Details`, `Story Info`), place Visibility (`Public` / `Private`) below the card title/subtitle divider as a full-width two-column segmented control.
- Right-hand cards are collapsible with a self-explanatory `Settings2` toggle labelled `Batch Defaults` / `Hide Defaults` or `Story Info` / `Hide Info`.

### 4.3 Admin shell

- Creation, upload and detail workflows are **independent routed pages inside the Admin Shell**: sidebar visible, clean top bar.
- New admin modules are registered in `admin/src/modules/registry.ts`, the single source of truth for sidebar navigation, routing, topbar metadata and Coming Soon specs. Do not hard-code navigation elsewhere.

### 4.4 Shared components (`@brightstart/ui`)

Reuse before building: `SelectDropdown`, `SmartPopover`, `NoticeCallout`, `SplitTabOverlay`, `SearchTopbarShell`, `SidebarToggleIcon`, `AutoHideScrollArea`, `ShimmerImage`.

- Never use a raw `<select>` or write a one-off popover or overlay when a shared primitive exists.
- If both apps need a new primitive, add it to `packages/ui/src/`, export it from `packages/ui/src/index.ts`, and consume it from there.
- `src/components/ui/` holds shadcn (`base-nova`, `@base-ui/react`) components for the public site. Add new ones with the shadcn CLI conventions in `components.json`.

---

## 5. Coding Standards

### 5.1 Stack

React 19, TypeScript, Vite, Tailwind CSS v4 (via `@tailwindcss/vite`), shadcn `base-nova`, `lucide-react`, Oxlint. The admin app adds `react-router-dom` v7. Deployment is on Vercel (`vercel.json` rewrites everything to `index.html`).

### 5.2 TypeScript

The tsconfig enables `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`, `erasableSyntaxOnly` and `noFallthroughCasesInSwitch`. In practice:

- Use `import type { ... }` (or inline `type`) for type-only imports.
- No `enum`, no `namespace`, no constructor parameter properties. Use union types and `as const` objects.
- No unused variables or parameters; delete them instead of prefixing with `_`.
- Do not use `any`. Prefer precise types, `unknown` plus narrowing, or generics.
- Use the `@/` alias for imports inside `src/` and `admin/src/`.

### 5.3 React

- Function components and hooks only. Obey `react/rules-of-hooks` (error) and `react/only-export-components` (warn): component files export components; move constants and helpers to their own modules.
- Keep data and mock content in `*Data.ts` files (`galleryData.ts`, `galleryStoriesData.ts`, `src/data/brightstart.ts`), not inline in components.
- Keep components focused. Extract a shared piece when two places need it.
- Accessibility is required: semantic elements, labels for inputs, `alt` text on meaningful images, keyboard-reachable controls, visible focus.

### 5.4 Styling

- Tailwind utility classes with theme tokens. Use `cn()` from `@/lib/utils` to merge conditional classes.
- Component variants use `class-variance-authority`.
- Shared motion and surface utilities live in `@brightstart/ui/tokens.css`; do not duplicate them per app.

### 5.5 Data and API

- Admin requests go through `apiFetch` / `api` in `admin/src/api.ts` (credentials included, 401 redirects to `/login`, errors thrown as `ApiError`). Do not call `fetch` directly in admin components.
- The backend is not connected yet. The prototype uses a preview sign-in fallback and a local gallery sync bridge (`scripts/viteLocalGalleryBridge.ts`, `localGallerySync.ts`). Keep new features working in this mode and isolate backend calls behind `api.ts` so the swap is small.
- Image delivery and caching follow `docs/image-caching-plan.md`.

### 5.6 Domain terminology warning (legacy backend)

The legacy PHP/MySQL system inverts two terms: the DB table `modules` is shown as **Courses** in the UI, and the table `courses` is shown as **Modules** (see `PROJECT_ANALYSIS_AND_SPECIFICATION.md` §4.3). When building anything that touches LMS data, use UI terms in the interface and name database-facing types explicitly so the two are never confused.

---

## 6. Definition of Done

A change is done only when:

1. It follows sections 2-5 above (especially icons, terminology and shared components).
2. `npm run build && npm run lint && npm run build:admin && npm run lint:admin` passes cleanly.
3. It looks correct at mobile, tablet and desktop widths, with keyboard navigation and reduced-motion in mind.
4. It follows the workflow in `CLAUDE.md`.

# AttendSys Design Porting Rules

Reference rules for porting UI components, cards, tiles, and layouts from the legacy Next.js backup repository (`origin/backup`) into modern AttendSys architecture.

---

## 1. Core Architecture Principles

1. **Vite + React 19 SPA**:
   - Strip all Next.js directives (`'use client'`, `'use server'`).
   - Remove Next.js server components, server actions, and route handlers.
   - Component logic must be purely client-side React with hooks.

2. **Framework Replacements**:
   - `next/link`: Replace with `import { Link } from "react-router-dom"`.
   - `next/navigation` (`useRouter`): Replace with `import { useNavigate } from "react-router-dom"`.
   - `next/navigation` (`usePathname`): Replace with `import { useLocation } from "react-router-dom"`.
   - `next/image`: Replace with standard semantic `<img loading="lazy" />` styled with CSS aspect-ratio and object-fit.
   - `next/font`: Removed. Typography is provided globally via `--font-heading`, `--font-body`, and `--font-mono`.

3. **Portal Isolation**:
   - Each portal SPA owns its components. No portal imports components from another portal.
   - Staging happens in `apps/previewer/src/staging/` before an explicitly
     approved promotion into the owning `apps/web/src/features/<slice>/components/`
     directory or `apps/console/src/`.

---

## 2. Styling Rules (Tailwind to CSS Modules + Tokens)

1. **CSS Modules Only**:
   - Every ported component must have a companion `ComponentName.module.css`.
   - Import styles as `import styles from "./ComponentName.module.css"`.
   - Apply classes as `className={styles.container}` or `className={`${styles.base} ${isActive ? styles.active : ""}`}`.

2. **No Hardcoded Visual Values**:
   - Never use raw hex colors (`#ffffff`, `#1f2937`), `rgb(...)`, or `hsl(...)`.
   - Never use hardcoded pixel values for padding, margin, border-radius, or font sizes.
   - Use tokens from `@attendsys/tokens` (`core.css` and `semantic.css`):
     - Backgrounds: `var(--color-surface)`, `var(--color-surface-muted)`, `var(--color-canvas)`.
     - Text: `var(--color-text)`, `var(--color-text-muted)`, `var(--color-text-subtle)`.
     - Borders: `var(--color-border)`, `var(--color-border-strong)`.
     - Actions & Status: `var(--color-action)`, `var(--color-action-hover)`, `var(--color-success)`, `var(--color-warning)`, `var(--color-danger)`.
     - Spacing: `var(--space-1)` (0.25rem) through `var(--space-16)` (4rem).
     - Radii: `var(--radius-sm)` through `var(--radius-2xl)`, `var(--radius-full)`.
     - Shadows: `var(--shadow-card)`.
     - Transitions: `var(--duration-fast)` (150ms), `var(--ease-standard)`.

3. **Tailwind Class Conversion Cheat Sheet**:
   | Legacy Tailwind Class | CSS Module Property & Token |
   |---|---|
   | `bg-white` / `bg-slate-50` | `background: var(--color-surface);` / `background: var(--color-canvas);` |
   | `text-gray-900` | `color: var(--color-text);` |
   | `text-gray-500` / `text-gray-600` | `color: var(--color-text-muted);` |
   | `border border-gray-200` | `border: 1px solid var(--color-border);` |
   | `rounded-xl` | `border-radius: var(--radius-xl);` |
   | `p-4` / `p-6` | `padding: var(--space-4);` / `padding: var(--space-6);` |
   | `gap-3` / `gap-4` | `gap: var(--space-3);` / `gap: var(--space-4);` |
   | `shadow-sm` / `shadow-md` | `box-shadow: var(--shadow-card);` |
   | `text-sm font-semibold` | `font-size: var(--text-sm); font-weight: var(--font-semibold);` |
   | `font-mono` | `font-family: var(--font-mono);` |

---

## 3. Responsiveness, Mobile-First, and Accessibility

1. **Mobile-First Layout**:
   - Write base styles for mobile viewports (minimum 20rem / 320px).
   - Use breakpoint tokens for media queries:
     - `@media (min-width: 30rem)` (480px - small tablet / landscape)
     - `@media (min-width: 48rem)` (768px - tablet / compact desktop)
     - `@media (min-width: 64rem)` (1024px - desktop)
   - Use container queries (`container-type: inline-size`, `@container (min-width: ...)`) for cards and tiles so they adapt to whatever column width they inhabit.

2. **Viewport Units & Safe Areas**:
   - Use `dvh` (dynamic viewport height) instead of `vh` to prevent layout jumps on mobile browser bars.
   - Support safe-area insets (`env(safe-area-inset-top)`, `env(safe-area-inset-bottom)`) for sticky bars and action buttons.

3. **Accessibility & Reduced Motion**:
   - Always include `:focus-visible` styling:
     ```css
     .element:focus-visible {
       outline: var(--focus-width) solid var(--color-focus);
       outline-offset: var(--space-1);
     }
     ```
   - Always support reduced motion:
     ```css
     @media (prefers-reduced-motion: reduce) {
       .element {
         transition: none !important;
         animation: none !important;
       }
     }
     ```
   - Retain semantic HTML (`<button>`, `<section>`, `<article>`, `<h1>`-`<h6>`) and ARIA roles/labels.

---

## 4. Verification Workflow

1. Use `.agents/skills/backup-design-port/scripts/backup.sh show <path>` to read the original file.
2. Port the component into `apps/previewer/src/staging/ComponentName.tsx` and `ComponentName.module.css`.
3. Run `.agents/skills/backup-design-port/scripts/check-port.sh apps/previewer/src/staging/ComponentName.tsx`.
4. Preview in `apps/previewer` (http://127.0.0.1:5177).
5. When approved, use `ui-previewer` to promote the component into the target portal SPA.

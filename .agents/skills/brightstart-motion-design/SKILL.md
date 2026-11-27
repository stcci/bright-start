---
name: brightstart-motion-design
description: Mandatory for all UI design, component creation, motion, interactive state styling (hover, active, focus, loading, skeleton, transitions, micro-interactions), and uploaded UI mockups across BrightStart (public site, admin console, shared UI). Enforces token-driven motion, tactile responsiveness, accessibility, and performance.
---

# BrightStart Motion Design

Apply a coherent, task-focused motion language across the public site (`src/`),
the admin console (`admin/`), and the shared library (`packages/ui/`) while
preserving React 19, strict TypeScript, Tailwind CSS v4, and the shared
`@brightstart/ui` tokens. `.agents/AGENTS.md` and `.agents/CLAUDE.md` remain
authoritative for design rules, scope, workflow, validation, and Git.

## Mandatory Execution & Trigger Policy

- **MANDATORY INVOCATION**: Follow this skill whenever performing ANY visual, component, or interaction design work in BrightStart:
  - Creating, modifying, or reviewing UI components, layouts, or pages.
  - Designing animations, transitions, skeletons, or micro-interactions.
  - Implementing interactive states for controls and surfaces: default, hover, focus-visible, active/pressed (under 100ms tactile feedback), loading, skeleton, disabled, error, success, exit, and entrance.
  - Translating uploaded UI designs, wireframes, screenshots, or mockups.
- **NEVER OUTPUT STATIC STYLING ALONE**: Every interactive element, control, button, card, modal, or status surface needs token-driven transitions, a tactile response, and accessible focus. Controls without hover, active, and focus-visible states fall below BrightStart quality standards.
- **READ THE MOTION LANGUAGE SPEC**: Always read [references/motion-language.md](references/motion-language.md) before implementing UI or motion.
- **Design rules still apply**: motion never overrides `AGENTS.md`. In particular, no sparkle, glitter, star, or magic-wand effects or icons, even as animation.

## Start with the interaction

- Inspect the affected surface's route, component, and styles, and any existing reduced-motion handling, before changing anything. Search `packages/ui` and the app's own components for an existing primitive, overlay, skeleton, or reveal before building one.
- Identify what the motion communicates: navigation progress, state change, spatial continuity, direct manipulation, upload or save feedback, or loading. Do not animate solely for decoration.
- Use the `--bs-duration-*` and `--bs-ease-*` tokens and the `bs-*` utility classes from `packages/ui/src/styles/tokens.css`. Do not hardcode durations or easings.
- Respect workspace boundaries. Reusable stateless primitives belong in `packages/ui` and must be exported from `packages/ui/src/index.ts`; app-specific components stay in `src/` or `admin/`. Changing `tokens.css` or a shared primitive affects both apps, so call it out in your report.

## Use the smallest reusable implementation

- Prefer the existing tokens and `bs-*` classes over page-specific inline styles or duplicate keyframes. Add a new token or class to `tokens.css` only when both apps (or several components) need it.
- Reuse existing pieces where they fit: `ShimmerImage` and `bs-shimmer-layer` for image loading, `SmartPopover` and `SplitTabOverlay` for overlays, `AutoHideScrollArea` for scroll surfaces, and `ScrollReveal` on the public site.
- Use CSS for deterministic transitions and keyframes. Use React state or imperative animation only for user gestures, measured layouts, visibility, timers, or route state.
- Keep initial content visible and usable before data loads. Motion must enhance loading and interaction, not gate them.
- Do not add an animation library unless the requested choreography cannot be maintained with CSS and React. Explain the need and get approval first. `tw-animate-css` is already installed for shadcn components; prefer it or plain CSS.
- For `@base-ui/react` and shadcn components (dialogs, menus, selects, popovers), animate through the component's state attributes in CSS (check the component's docs for the exact attribute names, such as open/closed and starting/ending-style attributes) instead of JavaScript animation, and keep built-in focus and keyboard behavior intact.

Read [references/motion-language.md](references/motion-language.md) before creating or materially changing motion.

## Protect accessibility and product behavior

- Honor `prefers-reduced-motion`. `tokens.css` already has a reduced-motion block that covers the existing `bs-*` classes, so using them inherits it. Any new keyframes, transitions, or JavaScript timers outside those classes must ship with their own `@media (prefers-reduced-motion: reduce)` override.
- Preserve keyboard operation, visible focus, semantic state, focus return, scroll locking, and Escape/backdrop behavior in dialogs, drawers, popovers, and the gallery viewer.
- Do not use motion as the only indicator of upload progress, validation, loading, save status, or `Public`/`Private` visibility. Pair it with text, an icon, or color that still reads when motion is reduced.
- Never introduce flashing, scroll hijacking, delayed navigation, or motion that interferes with the gallery viewer, the before/after slider, or upload flows.

## Protect performance

- Prefer `transform` and `opacity`; avoid layout animation and large repaints, especially in the masonry grid and large galleries.
- Use `requestAnimationFrame` only for frame-driven gestures, cancel it on cleanup, and avoid a React render for every pointer frame.
- Tap-to-visible-response must stay under 100ms (`--bs-duration-instant` is 90ms). Motion must never delay the first response to input or add a motion library to the initial bundle.
- Check the mobile layout: safe areas, touch scrolling, and slow networks. Size sheets and fixed bars with `dvh` units and safe-area insets.
- Apply `will-change` only while an element is likely to animate.

## Verify

Run the full validation from `CLAUDE.md` section 5:
`npm run build && npm run lint && npm run build:admin && npm run lint:admin`.
No automated test or browser suite is configured, so verify motion manually and say so: desktop and mobile widths, keyboard navigation, reduced-motion mode, overlay focus and scroll behavior, and slow-network or failed-request states when affected. If you could not view the UI in a browser, say so instead of claiming it works.

Report the behavior added, tokens and classes reused or added, accessibility behavior, what was checked manually versus by command, and any remaining performance limitation.

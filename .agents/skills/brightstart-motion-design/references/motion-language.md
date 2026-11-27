# BrightStart Motion Language

Use these values as defaults, not as a reason to animate every eligible element. BrightStart motion should feel immediate, calm, trustworthy, and editorial. It supports the content (schools, students, stories) and never competes with it.

## Existing tokens and utilities

Source: `packages/ui/src/styles/tokens.css`, imported by both apps through `@brightstart/ui/tokens.css`.

| Role | Token | Value |
| --- | --- | ---: |
| Instant press response | `--bs-duration-instant` | 90ms |
| Small state feedback | `--bs-duration-fast` | 150ms |
| Standard control transition | `--bs-duration-base` | 220ms |
| Overlay and larger transition | `--bs-duration-slow` | 320ms |
| Standard easing | `--bs-ease-standard` | `cubic-bezier(0.4, 0, 0.2, 1)` |
| Entrance or settling easing | `--bs-ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` |
| Exit easing | `--bs-ease-in` | `cubic-bezier(0.4, 0, 1, 1)` |

Ready-made classes (reuse before writing new keyframes):

| Class | Use |
| --- | --- |
| `bs-tactile` | Buttons, cards, and clickable surfaces: explicit property transitions, press scale (0.975), and a Royal Blue `:focus-visible` ring |
| `bs-page-enter` | One short entrance for a page or major container |
| `bs-popover-down` / `-up` / `-right` / `-left` and `-down-exit` / `-up-exit` | Popovers and dropdowns (used by `SmartPopover`) |
| `bs-overlay-enter`, `bs-surface-enter`, `bs-sheet-enter`, `bs-responsive-sheet` | Backdrops, dialog surfaces, and sheets (sheet on mobile, surface on `md+`) |
| `bs-accordion-body` | Smooth CSS grid-rows accordion (FAQ and similar) |
| `bs-shimmer-layer` | Image loading shimmer (used by `ShimmerImage`) |
| `bs-sidebar-scroll`, `bs-scrollbar-hidden` | Branded thin scrollbar and hidden native scrollbar |

Colors come from the brand tokens (`--color-bs-*` in `src/index.css`, `src/styles/tokens.ts`), never new hex values.

Avoid `transition: all`; name the properties that convey the state change. Longer motion needs a concrete interaction reason.

## Interaction patterns

### Controls, cards, and state matrix

Every interactive control, button, clickable card, or input must implement the full matrix:

| State | Selector / attribute | Behavior and tokens |
| --- | --- | --- |
| **Default** | `:enabled`, resting | Stable resting geometry and color. |
| **Hover** | `:hover:not(:disabled)` | Subtle shift or elevation (1-2px, scale 1.01-1.02) and a background tint, with `transition` on named properties using `--bs-duration-fast` and `--bs-ease-standard`. |
| **Focus-visible** | `:focus-visible` | Distinct, non-intrusive ring. `bs-tactile` provides a 2px Royal Blue (`#28458b`) outline with 2px offset. |
| **Active / pressed** | `:active:not(:disabled)` | Immediate feedback under 100ms (`bs-tactile` scales to 0.975 over `--bs-duration-instant`). |
| **Disabled** | `:disabled`, `[aria-disabled="true"]` | `opacity: 0.5`, `cursor: not-allowed`, motion and pointer interaction suppressed. |
| **Loading / busy** | `[aria-busy="true"]`, skeleton | Shimmer or a restrained spinner; layout stays dimensionally stable (no layout shift). |

- Confirm taps immediately through color, opacity, or a small scale/translation response.
- Keep hover translation within 2-4px and mirror hover affordances with `:focus-visible`.
- Do not move controls after activation in a way that encourages double submission.

### Uploaded UI and mockups

When a UI design, screenshot, wireframe, or mockup is uploaded or referenced:
- **Do not output static-only styling.** Implement the interactive states (hover, active, focus, loading, error) at the same time.
- Map colors, radii, and spacing to the BrightStart tokens and the radii already used by neighbouring components (`AGENTS.md` section 3).
- Check the mockup against the design rules: no sparkle or star icons, `Public`/`Private` and `Categorize` wording, shared `@brightstart/ui` components in place of one-off controls.
- Add reduced-motion handling for anything animated outside the `bs-*` classes.

### Navigation and loading

- Reuse the existing patterns: `ShimmerImage` for images, shimmer skeletons for loading media and cards, and the splash screen only where it already exists. Do not add a competing spinner or page fade.
- Loading motion must not imply completion. Keep accurate busy, success, failure, and retry states.
- Skeletons should stabilize layout; they must not cause layout shift or hide usable cached content.
- Prefer skeletons to spinners for loading content. Reserve spinners for short, active work such as a submit or upload.

### Dialogs, drawers, popovers, and sheets

- Backdrops fade (`bs-overlay-enter`) while the surface enters from its spatial origin (`bs-surface-enter`, `bs-sheet-enter`, or the directional `bs-popover-*`).
- Keep opening and closing symmetric enough to preserve spatial continuity (the `-exit` popover classes exist for this).
- Gesture-driven sheets must track touch directly, resist overscroll, preserve inner scrolling, and settle predictably.
- Focus movement, scroll locking, dismissal, and cleanup are part of the interaction, not follow-up work.
- Size sheets with `dvh` and safe-area insets. For the admin floating right-hand cards (`Batch Defaults`, `Story Info`), keep the collapse and expand symmetric and keep content from jumping when the card toggles.

### Gallery and media

- The masonry grid, viewer modal, and before/after slider handle many large images. Animate `transform` and `opacity` only, and avoid effects that force layout or repaint of the whole grid.
- The before/after slider must track the pointer directly, with no easing lag on drag.
- Show `ShimmerImage` while images load, then fade the image in; never show a blank box.

### Live and status indicators

- Use restrained pulses only where they communicate genuinely changing state (for example an upload in progress).
- Pair motion with text, an icon, or color that remains understandable when motion is reduced.
- Spinners indicate active work only; stop them promptly on success, failure, cancellation, or unmount.

### Page and section entrances

- Prefer one short entrance for the container or a small related group (`bs-page-enter`, `ScrollReveal`), not independent animation on every row.
- Do not replay ordinary entrances on routine rerenders, filters, or search updates.
- Keep headings, stat figures, and form fields stable while users read or type.

## Reduced motion and lifecycle

`tokens.css` ends with a `prefers-reduced-motion: reduce` block that replaces the `bs-*` animations with a short fade and removes transitions, shimmer sweep, and press scaling. Using the existing classes inherits it. For anything outside them, add an `@media (prefers-reduced-motion: reduce)` override that removes spatial travel and continuous pulsing while preserving state feedback. If you add a new `bs-*` class, add it to that block in the same change. Imperative animation must check the media query, react to preference changes when long-lived, and clean up timers, intervals, animation frames, observers, and listeners.

## Review questions

1. What state or relationship does this motion clarify?
2. Does it reuse a `--bs-*` token or an existing `bs-*` class or shared component?
3. Is the outcome understandable without motion?
4. Does it preserve focus, scrolling, touch, and safe-area behavior?
5. Does it stay smooth with a full gallery on a mid-range phone and a slow connection?
6. Does it respect the design rules (no sparkle effects, brand tokens only)?

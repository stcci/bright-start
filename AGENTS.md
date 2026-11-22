# BrightStart Web Monorepo — Agent Guidelines

These rules apply across the **entire repository**:
- Public Website & Gallery (`src/`)
- Standalone Admin Console (`admin/`)
- Shared UI Library (`packages/ui/`)

---

## 1. Strict Iconography Rule — No AI / Sparkle / Magic Icons

**NEVER use sparkle, four-point star, or magic-wand icons anywhere in this project.**

This includes (without exception):
- `Sparkles`, `Sparkle`, `Wand`, `Wand2`, `WandSparkles`, `Stars` from `lucide-react` or any other icon library
- Custom SVG four-point stars, glitters, or "AI sparkle" marks
- Sparkle/star Unicode characters in UI labels or badges (`✨`, `✦`, `✧`, `✴`)

**Why:** BrightStart is a grounded, human-centered STEM education initiative. Sparkle/magic icons read as generic AI clichés and undermine the clean editorial tone of the website, gallery, and admin portal.

**Instead:**
- Omit decorative icons when clear typography or a clean pill badge already communicates the label (e.g., `Key Impact Metric`, impact count badges).
- When an icon genuinely adds clarity, use concrete, literal, domain-specific icons (e.g., `Building2`, `MapPin`, `BookOpen`, `Quote`, `Tag`, `Settings2`, `Eye`, `EyeOff`) or official BrightStart brand assets (`/logo.PNG`).

---

## 2. UI & Product Consistency

### Unified Visibility & Category Terminology
- Always use **`Public`** and **`Private`** across all admin modules (Media Library, Impact Stories, Categories, Topbar filters). Do **not** use `Published` or `Draft` in user-facing UI labels or filters.
- Always use **`Categorize` / `Categorized` / `Uncategorized`** across all admin modules (stat cards, badges, filters, bulk actions, and dropdown placeholders such as `Leave uncategorized`). Do **not** mix `Tag` / `Tagged` / `Untagged` / `Tagging` with Categories in user-facing UI labels.

### Forms & Floating Right-Hand Cards
- **Derive District from Partner School:** Never add a separate manual District dropdown alongside Partner School in creation/edit forms. Group Partner Schools by district and derive the district automatically (displaying it as a compact `MapPin` pill next to the `Partner School` label).
- **Visibility Placement:** Inside floating right-hand cards (`Batch Defaults`, `Story Details`, `Story Info`), place **Visibility (`Public` / `Private`)** below the card title/subtitle divider as a full-width two-column segmented control.

### Brand Palette
- **Royal Blue:** `#28458b`
- **Amber:** `#e58d0b` / `#f08a18`
- **STCCI Green:** `#0e6b40`
- **Deep Navy:** `#17243a`
- **Destructive / Alert Red:** `#cc2222`

### Shared Components (`@brightstart/ui`)
- Reuse shared primitives from `packages/ui` (`SelectDropdown`, `SmartPopover`, `NoticeCallout`, `SplitTabOverlay`, `SearchTopbarShell`, `SidebarToggleIcon`) instead of building one-off raw `<select>` controls or duplicate overlays.
- Dedicated creation, upload, and detail workflows in `admin/` live as independent routed pages **inside the Admin Shell** (sidebar visible, clean top bar, collapsible floating right-hand card with self-explanatory `Settings2` toggle labels such as `Batch Defaults` / `Hide Defaults` or `Story Info` / `Hide Info`).

---

## 3. Verification Before Finishing

Always verify both workspaces build and pass lint cleanly after code changes:

```bash
npm run build && npm run lint && npm run build:admin && npm run lint:admin
```

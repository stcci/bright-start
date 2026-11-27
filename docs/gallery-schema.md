# BrightStart Gallery Schema

**Status:** Agreed design; not a migration or SQL specification  
**Recorded:** 2026-11-27

This document defines the `gallery` schema for BrightStart's PostgreSQL database. It covers uploaded gallery media (`media_assets`), unified categories (`categories`, `media_category_links`), Before & After impact stories (`impact_stories`, `story_photos`), and the system category seed plan.

For directory tables (`schools`, `districts`), see [`docs/directory-schema.md`](./directory-schema.md).  
For identity users (`identity.users`) and profile-media separation, see [`docs/identity-model.md`](./identity-model.md) and [`docs/image-caching-plan.md`](./image-caching-plan.md).

---

## Image storage convention

All image and video references use **object keys** — the path of the asset within the public R2 bucket, e.g. `gallery/schools/ahanta-west-1.webp`. The CDN delivery base URL is kept in application config; no full delivery URLs are stored in PostgreSQL.

Object-key columns are `varchar(120)` and nullable where optional.

> **Profile-media separation:** Profile images (`identity.users.avatar_media_asset_id`) are stored in a separate profile-media table and private R2 bucket. Do not insert user avatars into `gallery.media_assets`.

---

## `gallery.media_assets`

One row per uploaded gallery photo or video.

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | Generated with `uuidv7()`. |
| `school_id` | `uuid` | FK → `directory.schools.id`, nullable, ON DELETE RESTRICT | Assigned partner school. Nullable for cross-school or workshop uploads. |
| `title` | `text` | nullable; when present, trimmed, at most 120 chars | Omitted when the admin leaves the title blank (`hasTitle` in prototype). |
| `caption` | `text` | nullable; at most 500 chars | Per-asset caption shown in the lightbox. |
| `media_type` | `varchar(5)` | NOT NULL; CHECK `IN ('image', 'video')` | |
| `object_key` | `varchar(120)` | NOT NULL, UNIQUE | R2 object key for the original file. |
| `thumbnail_key` | `varchar(120)` | nullable | R2 object key for a generated thumbnail or video poster frame. |
| `duration_seconds` | `integer` | nullable | Videos only. |
| `file_size_bytes` | `bigint` | NOT NULL | Actual upload size; used to compute live storage totals. |
| `visibility` | `varchar(7)` | NOT NULL, DEFAULT `'private'`; CHECK `IN ('public', 'private')` | `public` = visible in the public gallery. |
| `uploaded_by` | `uuid` | FK → `identity.users.id`, nullable, ON DELETE SET NULL | User who uploaded the asset; `NULL` if the user is later deleted. |
| `uploaded_at` | `date` | NOT NULL | Display/filter date shown on the gallery card (admin-editable for backdated uploads). |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT `now()` | Actual row creation timestamp. |
| `updated_at` | `timestamptz` | NOT NULL, DEFAULT `now()` | Maintained by application logic or trigger. |

### Indexes

| Name | Definition | Purpose |
| --- | --- | --- |
| `media_assets_school_idx` | `INDEX (school_id)` | Filtering media by partner school. |
| `media_assets_visibility_idx` | `INDEX (visibility)` | Public gallery queries filter by `visibility = 'public'`. |
| `media_assets_uploaded_at_idx` | `INDEX (uploaded_at DESC)` | Default newest-first sort. |

---

## `gallery.categories`

Unified category table for both Media Library (`scope = 'gallery'`) and Impact Stories (`scope = 'stories'`).

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | Generated with `uuidv7()`. |
| `scope` | `varchar(10)` | NOT NULL; CHECK `IN ('gallery', 'stories')` | Separates Media Library categories from Impact Story categories. |
| `name` | `text` | NOT NULL; trimmed, at most 60 chars | Display name. |
| `slug` | `varchar(80)` | NOT NULL | URL-safe identifier derived from name on creation; never changed. Used for filter URLs (`/gallery?category=...`) and stable system-category lookups. |
| `accent_color` | `char(7)` | NOT NULL; CHECK `~'^#[0-9a-f]{6}$'` | Lowercase hex matching `tokens.ts`. |
| `visibility` | `varchar(7)` | NOT NULL, DEFAULT `'public'`; CHECK `IN ('public', 'private')` | |
| `is_system` | `boolean` | NOT NULL, DEFAULT `false` | `true` for the three seeded BrightStart pillar categories. The API must reject delete and rename requests on system rows. |
| `sort_order` | `integer` | NOT NULL, DEFAULT `0` | Controls listing order within a scope. |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT `now()` | Creation timestamp. |
| `updated_at` | `timestamptz` | NOT NULL, DEFAULT `now()` | Maintained by application logic or trigger. |

### Table constraints

| Name | Definition | Purpose |
| --- | --- | --- |
| `categories_scope_name_uq` | `UNIQUE (scope, name)` | Prevents duplicate category names within the same scope while allowing matching names across scopes (e.g. system pillars). |
| `categories_scope_slug_uq` | `UNIQUE (scope, slug)` | Unique URL slug per scope. |

> **Scope integrity:** The API must enforce that `media_category_links` only references categories with `scope = 'gallery'`, and `impact_stories.category_id` only references categories with `scope = 'stories'`.

---

## `gallery.media_category_links`

Many-to-many join between `media_assets` and `categories` (`scope = 'gallery'`).

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `asset_id` | `uuid` | FK → `gallery.media_assets.id`, NOT NULL, ON DELETE CASCADE | |
| `category_id` | `uuid` | FK → `gallery.categories.id`, NOT NULL, ON DELETE CASCADE | |
| `is_primary` | `boolean` | NOT NULL, DEFAULT `false` | Marks the designated primary category for badge display. |
| `linked_at` | `timestamptz` | NOT NULL, DEFAULT `now()` | |

### Constraints and indexes

| Name | Definition | Purpose |
| --- | --- | --- |
| `media_category_links_pk` | `PRIMARY KEY (asset_id, category_id)` | Prevents duplicate links. |
| `media_category_links_primary_uq` | `UNIQUE (asset_id) WHERE is_primary = true` | Enforces at most one primary category per media asset. |

---

## `gallery.impact_stories`

One row per Before & After impact story.

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | Generated with `uuidv7()`. |
| `school_id` | `uuid` | FK → `directory.schools.id`, nullable, ON DELETE RESTRICT | Partner school featured in the story. Nullable for cross-school stories. |
| `category_id` | `uuid` | FK → `gallery.categories.id`, nullable, ON DELETE SET NULL | Single story category (`scope = 'stories'`); `NULL` when uncategorized. |
| `title` | `text` | NOT NULL; trimmed, at most 150 chars | Story headline. |
| `before_date_label` | `varchar(40)` | NOT NULL | Human-readable baseline label, e.g. `Early 2024`, `2024 Baseline`. |
| `after_date_label` | `varchar(40)` | NOT NULL | Human-readable outcome label, e.g. `2025`, `2026`. |
| `before_summary` | `text` | NOT NULL | One-sentence before summary. |
| `after_summary` | `text` | NOT NULL | One-sentence after summary. |
| `before_story` | `text` | NOT NULL | Full narrative before intervention. |
| `intervention` | `text` | NOT NULL | What BrightStart delivered. |
| `after_story` | `text` | NOT NULL | Full narrative after intervention. |
| `impact_metric` | `varchar(60)` | nullable | Optional highlight metric, e.g. `210+ Pupils Reached`. |
| `quote_text` | `text` | nullable | Pull-quote body. |
| `quote_author` | `varchar(100)` | nullable | Author and role/school, e.g. `STEM Lead Educator, St. John The Baptist, Essaman`. |
| `visibility` | `varchar(7)` | NOT NULL, DEFAULT `'private'`; CHECK `IN ('public', 'private')` | `public` = visible on the public Stories view. |
| `authored_by` | `uuid` | FK → `identity.users.id`, nullable, ON DELETE SET NULL | |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT `now()` | |
| `updated_at` | `timestamptz` | NOT NULL, DEFAULT `now()` | Maintained by application logic or trigger. |

### Constraints and indexes

| Name | Definition | Purpose |
| --- | --- | --- |
| `impact_stories_quote_chk` | `CHECK ((quote_text IS NULL) = (quote_author IS NULL))` | Ensures `quote_text` and `quote_author` are either both present or both `NULL`. |
| `impact_stories_school_idx` | `INDEX (school_id)` | Filtering stories by partner school. |

---

## `gallery.story_photos`

Before and after photos for an impact story. Replaces the prototype's embedded `beforeImages[]` and `afterImages[]` arrays.

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | Generated with `uuidv7()`. |
| `story_id` | `uuid` | FK → `gallery.impact_stories.id`, NOT NULL, ON DELETE CASCADE | |
| `phase` | `varchar(6)` | NOT NULL; CHECK `IN ('before', 'after')` | |
| `object_key` | `varchar(120)` | NOT NULL | R2 object key. |
| `caption` | `text` | nullable; at most 300 chars | |
| `date_label` | `varchar(40)` | nullable | e.g. `Early 2024`, shown under the photo. |
| `is_cover` | `boolean` | NOT NULL, DEFAULT `false` | Marks the designated story cover photo. If none is flagged, the API falls back to the first `after` photo ordered by `sort_order`. |
| `sort_order` | `integer` | NOT NULL, DEFAULT `0` | Ordering within `phase`. |

### Indexes

| Name | Definition | Purpose |
| --- | --- | --- |
| `story_photos_story_idx` | `INDEX (story_id, phase, sort_order)` | Ordered loading of before/after photo sets per story. |
| `story_photos_cover_uq` | `UNIQUE (story_id) WHERE is_cover = true` | Enforces at most one cover photo per story. |

---

## Relationships

| From | To | Type | On delete |
| --- | --- | --- | --- |
| `gallery.media_assets.school_id` | `directory.schools.id` | many-to-one, nullable | RESTRICT |
| `gallery.media_assets.uploaded_by` | `identity.users.id` | many-to-one, nullable | SET NULL |
| `gallery.media_category_links.asset_id` | `gallery.media_assets.id` | many-to-one | CASCADE |
| `gallery.media_category_links.category_id` | `gallery.categories.id` | many-to-one | CASCADE |
| `gallery.impact_stories.school_id` | `directory.schools.id` | many-to-one, nullable | RESTRICT |
| `gallery.impact_stories.category_id` | `gallery.categories.id` | many-to-one, nullable | SET NULL |
| `gallery.impact_stories.authored_by` | `identity.users.id` | many-to-one, nullable | SET NULL |
| `gallery.story_photos.story_id` | `gallery.impact_stories.id` | many-to-one | CASCADE |

---

## System category seed plan

The three BrightStart strategic pillars are seeded into `gallery.categories` with `is_system = true` for both scopes (`'gallery'` and `'stories'`), replacing a separate `pillar` column:

| `slug` | `name` | `accent_color` | `is_system` |
| --- | --- | --- | --- |
| `teacher-capacity-building` | Teacher Capacity Building | `#28458b` | `true` |
| `teaching-learning-materials` | Teaching & Learning Materials | `#e58d0b` | `true` |
| `infrastructural-support` | Infrastructural Support | `#0e6b40` | `true` |

Admins can create additional categories alongside these (e.g. `STEM Fairs`, `Partner Visits`, `Community Outreach` with `is_system = false`), and can link or reorder items freely, but cannot rename or delete system rows.

---

## Prototype-to-schema mapping

| Prototype field | Schema location |
| --- | --- |
| `LinkedCategoryItem.id` | `gallery.media_assets.id` |
| `LinkedCategoryItem.hasTitle` | Implied: `title IS NOT NULL` |
| `LinkedCategoryItem.schoolName` | Joined from `directory.schools` via `school_id` |
| `LinkedCategoryItem.districtShort` | Joined from `directory.districts` via `schools.district_id` |
| `LinkedCategoryItem.mediaType` | `gallery.media_assets.media_type` |
| `LinkedCategoryItem.duration` | Derived from `gallery.media_assets.duration_seconds` |
| `LinkedCategoryItem.fileSizeBytes` | `gallery.media_assets.file_size_bytes` |
| `LinkedCategoryItem.visibility` | `gallery.media_assets.visibility` |
| `LinkedCategoryItem.categoryIds` | Resolved via `gallery.media_category_links` |
| `LinkedCategoryItem.primaryCategoryId` | `gallery.media_category_links WHERE is_primary = true` |
| `GalleryPillarFilter` / `StoryPillar` | Resolved via the three `is_system = true` category rows in `gallery.categories` |
| `StoryRecord.categoryId` | `gallery.impact_stories.category_id` |
| `StoryRecord.beforeImages[]` / `afterImages[]` | `gallery.story_photos` rows filtered by `phase` |
| `StoryRecord.quote` | `quote_text` and `quote_author` on `gallery.impact_stories` |
| `StoryRecord.updatedAt` | `gallery.impact_stories.updated_at` |
| `CategoryRecord` (`scope: 'gallery' \| 'stories'`) | `gallery.categories` filtered by `scope` |
| `CategoryRecord.linkedItems` | Resolved via JOIN, not stored as a nested array |

---

## Out of scope

- **LMS `videos` table** (classroom STEM video/document uploads by teachers and SISOs) — belongs to the LMS schema, not `gallery`.
- **Legacy `albums` table** from `PROJECT_ANALYSIS_AND_SPECIFICATION.md` — superseded by `gallery.categories` (`scope = 'gallery'`).
- **API endpoints, TanStack Query caching, and R2 bucket setup** — covered in [`docs/image-caching-plan.md`](./image-caching-plan.md) and future backend implementation tasks.

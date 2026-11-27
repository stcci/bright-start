# BrightStart Directory Schema

**Status:** Agreed design; not a migration or SQL specification  
**Recorded:** 2026-11-27

This document defines the `directory` schema for BrightStart's PostgreSQL database. It covers the three reference tables (`districts`, `schools`, `partners`), the read-only `participants` view, role-scoped access rules, and seed plan.

For identity-user decisions (`identity.users`, roles, WorkOS), see [`docs/identity-model.md`](./identity-model.md).

---

## Image storage convention

All image references use **object keys** — the path of the asset within the R2 bucket, e.g. `schools/cape3-points-ma-basic-school.jpg`. The CDN base URL is kept in application config.  
This matches the `avatar_media_asset_id` pattern on `identity.users`: no full delivery URLs are stored in the database.

Object-key columns are `varchar(120)` and nullable. A `NULL` means no image is set.

---

## `directory.districts`

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | Generated with `uuidv7()`. |
| `slug` | `varchar(30)` | UNIQUE, NOT NULL | URL-safe identifier; reuses today's `DISTRICTS[].key`, e.g. `ahanta-west`. Set on creation; never changed. |
| `name` | `varchar(100)` | NOT NULL | Full assembly name, e.g. `Ahanta West District Assembly`. |
| `short_name` | `varchar(40)` | NOT NULL | Display name, e.g. `Ahanta-West`. |
| `accent_color` | `char(7)` | NOT NULL; CHECK `~'^#[0-9a-f]{6}$'` | Lowercase hex, e.g. `#15803d`. Must match a token in `tokens.ts`. |
| `logo_key` | `varchar(120)` | NULL | R2 object key for the district logo. |
| `sort_order` | `integer` | NOT NULL, DEFAULT `0` | Controls listing order. |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT `now()` | Creation timestamp. |

---

## `directory.schools`

These are the **Partner Schools** shown in admin forms.

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | Generated with `uuidv7()`. |
| `district_id` | `uuid` | FK → `districts.id`, NOT NULL, ON DELETE RESTRICT | Determines the school's district. |
| `slug` | `varchar(100)` | UNIQUE, NOT NULL | Generated from name. Set on creation; never changed. |
| `name` | `varchar(100)` | NOT NULL | Full school name. |
| `community` | `varchar(80)` | NOT NULL | Community / locality the school is in. |
| `cover_image_key` | `varchar(120)` | NULL | R2 object key for the school cover image. Maps to today's `School.img`. |
| `sort_order` | `integer` | NOT NULL, DEFAULT `0` | Controls listing order within a district. |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT `now()` | Creation timestamp. |

### Table constraints and indexes

| Name | Definition | Purpose |
| --- | --- | --- |
| `schools_district_name_uq` | `UNIQUE (district_id, name)` | No duplicate school names within a district. |
| `schools_id_district_uq` | `UNIQUE (id, district_id)` | Target for the composite FK on `identity.users`. |
| `schools_district_idx` | `INDEX (district_id)` | Efficient grouping by district in forms. |

---

## `directory.partners`

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | Generated with `uuidv7()`. |
| `slug` | `varchar(30)` | UNIQUE, NOT NULL | Reuses today's `PARTNERS[].key`, e.g. `tullow`. Set on creation; never changed. |
| `name` | `varchar(100)` | NOT NULL | Full partner name. |
| `short_name` | `varchar(40)` | NOT NULL | Short display name. |
| `role_type` | `varchar(20)` | NOT NULL; CHECK `IN ('sponsor', 'implementing_partner')` | `implementing_partner` is exactly 20 characters. |
| `tagline` | `varchar(100)` | NULL | Short description. Maps to today's `shortContext`. |
| `logo_key` | `varchar(120)` | NULL | R2 object key for the partner logo. |
| `photo_key` | `varchar(120)` | NULL | R2 object key for a representative photo. |
| `website_url` | `varchar(255)` | NULL | Public website URL. |
| `accent_color` | `char(7)` | NOT NULL; CHECK `~'^#[0-9a-f]{6}$'` | Lowercase hex. |
| `sort_order` | `integer` | NOT NULL, DEFAULT `0` | Controls listing order. |
| `is_active` | `boolean` | NOT NULL, DEFAULT `true` | Deactivate instead of delete. |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT `now()` | Creation timestamp. |
| `updated_at` | `timestamptz` | NOT NULL, DEFAULT `now()` | Maintained by application logic or trigger. |

> `photoPos` and `darkLogoSurface` are presentation-only. They remain in the front-end static data until a partner admin screen is built.

---

## Relationships

| From | To | Type | On delete |
| --- | --- | --- | --- |
| `schools.district_id` | `districts.id` | many-to-one | RESTRICT |
| `identity.users.district_id` | `districts.id` | many-to-one, nullable | RESTRICT |
| `identity.users (school_id, district_id)` | `schools (id, district_id)` | composite FK, nullable | RESTRICT |
| `gallery.media_assets.school_id` | `schools.id` | many-to-one, nullable | RESTRICT |
| `gallery.impact_stories.school_id` | `schools.id` | many-to-one, nullable | RESTRICT |

The composite FK on `identity.users` enforces that a user's `district_id` always agrees with their school's district. It is not checked when `school_id` is `NULL`.

---

## Role-to-directory assignment

Defined in `identity-model.md`. Repeated here for reference:

| Roles | `district_id` | `school_id` |
| --- | --- | --- |
| `super_admin`, `content_admin`, `regional_director` | NULL | NULL |
| `program_admin`, `district_director`, `siso`, `stem_coordinator` | required | NULL |
| `headteacher`, `teacher` | required | required |

---

## `directory.participants` (read-only view)

A convenience view joining `identity.users` to district and school records. It has no table of its own.

| Column | Source |
| --- | --- |
| `user_id` | `identity.users.id` |
| `full_name`, `email`, `phone`, `role`, `is_active` | `identity.users` |
| `district_id`, `district_name` | `directory.districts` (LEFT JOIN) |
| `school_id`, `school_name`, `community` | `directory.schools` (LEFT JOIN) |

### Scope rules

The API applies these filters on every list and every single-profile lookup:

| Viewer role | Filter applied |
| --- | --- |
| `super_admin`, `regional_director` | None |
| `district_director`, `siso`, `stem_coordinator` | `district_id = viewer.district_id` |
| `headteacher` | `school_id = viewer.school_id` |
| `teacher` | No access |

Both the list endpoint and the single-profile lookup go through the same scope function. This prevents the IDOR pattern seen in the legacy `userprofile.php`.

---

## Seed plan

| Table | Rows | Source |
| --- | --- | --- |
| `districts` | 7 | `DISTRICTS` in `src/data/brightstart.ts` |
| `schools` | 14 | Nested `DISTRICTS[].schools` entries |
| `partners` | 6 | 5 from `PARTNERS` + STCCI from `STCCI_PROFILE` (as `implementing_partner`) |

### Open items before seeding

- Confirm official district spellings: code uses `Effia-Kwesimintsim Municipal Assembly`; spec uses `District`. Confirm which is correct before seeding.
- Confirm official spelling: `Ellembelle` (code) vs `Ellembele` (spec).
- Confirm whether `program_admin` is global (no district assignment) or district-scoped. The two ERDs disagreed; this affects the role-to-directory table above.

---

## Why slugs

A slug is a short, URL-safe identifier for a row (lowercase letters, digits, hyphens). It lets readable links and front-end code reference a row without knowing its UUID.

| Row | `id` (internal) | `slug` (readable) |
| --- | --- | --- |
| Ahanta-West district | `0192f…` | `ahanta-west` |
| Tullow Ghana | `0192a…` | `tullow` |
| Cape 3 Points school | `0192c…` | `cape-3-points-ma-basic-school` |

Rules:
- Set on creation, never changed — links and bookmarks depend on it.
- Unique across the whole table.
- Districts and partners reuse today's static key. Schools derive their slug from their name.
- Two schools with similar names in different districts need a distinguishing suffix.

---

## Consequence of omitting `is_active` from districts and schools

Districts and schools cannot be deactivated. Because the FKs are `RESTRICT`, a district or school that has linked users or gallery media cannot be deleted until those records are moved or removed. This suits the fixed set of 7 districts and 14 schools. If a school leaves the programme, `is_active` can be added in a migration at that point.

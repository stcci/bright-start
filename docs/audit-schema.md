# BrightStart Audit Schema

**Status:** Agreed design; not a migration or SQL specification  
**Recorded:** 2026-11-27

This document defines the `audit` schema for BrightStart's PostgreSQL database. It covers:
- **`audit.audit_logs`** — lean, append-only mutation trail (including gallery media, stories, categories, users, and LMS actions)
- **`audit.login_events`** — raw session sign-in telemetry (`180`-day retention)
- **`audit.daily_login_stats`** — compact daily rollup for permanent M&E trend reporting

For identity decisions and the WorkOS boundary, see [`docs/identity-model.md`](./identity-model.md).  
For directory and gallery references, see [`docs/directory-schema.md`](./directory-schema.md) and [`docs/gallery-schema.md`](./gallery-schema.md).

---

## Storage discipline

Audit tables are structured to stay small without losing accountability:

1. **Log meaningful events only:** Record lifecycle and moderation actions (e.g. `media.uploaded`, `media.deleted`, `media.visibility_changed`, `story.published`). Do not log draft autosaves or read/view events.
2. **No full-row snapshots:** Store only changed field keys or small IDs/values in `metadata` (capped at `1024` bytes), never narrative blobs (`before_story`, `after_story`, `caption`) or full URLs.
3. **No `user_agent` strings:** WorkOS already tracks device/session details; omitting `user_agent` avoids repeating long strings on every login row.
4. **Rollup + prune raw login telemetry:** Raw `login_events` are retained for `180` days for security review and paginated `Login Logs` (`FR-31`), while `daily_login_stats` preserves M&E trend history permanently at negligible size.

---

## `audit.audit_logs`

Append-only log of sensitive and content-mutating actions across schemas. Retained indefinitely.

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | Generated with `uuidv7()`. |
| `actor_id` | `uuid` | FK → `identity.users.id`, nullable, ON DELETE SET NULL | User who performed the action (`NULL` for system/webhook actions or deleted users). |
| `actor_role` | `identity.user_role` | nullable | Snapshot of actor's role at action time. |
| `action` | `varchar(40)` | NOT NULL | Dot-namespaced verb, e.g. `media.uploaded`, `media.deleted`, `story.published`, `user.role_updated`. |
| `entity_schema` | `varchar(20)` | NOT NULL; CHECK `IN ('identity', 'directory', 'gallery', 'lms')` | Target schema. |
| `entity_table` | `varchar(30)` | NOT NULL | Target table, e.g. `media_assets`, `impact_stories`, `categories`, `users`. |
| `entity_id` | `uuid` | nullable | Target row ID. |
| `metadata` | `jsonb` | nullable; CHECK `octet_length(metadata::text) <= 1024` | Compact diff/context only (e.g. `{"visibility": ["private", "public"]}`). Never store secrets, tokens, or large text. |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT `now()` | Event timestamp. |

### Indexes

| Name | Definition | Purpose |
| --- | --- | --- |
| `audit_logs_created_at_idx` | `INDEX (created_at DESC)` | Chronological admin audit feed. |
| `audit_logs_actor_idx` | `INDEX (actor_id, created_at DESC)` | Filtering actions by actor. |
| `audit_logs_entity_idx` | `INDEX (entity_schema, entity_table, entity_id)` | History lookup for a specific asset, story, or user. |

*(No GIN index on `metadata` to keep index overhead minimal.)*

---

## `audit.login_events`

Append-only record written when a user establishes a BrightStart session (via WorkOS callback/webhook). Raw rows are pruned after **`180` days**.

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | Generated with `uuidv7()`. |
| `user_id` | `uuid` | FK → `identity.users.id`, NOT NULL, ON DELETE CASCADE | User who signed in. |
| `district_id` | `uuid` | FK → `directory.districts.id`, nullable, ON DELETE SET NULL | Snapshot of user's `district_id` at login time so historical M&E queries and district-scoped views (`FR-31`) stay accurate if the user is reassigned later. |
| `role` | `identity.user_role` | NOT NULL | Snapshot of user's role at login time. |
| `ip_address` | `inet` | nullable | Client IP for security review. |
| `logged_in_at` | `timestamptz` | NOT NULL, DEFAULT `now()` | Sign-in timestamp. |

### Indexes

| Name | Definition | Purpose |
| --- | --- | --- |
| `login_events_logged_in_at_idx` | `INDEX (logged_in_at DESC)` | Paginated `Login Logs` table and retention pruning. |
| `login_events_user_idx` | `INDEX (user_id, logged_in_at DESC)` | Per-user login history. |
| `login_events_district_idx` | `INDEX (district_id, logged_in_at DESC)` | District-scoped `DD`/`SISO` login queries. |

---

## `audit.daily_login_stats`

Permanent, compact rollup table (`1` row per `day × district_id × role`) powering the 7/30/90-day and multi-year M&E engagement charts (`FR-30`). Updated atomically on login (or via scheduled rollup before `login_events` pruning).

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | Generated with `uuidv7()`. |
| `day` | `date` | NOT NULL | Calendar day (UTC or program local date). |
| `district_id` | `uuid` | FK → `directory.districts.id`, nullable, ON DELETE SET NULL | `NULL` for global roles (`super_admin`, `content_admin`, `regional_director`). |
| `role` | `identity.user_role` | NOT NULL | User role. |
| `login_count` | `integer` | NOT NULL, DEFAULT `0` | Total logins for that bucket. |

### Constraints and indexes

| Name | Definition | Purpose |
| --- | --- | --- |
| `daily_login_stats_bucket_uq` | `UNIQUE NULLS NOT DISTINCT (day, district_id, role)` | PostgreSQL 18 null-safe uniqueness enabling `ON CONFLICT` upserts even when `district_id IS NULL`. |
| `daily_login_stats_day_idx` | `INDEX (day DESC)` | Fast range scans for 7/30/90-day charts. |

---

## Gallery audit events (recommended convention)

The gallery API should record `audit.audit_logs` rows for:
- `media.uploaded` (`entity_table = 'media_assets'`)
- `media.deleted` (`entity_table = 'media_assets'`)
- `media.visibility_changed` (`entity_table = 'media_assets'`, `metadata: {"visibility": ["private", "public"]}`)
- `media.categorized` (`entity_table = 'media_assets'`, `metadata: {"category_ids": [...]}`)
- `story.created`, `story.published`, `story.unpublished`, `story.deleted` (`entity_table = 'impact_stories'`)
- `category.created`, `category.updated`, `category.deleted` (`entity_table = 'categories'`)

---

## Retention & maintenance

| Table | Retention | Mechanism |
| --- | --- | --- |
| `audit.audit_logs` | Indefinite | Low volume; protected by the `1024`-byte `metadata` cap. |
| `audit.login_events` | `180` days | Scheduled job deletes rows where `logged_in_at < now() - interval '180 days'`. |
| `audit.daily_login_stats` | Indefinite | Preserves historical M&E counts after raw `login_events` are pruned. |

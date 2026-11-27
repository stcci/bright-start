# BrightStart Media Schema (Profile Media)

**Status:** Agreed design; not a migration or SQL specification  
**Recorded:** 2026-11-27

This document defines the `media` schema for BrightStart's PostgreSQL database. It covers **`media.profile_media`**, which stores private user avatar metadata referenced by `identity.users.avatar_media_asset_id`.

For identity rules, see [`docs/identity-model.md`](./identity-model.md).  
For R2 delivery and caching rules, see [`docs/image-caching-plan.md`](./image-caching-plan.md).

---

## How BrightStart separates media across schemas

BrightStart keeps three media tiers strictly separate so private avatars and reference logos never leak into the public gallery:

| Tier | Schema / Columns | R2 Bucket | Notes |
| --- | --- | --- | --- |
| **Profile media** | `media.profile_media` (`identity.users.avatar_media_asset_id`) | **Private** R2 bucket | User avatars only; served via authorized Worker or short-lived signed URLs. |
| **Gallery media** | `gallery.media_assets`, `gallery.story_photos` | **Public** R2 bucket | Curated outreach photos, videos, and Before & After story photos. |
| **Directory reference media** | `districts.logo_key`, `schools.cover_image_key`, `partners.logo_key`, `partners.photo_key` | **Public** R2 bucket / static assets | Stored as `varchar(120)` object keys directly on the directory row; not tracked in `gallery.media_assets` or `media.profile_media`. |

---

## `media.profile_media`

One row per user profile picture. On replacement, `identity.users.avatar_media_asset_id` is updated to the new row and the previous `profile_media` row and R2 object are deleted (no avatar history).

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | Generated with `uuidv7()`. |
| `user_id` | `uuid` | FK → `identity.users.id`, NOT NULL, ON DELETE CASCADE | Owner of the avatar (used to authorize upload completion and clean up abandoned `pending` uploads). |
| `object_key` | `varchar(120)` | NOT NULL, UNIQUE | R2 object key in the private profile bucket, e.g. `avatars/<user-id>/<id>.webp`. |
| `mime_type` | `varchar(40)` | NOT NULL; CHECK `IN ('image/jpeg', 'image/png', 'image/webp')` | Restricts uploads to safe image formats. |
| `file_size_bytes` | `integer` | NOT NULL; CHECK `file_size_bytes > 0` | File size in bytes. |
| `status` | `varchar(10)` | NOT NULL, DEFAULT `'pending'`; CHECK `IN ('pending', 'ready')` | Supports direct-to-R2 upload verification (`pending` until upload completion is confirmed). |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT `now()` | Creation timestamp. |

### Indexes

| Name | Definition | Purpose |
| --- | --- | --- |
| `profile_media_user_idx` | `INDEX (user_id)` | Looking up or cleaning up a user's profile-media rows. |

---

## Relationship with `identity.users`

- `identity.users.avatar_media_asset_id` → `media.profile_media.id` (`ON DELETE SET NULL`).
- Users are created with `avatar_media_asset_id = NULL`, avoiding any insert-order cycle between `identity.users` and `media.profile_media`.
- Only `status = 'ready'` rows should be linked to `identity.users.avatar_media_asset_id`; stale `'pending'` rows can be pruned periodically.

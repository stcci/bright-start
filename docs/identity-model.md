# BrightStart Identity Model

**Status:** Finalized identity-model decisions; not a migration or SQL specification

**Recorded:** 2026-11-27

This document captures the identity-schema decisions and recommendations discussed for BrightStart's PostgreSQL database and WorkOS AuthKit integration. It is intended as input to the later, full BrightStart relational model. It does not define the directory schema or replace a reviewed database migration.

## Scope and ownership

- The application database owns the BrightStart user profile, authorization role, active state, and links to directory records.
- WorkOS AuthKit owns authentication credentials and authentication lifecycle data. WorkOS is the source of truth for the user's email; the application may keep a synchronized email mirror for queries and display.
- District and school **names and table definitions are out of scope** here. They belong in the independently designed directory schema.
- `district_id` and `school_id` are shown as nullable identity-user references to future directory records. Their foreign-key constraints and cross-field integrity rules must be finalized with that schema.
- This document records the identity decisions for the future consolidated relational model. Existing ER diagrams were intentionally left unchanged and must be reconciled against this record when that model is assembled.

## `identity.users`

The following is the agreed logical shape and the current recommendations. `text` plus explicit checks is preferred for bounded strings: PostgreSQL does not reserve the declared maximum for `varchar(n)`, so a smaller `varchar` limit does not reduce the storage used by shorter values. The checks express actual validation rules instead.

| Column | Recommended PostgreSQL type | Nullability / rule | Decision notes |
| --- | --- | --- | --- |
| `id` | `uuid` | Primary key, required | Generate with PostgreSQL 18's built-in `uuidv7()`. |
| `workos_id` | `text` | Required, unique; at most 64 characters and begins with `user_` | Stable join key to the WorkOS user. WorkOS IDs are strings, not UUIDs. |
| `email` | `text` | Required, unique after normalization; 1–254 characters and lowercase in the local mirror | WorkOS is authoritative. Synchronize email changes from WorkOS; do not treat the local mirror as an independent credential. The 254-character limit is a compatibility ceiling, not a target length. |
| `full_name` | `text` | Required; trimmed value must not be blank; at most 70 characters | The discussion favored 70 rather than 100 or 150 to avoid an unnecessarily large allowed input while leaving room for multi-part names. |
| `phone` | `text` | Nullable; when present, E.164 form, at most 16 characters; unique when non-NULL | E.164 allows at most 15 digits; the leading `+` makes the longest representation 16 characters. Example: `+233241234567`. PostgreSQL's ordinary unique constraint permits multiple `NULL` values, so users without a phone number are allowed. |
| `role` | PostgreSQL enum `identity.user_role` | Required; restricted to the approved enum values below | The enum labels are the nine current roles. Adding a role is a schema change and should be managed through migrations. |
| `avatar_media_asset_id` | `uuid` | Nullable; FK to a profile-media asset record | Store an asset UUID, not an R2 key or delivery URL. The referenced record belongs to profile media and must not reference the gallery-specific `gallery.media_assets`. |
| `is_active` | `boolean` | Required, default `true` | Application-level account activation state; distinct from WorkOS authentication status. |
| `district_id` | `uuid` | Nullable | Store the district assignment explicitly, including for school-assigned users; do not infer it from `school_id`. Directory table definition, FK policy, and district-school consistency enforcement are deferred to the directory schema. |
| `school_id` | `uuid` | Nullable | Store the school assignment explicitly when applicable. Directory table definition and FK policy are deferred to the directory schema. |
| `created_at` | `timestamptz` | Required, default `now()` | Creation timestamp. |
| `updated_at` | `timestamptz` | Required, default `now()` | Keep it current whenever the local user row changes, in application update logic or with a database trigger. PostgreSQL does not automatically refresh it just because it has a default. |

### Role allow-list

The current identity proposal contains these nine role values:

- `super_admin`
- `content_admin`
- `program_admin`
- `regional_director`
- `district_director`
- `siso`
- `stem_coordinator`
- `headteacher`
- `teacher`

`regional_director` and `district_director` are the longest labels at 17 characters. The PostgreSQL enum is named `identity.user_role`. Renaming or removing enum values requires deliberate schema migration planning; do not treat role labels as casually editable display text.

### Role-to-directory assignment rules

The identity model uses these assignment rules:

- `super_admin`, `content_admin`, `regional_director`: no district or school assignment.
- `program_admin`, `district_director`, `siso`, `stem_coordinator`: district required; school unset.
- `headteacher`, `teacher`: district and school required.

Store both `district_id` and `school_id` for a school-assigned user. The later directory schema must enforce that the selected school belongs to the stored district.

## Data owned by WorkOS

Do not duplicate authentication secrets or provider state in `identity.users`. WorkOS owns the password credential/hash, email verification state, last sign-in, social login connections, MFA, magic-code/OTP and password-reset flows, and session/token lifecycle. Do not store `last_sign_in_at` in the BrightStart database.

The application stores `workos_id` as the join key and may store the normalized email mirror. WorkOS user metadata is not a substitute for relational authorization data such as the BrightStart role or directory assignment.

## Why these string limits are not storage tuning

For PostgreSQL `text` and `varchar`, values shorter than a declared `varchar(n)` maximum are stored at the same size. A length limit is useful to reject invalid or incompatible data, not to reserve less space. The role enum enforces the allow-list and stores a compact enum value; its trade-off is that changing role labels requires deliberate schema migration planning.

## Deferred to companion schemas and deployment

The identity decisions above are settled. The following implementation details belong to the separately designed schemas or deployment work and do not change the identity contract:

- The directory schema will provide FKs for `district_id` and `school_id` and enforce that an assigned school belongs to the assigned district.
- The media schema will provide the profile-media record referenced by `avatar_media_asset_id`. It is separate from `gallery.media_assets`; profile images must not be included in gallery listings.
- Profile images use a private R2 bucket by default; gallery images use their own public-gallery policy. The gallery API returns only assets linked through gallery relations and permitted by public-story rules.
- At deployment, verify Railway's PostgreSQL 18.x offering and use its latest supported 18.x patch release.

## Settled decisions

- Phone numbers are unique when present; `phone` remains nullable, so multiple users may have no phone number.
- Store `role` using the PostgreSQL enum `identity.user_role` with the nine values listed above.
- WorkOS owns sign-in tracking; do not persist `last_sign_in_at` in the BrightStart database.
- Keep `updated_at` and maintain it on each local user-row update.
- Store both `district_id` and `school_id` for school-assigned users; enforce that the school belongs to the stored district when the directory schema is designed.
- Target PostgreSQL 18 for the initial production database; use a current 18.x patch and its built-in `uuidv7()` generation.
- Store a nullable profile-media UUID reference on the user; keep the profile-media records and R2 keys separate from gallery assets and generated delivery URLs.

## PostgreSQL version note (checked 2026-11-27)

PostgreSQL uses a two-part major version and minor patch version: for example, `18.7` is major version 18, patch release 7. Major versions add features and may require a data migration when upgrading; minor releases contain fixes and should normally be kept current within the chosen major version.

| Major version | Current patch on the PostgreSQL support page | Support through | Practical summary |
| --- | --- | --- | --- |
| 19 | 19.0 | 2031-11-19 | Newest major, released 2026-11-19 (eight days before this note); adds more performance, maintenance, replication, and SQL features. Very new in the ecosystem. |
| 18 | 18.7 | 2030-11-14 | Mature current major; adds built-in UUIDv7 generation, asynchronous I/O, B-tree skip scans, and virtual generated columns. |
| 17 | 17.12 | 2029-11-08 | Supported; includes SQL/JSON improvements, vacuum memory improvements, and replication/backup enhancements. UUIDv7 generation is not built in. |
| 16 | 16.16 | 2028-11-09 | Supported but older; includes I/O monitoring and SQL/JSON improvements. UUIDv7 generation is not built in. |
| 15 | 15.20 | 2027-11-11 | Supported but nearing end of support; generally not a good choice for a new deployment now. |

**Selected target: PostgreSQL 18** for BrightStart's initial production database. Its built-in `uuidv7()` supports the ID plan, and it has had more time for hosting and tooling compatibility than PostgreSQL 19, released eight days before this note. Version 19 is newer and receives roughly one additional year of upstream support, but is not needed for the current identity schema. Confirm Railway's actual PostgreSQL 18.x offering before provisioning and keep it on the latest supported 18.x patch. The Railway PostgreSQL 18 template previously referenced is evidence for an 18 deployment path, not confirmation that Railway's managed database offers 19.

Sources: [PostgreSQL versioning and support policy](https://www.postgresql.org/support/versioning/), [PostgreSQL 18 release notes](https://www.postgresql.org/docs/18/release-18.html), [PostgreSQL 19 release notes](https://www.postgresql.org/docs/19/release-19.html), and [Cloudflare R2 public buckets and custom domains](https://developers.cloudflare.com/r2/buckets/public-buckets/).

No ER diagram was created or changed as part of this document.

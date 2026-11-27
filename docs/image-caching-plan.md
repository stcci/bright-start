# Image Caching Plan

## Current State (Prototype — No Backend)

All images are static files served from the `public/` directory by Vercel.
No `Cache-Control` headers are configured, so browsers re-validate images on every full refresh.

### Quick win available now

Add `headers` rules to `vercel.json` to give browsers and Vercel's CDN edge a 1-year cache on static assets.
**No extra packages needed.** Implement this any time:

```json
{
  "headers": [
    {
      "source": "/assets/(.*)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }]
    },
    {
      "source": "/(.*\\.png|.*\\.jpg|.*\\.jpeg|.*\\.webp|.*\\.svg|.*\\.gif)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }]
    },
    {
      "source": "/index.html",
      "headers": [{ "key": "Cache-Control", "value": "no-cache" }]
    }
  ]
}
```

> `immutable` tells the browser the file will never change at that URL — safe because Vite hashes
> all JS/CSS filenames, and static image filenames in `public/` don't change without a new deploy.

---

## Future State (Backend Connected)

When the admin portal uploads images to a database/storage backend, the caching strategy shifts
to a **two-layer approach**.

### Layer 1 — Cloudflare R2 object storage + delivery

**Do not store image blobs or generated CDN URLs in PostgreSQL.** Keep object storage details in the media metadata layer:

1. The authenticated backend authorizes the upload and creates a media-asset row with a UUID and a unique R2 object key (for example, `schools/<school-id>/<asset-id>/original.webp`).
2. The backend uploads the file to R2, or issues a short-lived, constrained upload URL for a direct browser upload. Keep R2 credentials server-side and verify upload completion before marking the asset ready.
3. Store the object key (and any separate `thumbnail_key`) on the media-asset row. Other domain rows, such as a user's profile, reference the asset by UUID (`avatar_media_asset_id`) rather than copying the object key or URL.
4. The API returns a delivery URL constructed from the configured delivery domain and the stored key. The frontend renders that URL in `<img src={imageUrl} />`.

For public media, connect an R2 bucket to a production custom domain such as `cdn.brightstart.org` and configure Cloudflare cache rules for the desired file types and TTL. R2's public `r2.dev` URL is for development, not production. Custom-domain access enables Cloudflare Cache; only certain file extensions are cached by default, so configure rules intentionally. Use immutable, versioned object keys when files are replaced, or purge the cached URL when replacing an object at the same key.

Keep the gallery catalog and profile-media records distinct. The existing `gallery.media_assets` is gallery-scoped: do not insert avatars there. Use a separate profile-media table referenced by `identity.users.avatar_media_asset_id`. The gallery API must return only assets linked through gallery relations and allowed by the story's public/private status; never build the gallery by listing every R2 object or every asset record.

Recommended default: use a public R2 bucket/custom domain for intentionally public gallery/school images and a separate private R2 bucket for profile images. Serve private profile media through an authorization-aware Worker or short-lived signed URLs, and do not put private responses in a shared public cache. A key prefix such as `avatars/` helps organize objects but is **not** an access-control boundary in a public bucket.

Cloudflare Images is an optional image-management/transformation product; it is not required just to store original files in R2. Add it only if managed resizing, variants, or image transformation is needed. The current storage plan is R2.

### Layer 2 — API Response Caching (gallery lists & metadata)

Even with fast CDN images, the gallery re-fetches the **list** of images from the API on every
route change. Use **TanStack Query (React Query)** to cache API responses in memory.

**Package**: `@tanstack/react-query` (no backend changes required — purely frontend)

```tsx
// Example: gallery media list cached for 5 minutes
const { data: media } = useQuery({
  queryKey: ['gallery', 'media'],
  queryFn: () => fetch('/api/gallery/media').then(r => r.json()),
  staleTime: 5 * 60 * 1000,   // treat data as fresh for 5 min
  gcTime:   30 * 60 * 1000,   // keep in memory for 30 min
})
```

Route change → React Query checks cache → still fresh → no API call → images display instantly.

**Implementation scope when ready**:
- Wrap `<App />` with `<QueryClientProvider>`
- Replace raw `fetch` / `useState` data loading in `GalleryApp.tsx`, `HeroSection.tsx` (impact stats), and `CoastalDistrictsSection.tsx` with `useQuery` hooks
- Add `useMutation` hooks in admin upload flows to invalidate relevant query keys on success

### Layer 3 — `vercel.json` headers (static assets only)

The `vercel.json` headers from the prototype phase remain valid and useful for:
- The logo (`/logo.PNG`)
- Hero image (`/hero-student.png`)
- Partner logos (`/stcci.png`, `/gnpc.png`, etc.)
- Favicons, icons

They do **not** conflict with backend image CDN URLs — they only govern files Vercel itself serves.

---

## Summary Timeline

| Phase | Action | Packages |
|---|---|---|
| Now (prototype) | Add `vercel.json` cache headers for `public/` assets | None |
| Backend phase | Set up Cloudflare R2, a production custom delivery domain, and intentional public/private cache rules | None (infra config) |
| Backend phase | Store object keys in media-asset records; reference those records from domain tables instead of persisting CDN URLs | None (schema/API design) |
| Backend phase | Add TanStack Query for API response caching | `@tanstack/react-query` |
| Long-term | Consider image optimization (WebP conversion, resizing) at upload time | Backend-side (sharp, etc.) |

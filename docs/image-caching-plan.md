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

### Layer 1 — Object Storage + CDN (image files)

**Do not store image blobs in the database.** Instead:

1. Admin uploads image → Backend receives file → Stores it to **Cloudflare R2** (or AWS S3 / Supabase Storage)
2. Storage service returns a public CDN URL
3. Backend saves that URL string to the database (e.g. `https://cdn.brightstart.org/images/school-1.jpg`)
4. Frontend fetches URLs from the API and renders `<img src={cdnUrl} />`

Cloudflare R2 serves files through Cloudflare's global edge network automatically.
Images are cached at the CDN level — browsers and intermediate proxies respect the CDN's
`Cache-Control` headers without any extra configuration in the app.

**Recommended storage**:
| Service | Why |
|---|---|
| Cloudflare R2 | No egress fees, global CDN, pairs well with Cloudflare Workers if used later |
| AWS S3 + CloudFront | Industry standard, slightly more setup |
| Supabase Storage | Best if using Supabase as the database (built-in CDN) |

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
| Backend phase | Set up Cloudflare R2 (or S3) for image storage | None (infra config) |
| Backend phase | Add TanStack Query for API response caching | `@tanstack/react-query` |
| Long-term | Consider image optimization (WebP conversion, resizing) at upload time | Backend-side (sharp, etc.) |

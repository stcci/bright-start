# BrightStart Admin

Standalone React + Vite + TypeScript administrative application for the **Bright Start Project** (Jubilee & TEN Partners / STCCI), structured as an npm workspace package sharing `@brightstart/ui` (`packages/ui`) while deploying independently from the public website.

## Development

Run from the repository root:

```bash
npm install
npm run dev:admin
```

- Default dev server: `http://localhost:5175`
- API proxy: `/api` → `VITE_API_PROXY_TARGET` (defaults to `http://localhost:4000`)

## Build & Lint

```bash
npm run build:admin
npm run lint:admin
```

*(Equivalent to `npm --workspace=admin run build` and `npm --workspace=admin run lint`.)*

## Independent Deployment

Deploy `admin/` as an independent static service with build access to the workspace root so `@brightstart/ui` is bundled into `admin/dist`:

- **Root directory**: `.` *(repository root)*
- **Install command**: `npm ci`
- **Build command**: `npm --workspace=admin run build`
- **Output directory**: `admin/dist`

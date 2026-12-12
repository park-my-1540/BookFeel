---
name: verify-page-and-play
description: Verify Page & Play by starting the React Router production build and exercising search, login, or library routes. Use for pstack verification and independent PR review evidence.
---

## Launch and doctor

From the project root run `npm ci`, `npm run build`, then `npm run verify:smoke`. The smoke runner starts the built app on loopback port 4182 (override with `SMOKE_PORT` if occupied), checks actual SSR responses, and stops its child. A `PASS /books` line confirms HTTP 200 and the expected search screen. CI uses inert Supabase values for public entry routes.

For integration checks, use a local development instance with the project's authorized environment. Start it with `npm run dev -- --host 127.0.0.1` if one is not already running. Check the printed port and run `SMOKE_BASE_URL=http://127.0.0.1:5173 SMOKE_LIVE=1 npm run verify:smoke`. Override the URL if Vite picks a different port.

## Drive, evidence and cleanup

Pick the relevant journey in [features](features/README.md). Exercise the UI for interactive changes. Keep the checked SHA, exact commands, status, and observations in the PR; redact sensitive output. When using an existing server, leave it running. Stop any dev process you started specifically for verification after collecting evidence.

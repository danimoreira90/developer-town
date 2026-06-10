# sw-starships

Authenticated Star Wars starships table with a manufacturer filter. A Next.js 14 BFF sits between the browser and [swapi.tech](https://www.swapi.tech).

## Prerequisites

- Node 20
- pnpm 10 (`npm i -g pnpm`)

## Setup

```bash
pnpm install
cp .env.example .env.local
```

`.env.local` holds the credentials and signing secret. The committed `.env.example` has working defaults so you can run it as-is:

| Variable | Default |
|---|---|
| `APP_USERNAME` | `admin` |
| `APP_PASSWORD` | `starwars-2026` |
| `SESSION_SECRET` | (32+ char random string) |

## Run

```bash
pnpm dev      # http://localhost:3000
pnpm test     # vitest unit tests
pnpm build    # production build (lint + typecheck)
```

Log in at `/login` with the credentials above.

## Architecture

- One Next.js 14 app; the `app/api/*` route handlers are the BFF (no separate backend).
- Auth: HMAC-signed `HttpOnly` cookie (`node:crypto`, no JWT lib); one `verifySession` guards both the page and the API.
- SWAPI: fetched once with `expanded=true`, shape-validated (bad shape → `502`), cached in-process.
- Pure logic lives in `lib/` (session, credentials, swapi, starships) and is unit-tested; the UI filters ~36 rows client-side.

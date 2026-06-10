# sw-starships — SPEC.md

**Version:** 1.0 | Single-session build. This spec is the contract.

## 1. Problem statement

Authenticated users view Star Wars starships in a `<table>` and filter them by `manufacturer` via a `<select>`. Data comes from https://www.swapi.tech. A BFF (Next.js route handlers) sits between browser and SWAPI.

## 2. Acceptance criteria

- AC-1: An authenticated user sees a list of starships rendered in an HTML `<table>`.
- AC-2: A `<select>` lists starship manufacturers.
- AC-3: Selecting a manufacturer filters the table to only that manufacturer's starships.
- AC-4: With no manufacturer selected (default "All manufacturers" option), the table shows all starships.
- AC-5: Unauthenticated access to the app page redirects to `/login`; unauthenticated access to `/api/starships` returns `401` JSON.
- AC-6: All API responses are JSON.

## 3. Scope

**In:** login page, session cookie auth, BFF starships endpoint, table + select filtering, logout, unit tests, README.

**Out:** signup/invite flows, password hashing infrastructure (static creds per challenge), styling, deployment, E2E tests, persistence/database, rate limiting.

## 4. Architecture

Single Next.js 14 app. Route handlers in `app/api/` ARE the BFF. One deployable unit — one team, one tiny domain; splitting FE/BE here would be ceremony, not architecture.

```
Browser ──(cookie)──> Next.js page (server component guard)
Browser ──(fetch)───> /api/starships (BFF) ──fetch──> swapi.tech
                      /api/login  /api/logout
```

No `middleware.ts`. Reason: Next middleware runs on the Edge runtime where `node:crypto` is unavailable. Instead, one `requireSession()` helper is called by the page (server component → `redirect('/login')`) and by the API route (→ `401`). Simpler, one runtime, fully unit-testable.

## 5. Auth design

- Static credentials from env: `APP_USERNAME`, `APP_PASSWORD`. `SESSION_SECRET` for signing. `.env.local` (gitignored) holds real values; `.env.example` committed with working defaults so a reviewer can run it.
- `POST /api/login` body `{ "username", "password" }`:
  - Valid → `200 { "ok": true }` + `Set-Cookie: session=<token>; HttpOnly; SameSite=Lax; Path=/; Max-Age=28800` (8h).
  - Invalid → `401 { "error": "invalid credentials" }`. Same message for wrong user or wrong password (no user enumeration).
- Token format (hand-rolled, `node:crypto` only): `base64url(username + "." + expiresAtEpochMs) + "." + HMAC-SHA256(payload, SESSION_SECRET)`. Verification uses `crypto.timingSafeEqual` and checks expiry. No JWT lib — same guarantee, zero deps, fits scope.
- `POST /api/logout` → `200 { "ok": true }` + expires the cookie.
- `requireSession(cookieValue)` → returns `{ username }` or `null`. Pure function over the cookie string; trivially testable.

## 6. SWAPI integration (the known trap)

The SWAPI list endpoint normally returns only `uid`/`name`/`url` — `manufacturer` lives in per-ship detail responses. swapi.tech documents an `expanded=true` parameter on list routes that returns full `properties` inline. Use it:

```
GET https://www.swapi.tech/api/starships?page=1&limit=100&expanded=true
```

- **Validate the shape at runtime.** Each result must have `properties.name` and `properties.manufacturer` (strings). If the shape is wrong or the request fails → BFF returns `502 { "error": "upstream unavailable" }`. Fail loudly; no silent fallback, no fan-out detail fetching (that would double the code for a documented-working param).
- **Pagination defensively:** if the response carries a `next` URL, follow it and merge results. Safety cap: 10 pages.
- **Cache:** module-level in-memory variable; fetch once per server process, reuse afterward. The dataset is static film canon — staleness is a non-issue. Documented in DECISIONS.md.

## 7. API contract (BFF)

| Endpoint | Auth | Success | Errors |
|---|---|---|---|
| `POST /api/login` | none | `200 {ok:true}` + cookie | `401 {error}` |
| `POST /api/logout` | none | `200 {ok:true}` clears cookie | — |
| `GET /api/starships` | cookie | `200 {starships: Starship[]}` | `401 {error}`, `502 {error}` |

```ts
type Starship = {
  id: string;            // SWAPI uid
  name: string;
  model: string;
  manufacturer: string;  // raw SWAPI string, trimmed
  starshipClass: string;
};
```

## 8. Frontend behavior

- `/login`: form (username, password, submit). On `200` → navigate to `/`. On `401` → show "Invalid credentials" text. Browser default styles.
- `/` (guarded server component → client component):
  - On mount, `GET /api/starships`. On `401` → redirect `/login`. On `502` → show error message with no table.
  - `<select>`: first option `All manufacturers` (default). Other options = unique manufacturer strings from the data, trimmed, deduped, sorted alphabetically. The raw string is one option even when it names multiple makers (e.g. "Corellia Mining Corporation, Incom Corporation") — splitting compound strings is out of scope, recorded as a known limitation.
  - Filtering is client-side, in memory. ~36 static rows; a server round-trip per selection would be fake work.
  - `<table>` columns: Name, Model, Manufacturer, Class.
  - Empty filter result → render "No starships for this manufacturer." instead of empty table body.
  - Logout button → `POST /api/logout` → redirect `/login`.

## 9. Edge cases

- SWAPI down / shape change → `502` from BFF, friendly error in UI.
- Expired/tampered cookie → treated as no session (`401` / redirect).
- Manufacturer strings with stray whitespace → trim before dedupe and compare.
- Login with empty fields → `401` (same path as wrong creds).

## 10. Testing strategy (Vitest, unit only)

Pure logic gets tests; framework glue gets the manual smoke script.

- `session`: sign→verify roundtrip ok; tampered signature rejected; expired token rejected; garbage string rejected.
- `credentials`: correct pair ok; wrong user / wrong password / empty rejected.
- `mapSwapiResponse`: valid payload maps to `Starship[]`; missing `properties.manufacturer` throws; non-array throws.
- `uniqueManufacturers`: dedupes, trims, sorts.
- `filterByManufacturer`: matches exact manufacturer; sentinel "all" value returns everything.
- `GET /api/starships` handler: no cookie → 401 (call the handler directly).

Mock global `fetch` for the SWAPI tests with a fixture of the real response shape. Never mock the function under test.

## 11. Non-functional requirements

- TypeScript strict; no `any` without a one-line justification comment.
- No `console.log` in committed code.
- Errors surface to the user or the response; never swallowed.
- README.md: prerequisites, setup (`cp .env.example .env.local`), credentials, `pnpm dev`, `pnpm test`, architecture summary (5 lines max).

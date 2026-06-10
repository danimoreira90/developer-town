# docs/DECISIONS.md

> Filled by the agent at end of session. This file is Daniel's interview talking-points sheet — DeveloperTown asks exactly these questions.

## D-1 — Architecture

One Next.js 14 app where the `app/api/*` route handlers **are** the BFF — not a separate frontend + backend service. For a single tiny domain (one read-only dataset, one user, one filter) owned by one team, splitting into two deployables would be ceremony: two repos/pipelines, CORS, a network hop, and duplicated types, all to serve ~36 static rows.

**Trade-off accepted:** the app cannot scale frontend and backend independently, and a heavy API workload would compete with SSR for the same process. That trade is fine here because the workload is trivial and static. At real scale (independent teams, heavy or differently-scaled API traffic) you would extract the BFF into its own service — the `lib/` modules are already framework-agnostic, so that extraction is mechanical.

## D-2 — Authentication

Hand-rolled HMAC-signed cookie, `node:crypto` only — no JWT/NextAuth dependency.

- **Token format:** `base64url(username + "." + expiresAtEpochMs) + "." + HMAC-SHA256(payload, SESSION_SECRET)`. The signature is computed over the base64url payload string.
- **Verification** (`verifySession`): recompute the HMAC and compare with `crypto.timingSafeEqual` (constant-time — defeats signature-forgery timing attacks). A length guard precedes `timingSafeEqual` because it throws on unequal-length buffers and the length itself shouldn't leak. Then decode the payload and reject if `Date.now() > expiresAt`. Any structural problem (wrong part count, bad signature, non-numeric expiry, empty username) returns `null`.
- **Expiry:** 8h, encoded in the token **and** mirrored by the cookie `Max-Age=28800`.
- **Why no JWT lib:** a JWT here would be a signed `{sub, exp}` — exactly what this is, minus a dependency and minus unused algorithm-negotiation surface (e.g. the `alg:none` footgun). Same guarantee, zero deps, fits scope (HR-3, CS-13).
- **Why no `middleware.ts`:** Next middleware runs on the Edge runtime, where `node:crypto` is unavailable. Rather than split crypto across two runtimes, a single `verifySession(cookieValue)` is called by both the page (server component → `redirect('/login')`) and the API route (→ `401`). One runtime, one code path, fully unit-testable. `verifySession` is itself the shared "requireSession" helper the spec describes — both consumers call it directly, so no extra wrapper was added (CS-2/CS-11).
- **Cookie attributes:** `HttpOnly` (no JS access → XSS can't steal it), `SameSite=Lax` (CSRF mitigation for the POST endpoints), `Path=/`, `Max-Age=28800`. `Secure` is intentionally omitted so the app runs over `http://localhost` for review; it would be added behind TLS in production.

## D-3 — SWAPI strategy

- **The manufacturer trap:** swapi.tech's list endpoint normally returns only `uid`/`name`/`url`; `manufacturer` lives in per-ship detail responses. The naive solution fans out 36 detail fetches.
- **`expanded=true`:** the documented list parameter returns full `properties` (incl. `manufacturer`) inline. One request (×pages) instead of 1 + 36. Verified against the live API during the build — the real response nests data under top-level **`results`** (plural), each entry `{ uid, properties: { name, model, manufacturer, starship_class } }`.
- **Runtime shape validation:** `mapSwapiResponse` throws if `results` is not an array, and `toStarship` throws if any entry lacks string `properties.name` / `properties.manufacturer`. No silent fallback — a contract change fails loudly (CS-6).
- **502 fail-loud path:** the route wraps `getStarships()` in try/catch and any throw (network error, non-200, bad shape) becomes `502 { error: "upstream unavailable" }`. The error surfaces to the response; it is never swallowed into an empty table, and no internal detail leaks to the client.
- **Pagination:** follow the `next` URL and merge, with a safety cap of 10 pages so a malformed `next` loop can't run unbounded.
- **In-memory process cache:** `let cachedStarships` filled on first `getStarships()`, reused after. The dataset is static film canon, so staleness is a non-issue; this avoids re-hitting SWAPI on every request. Cleared only on process restart.

## D-4 — Filter placement

Client-side, in memory. The full dataset (~36 rows) is fetched once; the `<select>` filters the array already in the browser. A server round-trip per manufacturer selection would be fake work — re-fetching a static 36-row set to filter it server-side adds latency and load for zero benefit.

**What changes at 10k rows:** you would stop shipping the whole table to the client. The `<select>` change would call `GET /api/starships?manufacturer=…`, filtering (and likely paginating/indexing) server-side, returning only the visible page. The `filterByManufacturer` logic moves from the client into the BFF; the UI keeps only the current page in state.

## D-5 — What was AI-generated vs human-authored

- **Human (Daniel):** `SPEC.md`, all architecture decisions captured in this file, the hard constraints (`CLAUDE.md`, `CODE-SIMPLICITY.md`), and the manual git commits. Every design choice (BFF, HMAC cookie, no middleware, `expanded=true`, client-side filter) was specified by Daniel; the agent implemented to that contract.
- **AI (Claude Code), typed concretely:**
  - Scaffold (`pnpm create next-app@14`), stripped of scaffold noise (fonts, `globals.css`, `page.module.css`, default `page.tsx`, favicon, generated README), plus `vitest` install and the `test` script.
  - `lib/session.ts`, `lib/credentials.ts`, `lib/swapi.ts`, `lib/starships.ts` and their `*.test.ts` siblings (TDD: failing test → implement, per module).
  - `app/api/login`, `app/api/logout`, `app/api/starships` route handlers + the direct-handler 401 test.
  - `app/page.tsx` (server guard), `app/starships-table.tsx` (client table/select/filter), `app/login/page.tsx`, minimal `app/layout.tsx`.
  - `vitest.config.ts`, `.env.example` / `.env.local`, `README.md`, this file.
- **Flagged / decided within the spec's bounds:**
  - The `CODE-SIMPLICITY.md` example used `json.result`; the live swapi.tech `expanded=true` response actually uses `results` (plural). Verified against the real API and validated/mapped `results`.
  - `requireSession` (named in the spec) and `verifySession` (named in the prompt) are the same operation over the cookie string; implemented a single `verifySession` used by both the page and the route rather than adding a redundant wrapper.
  - The scaffold's `tsconfig.json` ships no `target`, so tsc defaults low and `[...set]` failed the build. Fixed in production code with `Array.from(...)` (target-agnostic, clean) rather than editing the scaffold config or weakening anything.
  - Used Vitest fake timers to test token expiry, keeping `signSession(username)` single-argument (no test-only parameter on the production API).

## D-6 — Verification

- **Unit tests (Vitest, 20 total), what each proves:**
  - `session` — sign→verify roundtrip returns the username; tampered signature rejected; forged payload rejected; expired token rejected (fake timers); garbage/empty/`undefined` rejected.
  - `credentials` — correct pair accepted; wrong user, wrong password, and empty fields rejected (no enumeration).
  - `mapSwapiResponse` — valid payload maps to `Starship[]` with the manufacturer trimmed; missing `properties.manufacturer` throws; non-array `results` throws.
  - `fetchStarships` — follows the `next` URL and merges pages (fetch mocked, function under test never mocked); non-ok upstream response throws (the 502 path).
  - `uniqueManufacturers` — trims, dedupes, sorts; empty input → empty list.
  - `filterByManufacturer` — exact manufacturer match; whitespace-tolerant; `ALL` sentinel returns everything.
  - `GET /api/starships` — no cookie → `401` JSON, calling the handler directly.
- **Build:** `pnpm build` compiles, lints, and type-checks clean (Next marks `/` and the API routes dynamic, `/login` static).
- **Manual smoke script:** see README / final report — covers login fail, login ok, table load, filter, reset, logout, and a direct `/api/starships` hit without a cookie → 401.

## D-7 — Known limitations

- **Compound manufacturer strings** (e.g. `"Sienar Fleet Systems, Cyngus Spaceworks"`) are treated as one `<select>` option. Splitting compound strings into individual makers is out of scope.
- **Process-lifetime cache:** starships are cached until the server process restarts; there is no TTL or invalidation. Acceptable because the dataset is static canon.
- **Static single user:** one credential pair from env, no user store, no signup, no password hashing (static creds per challenge).
- **No CSRF token:** `SameSite=Lax` mitigates cross-site POSTs; a dedicated CSRF token is out of scope for a single-user demo.
- **`Secure` cookie flag omitted** so the app runs over plain `http://localhost`; it would be enabled behind TLS in production.
- **No loading state:** during the sub-second initial fetch the table renders headers with no rows. A spinner/skeleton was out of scope.

## D-8 — With more time

- Add a Playwright E2E for the full login → filter → logout flow and the 401/502 UI states.
- Enable the `Secure` cookie flag + an env-driven cookie config for a real TLS deployment.
- Add a short cache TTL (or manual refresh) so a SWAPI data correction can propagate without a restart.
- Surface a small loading indicator and an explicit retry button on the 502 error state.
- Split compound manufacturer strings into individual filter options (with a documented canonical mapping).

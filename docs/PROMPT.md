# PROMPT.md — paste this into Claude Code (one shot)

You are working in the sw-starships repo root.

READ FIRST, in this order, before writing any code:
1. CLAUDE.md  — hard rules (HR-1..HR-5), anti-cheat, report mode. Binding.
2. SPEC.md    — the contract. Implement exactly this. Nothing more, nothing less.
3. CODE-SIMPLICITY.md — binding style constraints (CS-1..CS-13).
4. docs/DECISIONS.md  — template you fill at STEP 6.

The SPEC is complete and all architecture decisions are already made. Do NOT ask questions unless you hit a hard blocker that makes the spec impossible to implement. Do NOT redesign.

EXECUTE IN ORDER:

STEP 0 — PLAN
Output a short ordered task list (in chat, not a file). Each task small and independently verifiable. Then proceed immediately.

STEP 1 — SCAFFOLD
Scaffold non-interactively in the current directory:
  pnpm create next-app@14 . --ts --app --eslint --no-tailwind --no-src-dir --import-alias "@/*" --use-pnpm
Then: pnpm add -D vitest
Add "test": "vitest run" to package.json scripts.
Create .env.example AND .env.local with:
  APP_USERNAME=admin
  APP_PASSWORD=starwars-2026
  SESSION_SECRET=<generate a random 32+ char string>
Delete scaffold noise you won't use (default page content, svg assets). Keep eslint defaults as-is.

STEP 2 — CORE LOGIC (TDD: failing test → implement → full output, per module)
lib/session.ts    — signSession, verifySession (SPEC §5). node:crypto only.
lib/credentials.ts — checkCredentials(username, password) against env.
lib/swapi.ts      — fetchStarships (SPEC §6: expanded=true, shape validation that throws, pagination cap 10, module-level cache via getStarships). Export mapSwapiResponse separately so it's testable pure.
lib/starships.ts  — uniqueManufacturers, filterByManufacturer (SPEC §8, §10).
Tests live next to code as *.test.ts. Mock global fetch with a realistic swapi.tech fixture. Never mock the function under test (HR-4 tautology rule).

STEP 3 — BFF ROUTES (SPEC §7)
app/api/login/route.ts, app/api/logout/route.ts, app/api/starships/route.ts.
Starships route: no/invalid cookie → 401 JSON; upstream failure → 502 JSON. Add the direct-handler test: no cookie → 401.

STEP 4 — UI (SPEC §8)
app/login/page.tsx — form, error text on 401.
app/page.tsx — server component session guard (redirect /login) wrapping one client component: table + select + client-side filter + empty state + 502 error state + logout button. Browser default styles only (HR-5).

STEP 5 — VERIFY
Run and paste FULL raw output of:
  pnpm test
  pnpm build
If anything fails: fix the real cause in production code. Never weaken a test (HR-4). If blocked, stop and report.

STEP 6 — DECISIONS + README + REPORT
Fill docs/DECISIONS.md (every section, concretely — D-5 must honestly separate what Daniel authored vs what you generated).
Write README.md per SPEC §11.
Output the final REPORT exactly as defined in CLAUDE.md "Report mode", including the manual smoke-test script and a suggested conventional commit message.
Then STOP. Do not run any mutating git command (HR-1).

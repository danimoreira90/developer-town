# sw-starships — CLAUDE.md

DeveloperTown coding challenge. Authenticated Star Wars starships table with manufacturer filter. BFF pattern.

## Read order (binding)
1. `SPEC.md` — the contract. Implement exactly this. Nothing more, nothing less.
2. `CODE-SIMPLICITY.md` — how code must look. Violations = rejected work.
3. `docs/DECISIONS.md` — template you fill at the end.

## Stack (fixed — do not deviate)
- Next.js 14 (App Router), TypeScript strict, pnpm, Node 20
- Vitest for unit tests
- Runtime deps: `next`, `react`, `react-dom` ONLY. Dev deps: `typescript`, `vitest`, `@types/*`, eslint defaults from create-next-app.
- No auth libraries. No fetch libraries. No state libraries. No CSS libraries. No SWAPI client libraries (challenge requirement).

## Hard Rules
- **HR-1 — Git.** You NEVER run mutating git commands (`add`, `commit`, `push`, `reset`, `checkout`, `restore`, `clean`, `rebase`). Daniel commits manually. Read-only git (`status`, `diff`, `log`) is allowed.
- **HR-2 — No SWAPI client libs.** Raw `fetch` only.
- **HR-3 — No new dependencies** beyond the approved list. If you believe one is needed: STOP, state why, wait for Daniel.
- **HR-4 — Test integrity.** Once a test is written and passing, never weaken it. Forbidden: `it.skip`, `it.only`, `xit`, `xdescribe`, softening assertions (`toBe(5)` → `toBeGreaterThan(0)`), deleting tests, mocks that return whatever the test expects (tautology). If a test seems wrong: STOP and report, do not adjust it to pass.
- **HR-5 — Stay in scope.** No extra features, no "while I was here" refactors, no styling beyond browser defaults.

## Anti-cheat discipline
- Verify before claiming done: run the real command, paste FULL raw output. Never paraphrase test output.
- Never fake or imply a passing state. Failures are reported honestly with the raw error.
- A hard failure stops the run: report it, do not improvise around it.

## Report mode (end of session)
Produce a final REPORT containing, in order:
1. File tree of what was created/changed.
2. FULL raw output of `pnpm test` and `pnpm build`.
3. `docs/DECISIONS.md` filled in.
4. Manual smoke-test script for Daniel: exact steps + expected results (login fail, login ok, table loads, filter works, reset works, logout, direct API hit without cookie → 401).
5. Suggested conventional commit message. You do NOT commit (HR-1).

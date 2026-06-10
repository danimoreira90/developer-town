# docs/DECISIONS.md

> Filled by the agent at end of session. This file is Daniel's interview talking-points sheet — DeveloperTown asks exactly these questions.

## D-1 — Architecture
Why single Next.js app as BFF (vs separate FE + API). Cite the trade-off accepted.

## D-2 — Authentication
Describe the HMAC cookie design: token format, timingSafeEqual, expiry, why no JWT/NextAuth lib, why no middleware.ts (Edge runtime vs node:crypto).

## D-3 — SWAPI strategy
The manufacturer trap (list endpoint vs detail), why `expanded=true`, the runtime shape validation, the 502 fail-loud path, pagination cap, in-memory process cache and why staleness is acceptable.

## D-4 — Filter placement
Why client-side filtering (data size, static dataset). What would change at 10k rows.

## D-5 — What was AI-generated vs human-authored
- Human (Daniel): the spec, all architecture decisions above, the hard constraints (CLAUDE.md, CODE-SIMPLICITY.md), review and manual commits.
- AI (Claude Code): list concretely what you typed — scaffold, which modules, which tests.
- List anything you (the agent) flagged, corrected, or had to decide within the spec's bounds.

## D-6 — Verification
How correctness was verified: test list with what each proves, build output, manual smoke script.

## D-7 — Known limitations
At minimum: compound manufacturer strings treated as one option; process-lifetime cache; static single user; no CSRF token (SameSite=Lax mitigates; acceptable for scope). Add anything discovered during the build.

## D-8 — With more time
Max 5 bullets. Honest, not aspirational fluff.

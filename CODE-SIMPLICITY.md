# CODE-SIMPLICITY.md

Binding constraints. Goal: code a senior reads in 5 minutes and finds nothing to delete. Clean Code (Martin) where it fights complexity; YAGNI everywhere. When DRY and SIMPLE conflict, SIMPLE wins.

## CS-1 — No layers for one consumer

One fetch does not need repository → service → controller. Newman: layers are for independent evolution; nothing here evolves independently.

```ts
// BAD — layer cake for 36 rows
class StarshipRepository { ... }
class StarshipService { constructor(private repo: StarshipRepository) {} ... }

// GOOD — one module, one function
export async function fetchStarships(): Promise<Starship[]> { ... }
```

## CS-2 — No interfaces with a single implementation

```ts
// BAD
interface ISessionService { sign(u: string): string; verify(t: string): Session | null }
class SessionService implements ISessionService { ... }

// GOOD
export function signSession(username: string): string { ... }
export function verifySession(token: string): Session | null { ... }
```

Extract an interface when the SECOND implementation exists, not before.

## CS-3 — No `utils.ts`, no `helpers.ts`

Bag files collect orphans. Every file is named for what it does: `session.ts`, `swapi.ts`, `starships.ts`. If you can't name the file specifically, the code doesn't know its job yet.

## CS-4 — Names reveal intent

Forbidden name fragments: `data`, `info`, `result`, `item`, `obj`, `process`, `handle`, `manage`, `helper`, `util` (loop-local `item`/`result` inside a 3-line body is tolerated).

```ts
// BAD
function processData(data: any) { ... }

// GOOD
function uniqueManufacturers(starships: Starship[]): string[] { ... }
```

## CS-5 — No premature configuration

No options objects, flags, or env vars for things with exactly one value. Hardcode the constant and NAME it.

```ts
// BAD
fetchStarships({ baseUrl, pageLimit, retries, timeoutMs })

// GOOD
const SWAPI_STARSHIPS_URL = "https://www.swapi.tech/api/starships?page=1&limit=100&expanded=true";
const MAX_PAGES = 10;
```

## CS-6 — Fail loudly, never swallow

```ts
// BAD — silent fallback hides the outage
try { return mapSwapiResponse(json); } catch { return []; }

// GOOD — let the route translate it to 502
if (!Array.isArray(json.result)) {
  throw new Error(`unexpected SWAPI shape: ${JSON.stringify(json).slice(0, 200)}`);
}
```

## CS-7 — Functions: small, one job, ≤ ~20 lines

If a function needs a comment to explain WHAT it does, split or rename it. Comments only for WHY (e.g. "timingSafeEqual prevents timing attacks").

## CS-8 — No barrel files, no index.ts re-exports

Import from the real module. Indirection without value.

## CS-9 — Plain React state only

`useState` + props. No context (nothing drills past 2 levels), no reducers, no state libraries. One client component owning `starships`, `error`, `selectedManufacturer` is the whole state model.

## CS-10 — No classes where a function does

This app needs zero classes. No DI containers, no singletons-as-classes. Module-level `let cache` IS the cache.

```ts
// GOOD — the entire caching layer
let cachedStarships: Starship[] | null = null;
export async function getStarships(): Promise<Starship[]> {
  if (!cachedStarships) cachedStarships = await fetchStarships();
  return cachedStarships;
}
```

## CS-11 — Rule of two

Extract shared code only when a SECOND real consumer exists. Until then, small duplication beats indirection.

## CS-12 — Delete, don't comment out

No commented-out code, no `// TODO`. Limitations and deferred ideas go in `docs/DECISIONS.md` → Known limitations.

## CS-13 — Dependency discipline

Every dependency is a liability you adopt. The approved list in CLAUDE.md is the entire budget. "It would be slightly more convenient" is not a reason.

## Self-check before reporting done

```
[ ] Could a senior delete any file/abstraction without losing behavior? → delete it now
[ ] Any name on the forbidden list? → rename
[ ] Any catch that hides a failure? → surface it
[ ] Any interface/class/option with one consumer/impl/value? → inline it
```

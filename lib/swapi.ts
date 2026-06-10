export type Starship = {
  id: string;
  name: string;
  model: string;
  manufacturer: string; // raw SWAPI string, trimmed
  starshipClass: string;
};

const SWAPI_STARSHIPS_URL =
  "https://www.swapi.tech/api/starships?page=1&limit=100&expanded=true";
const MAX_PAGES = 10;

export function mapSwapiResponse(payload: unknown): Starship[] {
  const results = (payload as { results?: unknown }).results;
  if (!Array.isArray(results)) {
    throw new Error(`unexpected SWAPI shape: ${JSON.stringify(payload).slice(0, 200)}`);
  }
  return results.map(toStarship);
}

function toStarship(entry: unknown): Starship {
  const properties = (entry as { properties?: unknown }).properties;
  if (!properties || typeof properties !== "object") {
    throw new Error("SWAPI entry is missing properties");
  }
  const fields = properties as Record<string, unknown>;
  if (typeof fields.name !== "string" || typeof fields.manufacturer !== "string") {
    throw new Error("SWAPI entry is missing name/manufacturer strings");
  }
  return {
    id: String((entry as { uid?: unknown }).uid ?? ""),
    name: fields.name,
    model: asString(fields.model),
    manufacturer: fields.manufacturer.trim(),
    starshipClass: asString(fields.starship_class),
  };
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export async function fetchStarships(): Promise<Starship[]> {
  const starships: Starship[] = [];
  let url: string | null = SWAPI_STARSHIPS_URL;
  let page = 0;

  while (url && page < MAX_PAGES) {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`SWAPI request failed: ${response.status}`);
    }
    const payload = await response.json();
    starships.push(...mapSwapiResponse(payload));
    url = nextPageUrl(payload);
    page += 1;
  }

  return starships;
}

function nextPageUrl(payload: unknown): string | null {
  const next = (payload as { next?: unknown }).next;
  return typeof next === "string" ? next : null;
}

// Module-level cache: the dataset is static film canon, so one fetch per
// server process is enough; staleness is a non-issue (see docs/DECISIONS.md D-3).
let cachedStarships: Starship[] | null = null;

export async function getStarships(): Promise<Starship[]> {
  if (!cachedStarships) cachedStarships = await fetchStarships();
  return cachedStarships;
}

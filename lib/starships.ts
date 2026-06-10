import type { Starship } from "./swapi";

// Sentinel value for the "All manufacturers" select option.
export const ALL_MANUFACTURERS = "all";

export function uniqueManufacturers(starships: Starship[]): string[] {
  const manufacturers = new Set(starships.map((starship) => starship.manufacturer.trim()));
  return Array.from(manufacturers).sort((a, b) => a.localeCompare(b));
}

export function filterByManufacturer(
  starships: Starship[],
  manufacturer: string,
): Starship[] {
  if (manufacturer === ALL_MANUFACTURERS) return starships;
  return starships.filter((starship) => starship.manufacturer.trim() === manufacturer);
}

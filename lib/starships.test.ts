import { describe, expect, it } from "vitest";
import type { Starship } from "./swapi";
import { ALL_MANUFACTURERS, filterByManufacturer, uniqueManufacturers } from "./starships";

const ship = (id: string, manufacturer: string): Starship => ({
  id,
  name: `name-${id}`,
  model: `model-${id}`,
  manufacturer,
  starshipClass: `class-${id}`,
});

const ships: Starship[] = [
  ship("1", "Kuat Drive Yards"),
  ship("2", "  Corellian Engineering Corporation  "),
  ship("3", "Kuat Drive Yards"),
  ship("4", "Corellian Engineering Corporation"),
];

describe("uniqueManufacturers", () => {
  it("trims, dedupes, and sorts alphabetically", () => {
    expect(uniqueManufacturers(ships)).toEqual([
      "Corellian Engineering Corporation",
      "Kuat Drive Yards",
    ]);
  });

  it("returns an empty list for no starships", () => {
    expect(uniqueManufacturers([])).toEqual([]);
  });
});

describe("filterByManufacturer", () => {
  it("returns only starships matching the selected manufacturer", () => {
    const filtered = filterByManufacturer(ships, "Kuat Drive Yards");
    expect(filtered.map((s) => s.id)).toEqual(["1", "3"]);
  });

  it("matches ignoring surrounding whitespace on the stored value", () => {
    const filtered = filterByManufacturer(ships, "Corellian Engineering Corporation");
    expect(filtered.map((s) => s.id)).toEqual(["2", "4"]);
  });

  it("returns everything for the ALL sentinel", () => {
    expect(filterByManufacturer(ships, ALL_MANUFACTURERS)).toHaveLength(4);
  });
});

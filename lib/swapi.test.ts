import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchStarships, mapSwapiResponse } from "./swapi";

// Shape mirrors the real swapi.tech `?expanded=true` response: top-level `results`,
// each entry `{ uid, properties: { name, model, manufacturer, starship_class } }`,
// with a `next` URL driving pagination.
const page1 = {
  message: "ok",
  total_records: 3,
  total_pages: 2,
  previous: null,
  next: "https://www.swapi.tech/api/starships?page=2&limit=100&expanded=true",
  results: [
    {
      uid: "2",
      _id: "5f63a36eee9fd7000499be25",
      properties: {
        name: "CR90 corvette",
        model: "CR90 corvette",
        manufacturer: "  Corellian Engineering Corporation  ",
        starship_class: "corvette",
      },
    },
    {
      uid: "3",
      properties: {
        name: "Star Destroyer",
        model: "Imperial I-class Star Destroyer",
        manufacturer: "Kuat Drive Yards",
        starship_class: "Star Destroyer",
      },
    },
  ],
};

const page2 = {
  message: "ok",
  total_records: 3,
  total_pages: 2,
  previous: "https://www.swapi.tech/api/starships?page=1&limit=100&expanded=true",
  next: null,
  results: [
    {
      uid: "5",
      properties: {
        name: "Sentinel-class landing craft",
        model: "Sentinel-class landing craft",
        manufacturer: "Sienar Fleet Systems, Cyngus Spaceworks",
        starship_class: "landing craft",
      },
    },
  ],
};

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("mapSwapiResponse", () => {
  it("maps a valid payload to Starship[] and trims the manufacturer", () => {
    expect(mapSwapiResponse(page1)).toEqual([
      {
        id: "2",
        name: "CR90 corvette",
        model: "CR90 corvette",
        manufacturer: "Corellian Engineering Corporation",
        starshipClass: "corvette",
      },
      {
        id: "3",
        name: "Star Destroyer",
        model: "Imperial I-class Star Destroyer",
        manufacturer: "Kuat Drive Yards",
        starshipClass: "Star Destroyer",
      },
    ]);
  });

  it("throws when an entry is missing properties.manufacturer", () => {
    const broken = {
      results: [{ uid: "9", properties: { name: "Mystery", model: "m", starship_class: "c" } }],
    };
    expect(() => mapSwapiResponse(broken)).toThrow();
  });

  it("throws when results is not an array", () => {
    expect(() => mapSwapiResponse({ results: null })).toThrow();
    expect(() => mapSwapiResponse({})).toThrow();
  });
});

describe("fetchStarships", () => {
  it("follows the next page and merges results", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(page1))
      .mockResolvedValueOnce(jsonResponse(page2));
    vi.stubGlobal("fetch", fetchMock);

    const starships = await fetchStarships();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(starships).toHaveLength(3);
    expect(starships[2].name).toBe("Sentinel-class landing craft");
    expect(starships[0].manufacturer).toBe("Corellian Engineering Corporation");
  });

  it("throws when SWAPI responds with a non-ok status", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ error: "boom" }, 503)));
    await expect(fetchStarships()).rejects.toThrow();
  });
});

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ALL_MANUFACTURERS,
  filterByManufacturer,
  uniqueManufacturers,
} from "@/lib/starships";
import type { Starship } from "@/lib/swapi";

export default function StarshipsTable() {
  const router = useRouter();
  const [starships, setStarships] = useState<Starship[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selectedManufacturer, setSelectedManufacturer] = useState(ALL_MANUFACTURERS);

  useEffect(() => {
    let active = true;
    fetch("/api/starships")
      .then(async (response) => {
        if (response.status === 401) {
          router.push("/login");
          return;
        }
        if (!response.ok) {
          if (active) setError("Could not load starships. Please try again later.");
          return;
        }
        const body = (await response.json()) as { starships: Starship[] };
        if (active) setStarships(body.starships);
      })
      .catch(() => {
        if (active) setError("Could not load starships. Please try again later.");
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  if (error) {
    return (
      <main>
        <p>{error}</p>
        <button onClick={logout}>Log out</button>
      </main>
    );
  }

  const manufacturers = uniqueManufacturers(starships);
  const visible = filterByManufacturer(starships, selectedManufacturer);
  const filteredEmpty = starships.length > 0 && visible.length === 0;

  return (
    <main>
      <h1>Starships</h1>
      <button onClick={logout}>Log out</button>
      <p>
        <label htmlFor="manufacturer">Manufacturer: </label>
        <select
          id="manufacturer"
          value={selectedManufacturer}
          onChange={(event) => setSelectedManufacturer(event.target.value)}
        >
          <option value={ALL_MANUFACTURERS}>All manufacturers</option>
          {manufacturers.map((manufacturer) => (
            <option key={manufacturer} value={manufacturer}>
              {manufacturer}
            </option>
          ))}
        </select>
      </p>
      {filteredEmpty ? (
        <p>No starships for this manufacturer.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Model</th>
              <th>Manufacturer</th>
              <th>Class</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((starship) => (
              <tr key={starship.id}>
                <td>{starship.name}</td>
                <td>{starship.model}</td>
                <td>{starship.manufacturer}</td>
                <td>{starship.starshipClass}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}

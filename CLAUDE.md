# Westchester County, NY — Residential Building Permits

## Architecture

- **Frontend**: React + TypeScript, bundled with Vite (localhost:5173)
- **Proxy server**: Express (localhost:3001) forwards requests to Census Bureau BPS API and TIGERweb, avoiding CORS issues
- **Start command**: `npm run start:all` runs both frontend and proxy concurrently via `concurrently`

## Data Sources

### Census BPS (Building Permits Survey)
Per-municipality permit data fetched through the proxy:

| Route | Source | Purpose |
|-------|--------|---------|
| `/api/bps-towns/:year` | `ne{year}a.txt` (NE Region place-level) | All 24 Westchester municipalities for a given year |
| `/api/bps/:year` | Same file | Lewisboro only (legacy endpoint) |
| `/api/bps-county/:year` | `co{year}a.txt` (county-level) | Westchester County total permits (used for the chart's orange line) |

### TIGERweb (Census Boundary Service)

| Route | Purpose |
|-------|---------|
| `/api/boundary/westchester-towns` | GeoJSON polygons for all 25 Westchester County subdivisions (19 towns + 6 cities) |
| `/api/boundary/lewisboro` | Lewisboro only (legacy endpoint) |

If TIGERweb is unreachable, the server falls back to a hardcoded Lewisboro polygon defined in `server.js`.

## Municipality List (24 clickable areas)

The `WESTCHESTER_TOWNS` constant in `src/towns.ts` defines all municipalities. The `resolveTownName()` function in `Map.tsx` strips Census suffixes (" town", " city", " village") from GeoJSON feature names before matching against this list.

### Towns (19)
| Name | FIPS | BPS search term |
|------|------|-----------------|
| Bedford | 04847 | `bedford town` |
| Cortlandt | 17464 | `cortlandt town` |
| Eastchester | 22202 | `eastchester town` |
| Greenburgh | 30290 | `greenburgh town` |
| Harrison | 32511 | `harrison village` |
| Lewisboro | 42026 | `lewisboro town` |
| Mamaroneck | 44633 | `mamaroneck town` |
| Mount Kisco | 48846 | `mount kisco village` |
| Mount Pleasant | 49330 | `mount pleasant town` |
| New Castle | 49902 | `new castle town` |
| North Castle | 51956 | `north castle town` |
| North Salem | 52495 | `north salem town` |
| Ossining | 55266 | `ossining town` |
| Pelham | 56781 | `pelham village` |
| Pound Ridge | 59476 | `pound ridge town` |
| Rye | 64529 | `rye town` |
| Scarsdale | 65310 | `scarsdale town` |
| Somers | 68759 | `somers town` |
| Yorktown | 84264 | `yorktown town` |

### Cities (5)
| Name | FIPS | BPS search term |
|------|------|-----------------|
| Mount Vernon | 49121 | `mount vernon` |
| New Rochelle | 50617 | `new rochelle` |
| Peekskill | 56979 | `peekskill` |
| White Plains | 81677 | `white plains` |
| Yonkers | 84000 | `yonkers` |

Cities use bare names (no suffix) for BPS matching because the Census CSV lists them without " city".

## Key Files

| File | Purpose |
|------|---------|
| `server.js` | Express proxy with 5 endpoints (see routes above); includes `WESTCHESTER_TOWNS` search list, CSV parser with quote handling, TIGERweb fallback boundary |
| `src/towns.ts` | `WESTCHESTER_TOWNS` constant (name + FIPS) and `TOWN_NAMES` array |
| `src/types.ts` | TypeScript types: `PermitRecord`, `WestchesterRecord`, `PermitFilter`, `TownPermitData` |
| `src/api.ts` | API client; `fetchAllTownPermits()` batches year requests (concurrency of 8) for all towns; `fetchWestchesterPermits()` for county totals; `fetchTownBoundaries()` for map polygons; includes hardcoded Westchester fallback data |
| `src/App.tsx` | Top-level component; manages `selectedTown`, `selectedYear`, and `filter` state; header updates to show selected town name |
| `src/Map.tsx` | Leaflet map showing all 24 municipality boundaries; selected town highlighted blue, others neutral gray; click to select; `resolveTownName()` strips Census name suffixes |
| `src/Chart.tsx` | Recharts ComposedChart — selected town bars (left axis) + Westchester County line (right axis); labels update dynamically |
| `src/InfoPanel.tsx` | Detail panel showing permit breakdown and YoY % change (**not rendered** — implemented but not included in App.tsx) |
| `src/YearSlider.tsx` | Range slider with play/pause animation (**not rendered** — implemented but not included in App.tsx) |
| `src/index.css` | All styles (single CSS file) |

## Known Quirks

- **Rye dual boundaries** — TIGERweb returns both "Rye city" and "Rye town" as separate polygons; both resolve to `Rye` and share the same BPS data series
- **Suppressed data** — Census BPS data is sparse/suppressed for small towns (especially post-2005); years without data are marked `suppressed: true`
- **Chart click handler not wired** — `App.tsx` passes `onYearClick` to `Chart`, but `Chart` doesn't attach click events to bars
- **Westchester filter mismatch** — filter buttons switch the selected town between total/single/multi-family, but the Westchester County line always shows total permits regardless of filter
- **InfoPanel and YearSlider not rendered** — both components exist but are not included in App.tsx
- **Data range** — fetches 1990 through last full calendar year

## Working as of 2026-03-10

- All 24 municipalities rendering on the map with clickable boundaries
- Clicking a town selects it, updates the header, chart, and map overlay
- CSV parsing handles quoted fields correctly (fixed comma-in-quotes bug)
- TIGERweb boundary endpoint returns all 25 county subdivisions with server-side fallback
- Westchester County total line displays on chart alongside selected town bars

## Next Features Planned

- Permits per capita using Census population estimates
- Median home price overlay from ACS table B25077
- Toggleable chart layers (show/hide Westchester line, per-capita mode)
- Search box to find a town by name or zip code

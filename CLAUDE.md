# Westchester County, NY — Residential Building Permits

## Architecture

- **Frontend**: React 19 + TypeScript, bundled with Vite 7 (localhost:5173)
- **Proxy server**: Express (localhost:3001) forwards requests to Census Bureau APIs (BPS, PEP, ACS, TIGERweb), avoiding CORS issues
- **Start command**: `npm run start:all` runs both frontend and proxy concurrently via `concurrently`
- **Layout**: Side-by-side — choropleth map (left) and chart (right), with a search box in the header

## Data Sources

### Census BPS (Building Permits Survey)
Per-municipality permit data fetched through the proxy:

| Route | Source | Purpose |
|-------|--------|---------|
| `/api/bps-towns/:year` | `ne{year}a.txt` (NE Region place-level) | All 24 Westchester municipalities for a given year |
| `/api/bps/:year` | Same file | Lewisboro only (legacy endpoint, unused) |
| `/api/bps-county/:year` | `co{year}a.txt` (county-level) | Westchester County total permits (chart's orange line) |

### Census Population (PEP, Decennial, ACS)

| Route | Sources | Purpose |
|-------|---------|---------|
| `/api/population` | PEP intercensal 2000–2009, PEP vintage 2019 (2010–2019), decennial 1990/2000/2010/2020, ACS 5-year 2020–current | Per-town population by year; 1991–1999 interpolated between decennial anchors |

### ACS Median Home Value (Table B25077)

| Route | Sources | Purpose |
|-------|---------|---------|
| `/api/home-values` | ACS 5-year 2009–current + Decennial 2000 SF3 (H085001) with hardcoded fallback | Median home value per town per year |

### TIGERweb (Census Boundary Service)

| Route | Purpose |
|-------|---------|
| `/api/boundary/westchester-towns` | GeoJSON polygons for all 25 Westchester County subdivisions (19 towns + 6 cities) |
| `/api/boundary/lewisboro` | Lewisboro only (legacy endpoint) |

If TIGERweb is unreachable, the server falls back to a hardcoded Lewisboro polygon defined in `server.js`.

### Zip Code Lookup

| Route | Purpose |
|-------|---------|
| `/api/zip-to-town/:zip` | Maps 5-digit zip to municipality name (hardcoded table of ~130 zips) |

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
| `server.js` | Express proxy with 7 endpoints; CSV parser with quote handling; population interpolation logic; SF3 2000 home value fallback; TIGERweb fallback boundary; zip-to-town mapping |
| `src/towns.ts` | `WESTCHESTER_TOWNS` constant (name + FIPS) and `TOWN_NAMES` array |
| `src/types.ts` | TypeScript types: `PermitRecord`, `WestchesterRecord`, `PermitFilter`, `TownPermitData`, `PopulationEntry`, `PopulationData`, `HomeValueData` |
| `src/api.ts` | API client with 7 functions; `fetchAllTownPermits()` batches year requests (concurrency 8); includes hardcoded Westchester fallback data; graceful degradation for population/home-value APIs |
| `src/App.tsx` | Top-level component; manages `selectedTown`, `selectedYear`, `populationData`, `homeValueData`, `flyTrigger` state; renders SearchBox, Map, Chart |
| `src/Map.tsx` | Leaflet choropleth map; green gradient by permits-per-1k-residents; selected town highlighted blue; click to select; hover popups with permit stats; `FlyToTown` sub-component for animated navigation |
| `src/Chart.tsx` | Recharts ComposedChart with 5 toggleable series: single-family bars, multi-family bars (stacked, left axis), Westchester County line (right axis), per-1k-residents line (right axis, hollow dots for interpolated years), median home value line (right axis); custom tooltip with "(est.)" labels |
| `src/SearchBox.tsx` | Autocomplete search by town name, hamlet/village name, or zip code; keyboard navigation; triggers map fly-to on selection |
| `src/westchester-lookup.ts` | Maps 100+ place names (hamlets, villages, CDPs) and ~130 zip codes to the 24 municipalities |
| `src/InfoPanel.tsx` | Detail panel showing permit breakdown and YoY % change (**not rendered** — implemented but not included in App.tsx) |
| `src/YearSlider.tsx` | Range slider with play/pause animation (**not rendered** — implemented but not included in App.tsx) |
| `src/index.css` | All styles (single CSS file) |

## Chart Details

The chart renders 5 data series, each toggleable via legend buttons:

| Series | Type | Y-Axis | Color | Notes |
|--------|------|--------|-------|-------|
| Single-Family | Stacked bar | Left (Permits) | Blue (#3b82f6) | |
| Multi-Family | Stacked bar | Left (Permits) | Purple (#8b5cf6) | Stacked on top of single-family |
| Westchester County | Line | Right (orange) | Orange (#f97316) | County-wide total, formatted as "Xk" |
| Per 1k Residents | Line | Right (green) | Green (#10b981) | Filled dots = actual census data; hollow dots = interpolated; tooltip shows "(est.)" for interpolated years |
| Median Home Value | Line | Right (red) | Rose (#e11d48) | Formatted as "$Xk" or "$X.XM" |

## Map Choropleth

- Green gradient from `#e5f5e0` (low) to `#1a7a2e` (high) based on permits per 1,000 residents
- Gray (`#d1d5db`) for towns with no data
- Selected town: blue outline (weight 3); others: gray outline (weight 1.5)
- Hover popups show town name, year, permit count, and per-capita rate
- Legend shows min/max per-capita range

## Known Quirks

- **Rye dual boundaries** — TIGERweb returns both "Rye city" and "Rye town" as separate polygons; both resolve to `Rye` and share the same BPS data series
- **Suppressed data** — Census BPS data is sparse/suppressed for small towns (especially post-2005); years without data are marked `suppressed: true`
- **Chart click handler not wired** — `App.tsx` passes `onYearClick` to `Chart`, and `Chart` has `handleChartClick`, but clicking doesn't update selectedYear in App
- **InfoPanel and YearSlider not rendered** — both components exist but are not included in App.tsx
- **Per-capita computed in two places** — `Map.tsx` and `Chart.tsx` each compute permits-per-1k independently (same formula)
- **Zip-to-town server endpoint unused** — `/api/zip-to-town` exists on server but frontend uses the hardcoded `westchester-lookup.ts` instead
- **Data range** — fetches 1990 through last full calendar year

## Development History

### Commit 1 — Initial app (`155fb13`, 2026-03-09)
- Single-town (Lewisboro) building permits viewer
- Express proxy for Census BPS data and TIGERweb boundary
- Basic Recharts bar chart and Leaflet map

### Commit 2 — Multi-town expansion (`9a9c142`, 2026-03-10)
- Expanded to all 24 Westchester municipalities
- Choropleth map with per-capita coloring
- Stacked bars (single-family + multi-family) with Westchester County overlay line
- Multiple Y-axes on chart
- Search box with place name and zip code autocomplete
- Server-side caching and CSV quote-handling fix

### Commit 3 — Population interpolation & home values (`2c2e9da`, 2026-03-11)
- Added population data from decennial census (1990, 2000, 2010, 2020) with interpolation for 1991–1999
- Added PEP intercensal (2000–2009), PEP vintage 2019 (2010–2019), ACS 5-year (2020+) population sources
- Added median home value line from ACS Table B25077 (2009+) and Census 2000 SF3
- Hardcoded SF3 2000 fallback for unreliable API
- Per-capita line unified into single continuous series with hollow dots for interpolated years
- Chart legend toggles for all 5 series
- `PopulationEntry` type with `{ pop, interpolated }` structure

## Next Features Planned

- Toggleable chart layers refinements (show/hide individual series combinations)
- Wire chart click handler to actually update selectedYear
- Render InfoPanel and/or YearSlider components
- Additional data overlays (e.g., permits per housing unit)

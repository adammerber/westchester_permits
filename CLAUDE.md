# Lewisboro, NY — Residential Building Permits

## Architecture

- **Frontend**: React + TypeScript, bundled with Vite (localhost:5175)
- **Backend**: Express proxy server (localhost:3001) that forwards requests to the Census Bureau BPS API and TIGERweb, avoiding CORS issues
- **Start command**: `npm run start:all` runs both frontend and proxy concurrently

## Key Files

| File | Purpose |
|------|---------|
| `server.js` | Express proxy with three endpoints: `/api/bps/:year` (Lewisboro permits), `/api/bps-county/:year` (Westchester permits), `/api/boundary/lewisboro` (TIGERweb boundary GeoJSON) |
| `src/App.tsx` | Top-level component; fetches all permit data on mount, manages `selectedYear` and `filter` state |
| `src/api.ts` | API client; batches year requests (concurrency of 8), includes hardcoded Westchester fallback data |
| `src/Map.tsx` | Leaflet map with Lewisboro boundary polygon and permit count overlay |
| `src/Chart.tsx` | Recharts ComposedChart — Lewisboro bars (left axis) + Westchester County line (right axis) |
| `src/InfoPanel.tsx` | Detail panel showing permit breakdown and YoY % change |
| `src/YearSlider.tsx` | Range slider with play/pause animation for year selection |
| `src/types.ts` | TypeScript types: `PermitRecord`, `WestchesterRecord`, `PermitFilter` |
| `src/index.css` | All styles (single CSS file) |

## Data Sources

- **Census BPS**: `https://www2.census.gov/econ/bps/Place/Northeast%20Region/ne{year}a.txt` for Lewisboro (state FIPS 36, matched by name), `co{year}a.txt` for Westchester (county FIPS 119)
- **TIGERweb**: Census boundary service for Lewisboro town polygon; hardcoded fallback polygon if the API fails

## Known Issues

- **`InfoPanel` and `YearSlider` are not rendered** — both components are implemented but not included in `App.tsx`
- **Chart click handler not wired up** — `App.tsx` passes `onYearClick` to `Chart`, but `Chart` doesn't attach click events to the bars, so clicking the chart does nothing
- **Westchester filter mismatch** — the filter buttons switch Lewisboro between total/single/multi-family, but the Westchester line always shows total permits regardless of filter
- **Data range** — fetches 1990 through last full calendar year; years where Lewisboro data is missing are marked as `suppressed`

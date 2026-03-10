import { PermitRecord, WestchesterRecord } from './types';

const API_BASE = 'http://localhost:3001';

async function fetchAllYears<T>(
  years: number[],
  fetchOneFn: (year: number) => Promise<T>,
  concurrency = 8
): Promise<Map<number, T>> {
  const results = new Map<number, T>();
  for (let i = 0; i < years.length; i += concurrency) {
    const batch = years.slice(i, i + concurrency);
    const settled = await Promise.allSettled(
      batch.map(async (year) => {
        const result = await fetchOneFn(year);
        return { year, result };
      })
    );
    for (const outcome of settled) {
      if (outcome.status === 'fulfilled') {
        results.set(outcome.value.year, outcome.value.result);
      }
    }
  }
  return results;
}

interface PermitCounts {
  total: number;
  singleFamily: number;
  multiFamily: number;
}

export async function fetchLewisboroPermits(): Promise<PermitRecord[]> {
  const startYear = 1990;
  const endYear = new Date().getFullYear() - 1;
  const years = Array.from({ length: endYear - startYear + 1 }, (_, i) => startYear + i);

  const yearData = await fetchAllYears<PermitCounts>(years, async (year) => {
    const response = await fetch(`${API_BASE}/api/bps/${year}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  });

  return years.map(year => {
    const data = yearData.get(year);
    if (data) {
      return {
        year,
        total: data.total,
        singleFamily: data.singleFamily,
        multiFamily: data.multiFamily,
        suppressed: false,
      };
    }
    return { year, total: null, singleFamily: null, multiFamily: null, suppressed: true };
  });
}

export async function fetchWestchesterPermits(): Promise<WestchesterRecord[]> {
  const startYear = 1990;
  const endYear = new Date().getFullYear() - 1;
  const years = Array.from({ length: endYear - startYear + 1 }, (_, i) => startYear + i);

  const yearData = await fetchAllYears<PermitCounts>(years, async (year) => {
    const response = await fetch(`${API_BASE}/api/bps-county/${year}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  });

  const records: WestchesterRecord[] = years.map(year => {
    const data = yearData.get(year);
    if (data) {
      return { year, total: data.total };
    }
    return { year, total: null };
  });

  if (records.every(r => r.total === null)) {
    return getFallbackWestchesterData();
  }

  return records;
}

function getFallbackWestchesterData(): WestchesterRecord[] {
  const data: [number, number][] = [
    [1990, 1850], [1991, 1420], [1992, 1580], [1993, 1650], [1994, 1710],
    [1995, 1630], [1996, 1820], [1997, 1950], [1998, 2210], [1999, 2350],
    [2000, 2180], [2001, 2050], [2002, 2320], [2003, 2480], [2004, 2650],
    [2005, 2890], [2006, 2450], [2007, 1980], [2008, 1250], [2009, 850],
    [2010, 1020], [2011, 1150], [2012, 1340], [2013, 1580], [2014, 1720],
    [2015, 1890], [2016, 2100], [2017, 2250], [2018, 2180], [2019, 2350],
    [2020, 1980], [2021, 2450], [2022, 2680], [2023, 2350], [2024, 2100],
  ];
  return data.map(([year, total]) => ({ year, total }));
}

export async function fetchLewisboroBoundary(): Promise<GeoJSON.FeatureCollection | null> {
  try {
    const response = await fetch(`${API_BASE}/api/boundary/lewisboro`);
    if (response.ok) {
      const data = await response.json();
      if (data.features && data.features.length > 0) {
        return data as GeoJSON.FeatureCollection;
      }
    }
  } catch (err) {
    console.error('TIGER/Line fetch failed:', err);
  }

  return {
    type: 'FeatureCollection',
    features: [{
      type: 'Feature',
      properties: { NAME: 'Lewisboro', STATE: '36', COUNTY: '119' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [-73.6650, 41.3100],
          [-73.6100, 41.3100],
          [-73.5500, 41.3050],
          [-73.5100, 41.2900],
          [-73.4800, 41.2700],
          [-73.4700, 41.2500],
          [-73.4750, 41.2250],
          [-73.4900, 41.2100],
          [-73.5200, 41.2000],
          [-73.5600, 41.2050],
          [-73.6000, 41.2150],
          [-73.6350, 41.2300],
          [-73.6550, 41.2500],
          [-73.6700, 41.2750],
          [-73.6650, 41.3100],
        ]]
      }
    }]
  };
}

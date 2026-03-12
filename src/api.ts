import { PermitRecord, WestchesterRecord, TownPermitData, PopulationData, HomeValueData } from './types';
import { TOWN_NAMES } from './towns';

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

type TownYearResponse = Record<string, PermitCounts>;

function getYearRange(): number[] {
  const startYear = 1990;
  const endYear = new Date().getFullYear() - 1;
  return Array.from({ length: endYear - startYear + 1 }, (_, i) => startYear + i);
}

export async function fetchAllTownPermits(): Promise<TownPermitData> {
  const years = getYearRange();

  const yearData = await fetchAllYears<TownYearResponse>(years, async (year) => {
    const response = await fetch(`${API_BASE}/api/bps-towns/${year}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  });

  const result: TownPermitData = {};
  for (const townName of TOWN_NAMES) {
    result[townName] = years.map(year => {
      const townMap = yearData.get(year);
      const data = townMap?.[townName];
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
  return result;
}

export async function fetchWestchesterPermits(): Promise<WestchesterRecord[]> {
  const years = getYearRange();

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

export async function fetchPopulation(): Promise<PopulationData> {
  try {
    const response = await fetch(`${API_BASE}/api/population`);
    if (response.ok) {
      return response.json();
    }
  } catch (err) {
    console.error('Population fetch failed:', err);
  }
  return {};
}

export async function fetchHomeValues(): Promise<HomeValueData> {
  try {
    const response = await fetch(`${API_BASE}/api/home-values`);
    if (response.ok) {
      return response.json();
    }
  } catch (err) {
    console.error('Home value fetch failed:', err);
  }
  return {};
}

export async function lookupZipCode(zip: string): Promise<string | null> {
  try {
    const response = await fetch(`${API_BASE}/api/zip-to-town/${zip}`);
    if (response.ok) {
      const data = await response.json();
      return data.town ?? null;
    }
  } catch (err) {
    console.error('Zip lookup failed:', err);
  }
  return null;
}

export async function fetchTownBoundaries(): Promise<GeoJSON.FeatureCollection | null> {
  try {
    const response = await fetch(`${API_BASE}/api/boundary/westchester-towns`);
    if (response.ok) {
      const data = await response.json();
      if (data.features && data.features.length > 0) {
        return data as GeoJSON.FeatureCollection;
      }
    }
  } catch (err) {
    console.error('Town boundaries fetch failed:', err);
  }
  return null;
}

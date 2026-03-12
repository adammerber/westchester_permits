const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3001;

app.use(cors());

const CENSUS_BASE = 'https://www2.census.gov/econ/bps';

const WESTCHESTER_TOWNS = [
  { name: 'Bedford', search: 'bedford town' },
  { name: 'Cortlandt', search: 'cortlandt town' },
  { name: 'Eastchester', search: 'eastchester town' },
  { name: 'Greenburgh', search: 'greenburgh town' },
  { name: 'Harrison', search: 'harrison village' },
  { name: 'Lewisboro', search: 'lewisboro town' },
  { name: 'Mamaroneck', search: 'mamaroneck town' },
  { name: 'Mount Kisco', search: 'mount kisco village' },
  { name: 'Mount Pleasant', search: 'mount pleasant town' },
  { name: 'Mount Vernon', search: 'mount vernon' },
  { name: 'New Castle', search: 'new castle town' },
  { name: 'New Rochelle', search: 'new rochelle' },
  { name: 'North Castle', search: 'north castle town' },
  { name: 'North Salem', search: 'north salem town' },
  { name: 'Ossining', search: 'ossining town' },
  { name: 'Peekskill', search: 'peekskill' },
  { name: 'Pelham', search: 'pelham village' },
  { name: 'Pound Ridge', search: 'pound ridge town' },
  { name: 'Rye', search: 'rye' },
  { name: 'Scarsdale', search: 'scarsdale town' },
  { name: 'Somers', search: 'somers town' },
  { name: 'White Plains', search: 'white plains' },
  { name: 'Yonkers', search: 'yonkers' },
  { name: 'Yorktown', search: 'yorktown town' },
];

function parseCsvRow(line) {
  const fields = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

function parseCsvRows(text) {
  const lines = text.split('\n').filter(l => l.trim() !== '');
  return lines.slice(2).map(parseCsvRow);
}

function extractPermitCounts(row) {
  const tail = row.slice(-24);
  const oneUnit = parseInt(tail[0]) || 0;
  const twoUnit = parseInt(tail[3]) || 0;
  const threeToFour = parseInt(tail[6]) || 0;
  const fivePlus = parseInt(tail[9]) || 0;
  const singleFamily = oneUnit;
  const multiFamily = twoUnit + threeToFour + fivePlus;
  return { total: singleFamily + multiFamily, singleFamily, multiFamily };
}

function findTownRow(rows, searchTerm) {
  return rows.find(r =>
    r[1] === '36' && r.some(f => f.toLowerCase() === searchTerm)
  );
}

// Fetch permit data for all Westchester towns in a given year
app.get('/api/bps-towns/:year', async (req, res) => {
  const year = parseInt(req.params.year);
  if (isNaN(year) || year < 1980 || year > 2100) {
    return res.status(400).json({ error: 'Invalid year' });
  }

  try {
    const url = `${CENSUS_BASE}/Place/Northeast%20Region/ne${year}a.txt`;
    const response = await fetch(url);
    if (!response.ok) {
      return res.status(response.status).json({ error: `Census returned ${response.status}` });
    }

    const text = await response.text();
    const rows = parseCsvRows(text);
    const results = {};

    for (const town of WESTCHESTER_TOWNS) {
      const row = findTownRow(rows, town.search);
      if (row) {
        results[town.name] = extractPermitCounts(row);
      }
    }

    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Keep single-town endpoint for backwards compatibility
app.get('/api/bps/:year', async (req, res) => {
  const year = parseInt(req.params.year);
  if (isNaN(year) || year < 1980 || year > 2100) {
    return res.status(400).json({ error: 'Invalid year' });
  }

  try {
    const url = `${CENSUS_BASE}/Place/Northeast%20Region/ne${year}a.txt`;
    const response = await fetch(url);
    if (!response.ok) {
      return res.status(response.status).json({ error: `Census returned ${response.status}` });
    }

    const text = await response.text();
    const rows = parseCsvRows(text);
    const row = findTownRow(rows, 'lewisboro town');

    if (!row) {
      return res.status(404).json({ error: 'Lewisboro row not found' });
    }

    res.json(extractPermitCounts(row));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/bps-county/:year', async (req, res) => {
  const year = parseInt(req.params.year);
  if (isNaN(year) || year < 1980 || year > 2100) {
    return res.status(400).json({ error: 'Invalid year' });
  }

  try {
    const url = `${CENSUS_BASE}/County/co${year}a.txt`;
    const response = await fetch(url);
    if (!response.ok) {
      return res.status(response.status).json({ error: `Census returned ${response.status}` });
    }

    const text = await response.text();
    const rows = parseCsvRows(text);
    const row = rows.find(r => r[1] === '36' && r[2] === '119');

    if (!row) {
      return res.status(404).json({ error: 'Westchester row not found' });
    }

    res.json(extractPermitCounts(row));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Population Estimates (Census PEP API) ---

const TOWN_NAME_MAP = new Map();
for (const t of WESTCHESTER_TOWNS) {
  TOWN_NAME_MAP.set(t.name.toLowerCase(), t.name);
}

function resolvePepName(pepName) {
  // PEP returns "Lewisboro town, Westchester County, New York"
  const local = pepName.split(',')[0].trim();
  const base = local.replace(/\s+(town|city|village|borough)$/i, '').toLowerCase();
  return TOWN_NAME_MAP.get(base) || null;
}

app.get('/api/population', async (_req, res) => {
  // result shape: { townName: { year: population } }
  const results = {};

  try {
    // Vintage 2000: intercensal estimates 2000-2009
    // DATE_ 2=7/1/2000 .. 11=7/1/2009 (1=base, 12=2010 census)
    const url2000 = 'https://api.census.gov/data/2000/pep/int_population' +
      '?get=POP,GEONAME,DATE_&for=county%20subdivision:*&in=state:36%20county:119';
    const resp2000 = await fetch(url2000);
    if (resp2000.ok) {
      const rows = await resp2000.json();
      // rows[0] is header
      for (let i = 1; i < rows.length; i++) {
        const [pop, geoname, dateCode] = rows[i];
        const dc = parseInt(dateCode);
        if (dc < 2 || dc > 11) continue; // skip base and census rows
        const year = 1998 + dc; // DATE_ 2 → 2000, 11 → 2009
        const townName = resolvePepName(geoname);
        if (!townName) continue;
        if (!results[townName]) results[townName] = {};
        results[townName][year] = parseInt(pop);
      }
    }

    // Vintage 2019: estimates 2010-2019
    // DATE_CODE 3=7/1/2010 .. 12=7/1/2019 (1=census, 2=base)
    const url2019 = 'https://api.census.gov/data/2019/pep/population' +
      '?get=POP,NAME,DATE_CODE&for=county%20subdivision:*&in=state:36%20county:119';
    const resp2019 = await fetch(url2019);
    if (resp2019.ok) {
      const rows = await resp2019.json();
      for (let i = 1; i < rows.length; i++) {
        const [pop, name, dateCode] = rows[i];
        const dc = parseInt(dateCode);
        if (dc < 3 || dc > 12) continue; // skip census and base rows
        const year = 2007 + dc; // DATE_CODE 3 → 2010, 12 → 2019
        const townName = resolvePepName(name);
        if (!townName) continue;
        if (!results[townName]) results[townName] = {};
        results[townName][year] = parseInt(pop);
      }
    }

    res.json(results);
  } catch (err) {
    console.error('Population fetch failed:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// --- Zip Code → Town Lookup ---
// Static mapping of Westchester County zip codes to municipality names.
// The Census Geocoding API requires a full street address and cannot
// resolve bare zip codes, so we use a hardcoded table instead.

const ZIP_TO_TOWN = {
  // Bedford
  '10506': 'Bedford', '10507': 'Bedford', '10536': 'Bedford',
  // Cortlandt
  '10520': 'Cortlandt', '10567': 'Cortlandt',
  // Eastchester
  '10709': 'Eastchester', '10708': 'Eastchester', '10707': 'Eastchester',
  // Greenburgh
  '10502': 'Greenburgh', '10523': 'Greenburgh', '10530': 'Greenburgh',
  '10533': 'Greenburgh', '10591': 'Greenburgh', '10607': 'Greenburgh',
  '10521': 'Greenburgh',
  // Harrison
  '10528': 'Harrison', '10577': 'Harrison',
  // Lewisboro
  '10590': 'Lewisboro', '10535': 'Lewisboro', '10518': 'Lewisboro',
  // Mamaroneck
  '10543': 'Mamaroneck', '10538': 'Mamaroneck',
  // Mount Kisco
  '10549': 'Mount Kisco',
  // Mount Pleasant
  '10510': 'Mount Pleasant', '10514': 'Mount Pleasant', '10570': 'Mount Pleasant',
  '10594': 'Mount Pleasant', '10595': 'Mount Pleasant',
  // Mount Vernon
  '10550': 'Mount Vernon', '10551': 'Mount Vernon', '10552': 'Mount Vernon',
  '10553': 'Mount Vernon',
  // New Castle
  '10546': 'New Castle',
  // New Rochelle
  '10801': 'New Rochelle', '10802': 'New Rochelle', '10803': 'New Rochelle',
  '10804': 'New Rochelle', '10805': 'New Rochelle',
  // North Castle
  '10504': 'North Castle', '10576': 'North Castle',
  // North Salem
  '10560': 'North Salem',
  // Ossining
  '10562': 'Ossining',
  // Peekskill
  '10566': 'Peekskill',
  // Pelham
  '10803': 'Pelham',  '10464': 'Pelham',
  // Pound Ridge
  '10576': 'Pound Ridge',
  // Rye
  '10580': 'Rye', '10573': 'Rye',
  // Scarsdale
  '10583': 'Scarsdale',
  // Somers
  '10589': 'Somers',
  // White Plains
  '10601': 'White Plains', '10602': 'White Plains', '10603': 'White Plains',
  '10604': 'White Plains', '10605': 'White Plains', '10606': 'White Plains',
  // Yonkers
  '10701': 'Yonkers', '10702': 'Yonkers', '10703': 'Yonkers',
  '10704': 'Yonkers', '10705': 'Yonkers', '10710': 'Yonkers',
  // Yorktown
  '10588': 'Yorktown', '10598': 'Yorktown',
};

app.get('/api/zip-to-town/:zip', (req, res) => {
  const zip = req.params.zip;
  if (!/^\d{5}$/.test(zip)) {
    return res.status(400).json({ error: 'Invalid zip code' });
  }
  const town = ZIP_TO_TOWN[zip] || null;
  res.json({ town });
});

// --- ACS Median Home Value (Table B25077) ---

app.get('/api/home-values', async (_req, res) => {
  // ACS 5-year estimates available from 2009 onward at county-subdivision level
  const startYear = 2009;
  const endYear = new Date().getFullYear() - 1;
  const results = {};

  const fetches = [];
  for (let year = startYear; year <= endYear; year++) {
    fetches.push(
      fetch(
        `https://api.census.gov/data/${year}/acs/acs5?get=B25077_001E,NAME&for=county+subdivision:*&in=state:36+county:119`
      )
        .then(async (resp) => {
          if (!resp.ok) return;
          const rows = await resp.json();
          // rows[0] is header: ["B25077_001E","NAME","state","county","county subdivision"]
          for (let i = 1; i < rows.length; i++) {
            const [value, name] = rows[i];
            const parsed = parseInt(value);
            if (isNaN(parsed) || parsed < 0) continue;
            const townName = resolvePepName(name);
            if (!townName) continue;
            if (!results[townName]) results[townName] = {};
            results[townName][year] = parsed;
          }
        })
        .catch(() => {}) // skip years that fail
    );
  }

  await Promise.all(fetches);
  res.json(results);
});

const LEWISBORO_FALLBACK_BOUNDARY = {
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

// Fetch boundaries for all Westchester County towns
app.get('/api/boundary/westchester-towns', async (req, res) => {
  try {
    const where = encodeURIComponent("STATE='36' AND COUNTY='119'");
    const url = 'https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Places_CouSub_ConCity_SubMCD/MapServer/1/query?' +
      `where=${where}&outFields=NAME,STATE,COUNTY&outSR=4326&f=geojson&resultRecordCount=50`;

    const response = await fetch(url);
    if (response.ok) {
      const data = await response.json();
      if (data.features && data.features.length > 0) {
        return res.json(data);
      }
    }
    console.warn('TIGERweb returned no data for Westchester towns, using Lewisboro fallback');
    res.json(LEWISBORO_FALLBACK_BOUNDARY);
  } catch (err) {
    console.warn('TIGERweb fetch failed, using Lewisboro fallback:', err.message);
    res.json(LEWISBORO_FALLBACK_BOUNDARY);
  }
});

// Keep single-town boundary endpoint
app.get('/api/boundary/lewisboro', async (req, res) => {
  try {
    const lewWhere = encodeURIComponent("STATE='36' AND COUNTY='119' AND NAME LIKE 'Lewisboro%'");
    const url = 'https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Places_CouSub_ConCity_SubMCD/MapServer/1/query?' +
      `where=${lewWhere}&outFields=*&outSR=4326&f=geojson`;

    const response = await fetch(url);
    if (response.ok) {
      const data = await response.json();
      if (data.features && data.features.length > 0) {
        return res.json(data);
      }
    }
    console.warn('TIGERweb returned no data, using fallback boundary');
    res.json(LEWISBORO_FALLBACK_BOUNDARY);
  } catch (err) {
    console.warn('TIGERweb fetch failed, using fallback boundary:', err.message);
    res.json(LEWISBORO_FALLBACK_BOUNDARY);
  }
});

const server = app.listen(PORT, () => {
  console.log(`Census proxy running on http://localhost:${PORT}`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Kill the other process or use a different port.`);
  } else {
    console.error('Server error:', err);
  }
  process.exit(1);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
  process.exit(1);
});

process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection:', err);
  process.exit(1);
});

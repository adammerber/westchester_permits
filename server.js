const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3001;

app.use(cors());

const CENSUS_BASE = 'https://www2.census.gov/econ/bps';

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
    const row = rows.find(r =>
      r[1] === '36' && r.some(f => f.toLowerCase().includes('lewisboro'))
    );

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

app.get('/api/boundary/lewisboro', async (req, res) => {
  try {
    const url = 'https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Places_CouSub_ConCity_SubMCD/MapServer/1/query?' +
      'where=STATE%3D%2736%27+AND+COUNTY%3D%27119%27+AND+NAME+LIKE+%27Lewisboro%25%27' +
      '&outFields=*&outSR=4326&f=geojson';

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

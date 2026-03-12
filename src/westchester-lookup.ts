// Comprehensive lookup table mapping every known Westchester County
// place name (hamlet, village, CDP) and zip code to one of the 24
// municipalities we track permit data for.

export interface LookupResult {
  municipality: string;
  place: string;       // matched place/zip display name
  isDirect: boolean;   // true if the search term IS the municipality
}

// ── Place names ──────────────────────────────────────────────────
// Each entry: [searchable name, parent municipality]
// Municipalities appear with isDirect=true; sub-places with isDirect=false.

const PLACE_ENTRIES: [string, string][] = [
  // ── Bedford ──
  ['Bedford', 'Bedford'],
  ['Bedford Hills', 'Bedford'],
  ['Bedford Village', 'Bedford'],
  ['Katonah', 'Bedford'],
  ['Lake Katonah', 'Bedford'],

  // ── Cortlandt ──
  ['Cortlandt', 'Cortlandt'],
  ['Cortlandt Manor', 'Cortlandt'],
  ['Croton-on-Hudson', 'Cortlandt'],
  ['Croton on Hudson', 'Cortlandt'],
  ['Croton', 'Cortlandt'],
  ['Montrose', 'Cortlandt'],
  ['Verplanck', 'Cortlandt'],
  ['Buchanan', 'Cortlandt'],

  // ── Eastchester ──
  ['Eastchester', 'Eastchester'],
  ['Bronxville', 'Eastchester'],
  ['Tuckahoe', 'Eastchester'],
  ['Chester Heights', 'Eastchester'],

  // ── Greenburgh ──
  ['Greenburgh', 'Greenburgh'],
  ['Ardsley', 'Greenburgh'],
  ['Ardsley-on-Hudson', 'Greenburgh'],
  ['Ardsley on Hudson', 'Greenburgh'],
  ['Dobbs Ferry', 'Greenburgh'],
  ['Elmsford', 'Greenburgh'],
  ['Hartsdale', 'Greenburgh'],
  ['Hastings-on-Hudson', 'Greenburgh'],
  ['Hastings on Hudson', 'Greenburgh'],
  ['Hastings', 'Greenburgh'],
  ['Irvington', 'Greenburgh'],
  ['Tarrytown', 'Greenburgh'],
  ['Edgemont', 'Greenburgh'],
  ['Greenville', 'Greenburgh'],
  ['Fairview', 'Greenburgh'],

  // ── Harrison ──
  ['Harrison', 'Harrison'],
  ['Purchase', 'Harrison'],
  ['West Harrison', 'Harrison'],
  ['Silver Lake', 'Harrison'],

  // ── Lewisboro ──
  ['Lewisboro', 'Lewisboro'],
  ['South Salem', 'Lewisboro'],
  ['Cross River', 'Lewisboro'],
  ['Goldens Bridge', 'Lewisboro'],
  ["Golden's Bridge", 'Lewisboro'],
  ['Waccabuc', 'Lewisboro'],
  ['Vista', 'Lewisboro'],

  // ── Mamaroneck ──
  ['Mamaroneck', 'Mamaroneck'],
  ['Larchmont', 'Mamaroneck'],

  // ── Mount Kisco ──
  ['Mount Kisco', 'Mount Kisco'],
  ['Mt Kisco', 'Mount Kisco'],
  ['Mt. Kisco', 'Mount Kisco'],

  // ── Mount Pleasant ──
  ['Mount Pleasant', 'Mount Pleasant'],
  ['Mt Pleasant', 'Mount Pleasant'],
  ['Mt. Pleasant', 'Mount Pleasant'],
  ['Pleasantville', 'Mount Pleasant'],
  ['Hawthorne', 'Mount Pleasant'],
  ['Thornwood', 'Mount Pleasant'],
  ['Valhalla', 'Mount Pleasant'],
  ['Briarcliff Manor', 'Mount Pleasant'],
  ['Briarcliff', 'Mount Pleasant'],
  ['Sleepy Hollow', 'Mount Pleasant'],
  ['North Tarrytown', 'Mount Pleasant'],

  // ── Mount Vernon ──
  ['Mount Vernon', 'Mount Vernon'],
  ['Mt Vernon', 'Mount Vernon'],
  ['Mt. Vernon', 'Mount Vernon'],

  // ── New Castle ──
  ['New Castle', 'New Castle'],
  ['Chappaqua', 'New Castle'],
  ['Millwood', 'New Castle'],

  // ── New Rochelle ──
  ['New Rochelle', 'New Rochelle'],

  // ── North Castle ──
  ['North Castle', 'North Castle'],
  ['Armonk', 'North Castle'],
  ['Banksville', 'North Castle'],

  // ── North Salem ──
  ['North Salem', 'North Salem'],
  ['Croton Falls', 'North Salem'],
  ['Purdys', 'North Salem'],
  ["Purdy's", 'North Salem'],
  ['Salem Center', 'North Salem'],

  // ── Ossining ──
  ['Ossining', 'Ossining'],
  ['Maryknoll', 'Ossining'],

  // ── Peekskill ──
  ['Peekskill', 'Peekskill'],

  // ── Pelham ──
  ['Pelham', 'Pelham'],
  ['Pelham Manor', 'Pelham'],

  // ── Pound Ridge ──
  ['Pound Ridge', 'Pound Ridge'],
  ['Scotts Corners', 'Pound Ridge'],

  // ── Rye ──
  ['Rye', 'Rye'],
  ['Rye Brook', 'Rye'],
  ['Port Chester', 'Rye'],
  ['Rye City', 'Rye'],

  // ── Scarsdale ──
  ['Scarsdale', 'Scarsdale'],

  // ── Somers ──
  ['Somers', 'Somers'],
  ['Granite Springs', 'Somers'],
  ['Shenorock', 'Somers'],
  ['Baldwin Place', 'Somers'],
  ['Lincolndale', 'Somers'],
  ['Heritage Hills', 'Somers'],

  // ── White Plains ──
  ['White Plains', 'White Plains'],

  // ── Yonkers ──
  ['Yonkers', 'Yonkers'],
  ['Getty Square', 'Yonkers'],
  ['Nepperhan', 'Yonkers'],
  ['Crestwood', 'Yonkers'],

  // ── Yorktown ──
  ['Yorktown', 'Yorktown'],
  ['Yorktown Heights', 'Yorktown'],
  ['Shrub Oak', 'Yorktown'],
  ['Mohegan Lake', 'Yorktown'],
  ['Lake Mohegan', 'Yorktown'],
  ['Jefferson Valley', 'Yorktown'],
  ['Crompond', 'Yorktown'],
  ['Kitchawan', 'Yorktown'],
];

// Set of canonical municipality names for isDirect detection
import { TOWN_NAMES } from './towns';
const MUNICIPALITY_SET = new Set(TOWN_NAMES.map(n => n.toLowerCase()));

// Build case-insensitive lookup map
const PLACE_MAP = new Map<string, { municipality: string; place: string }>();
for (const [name, municipality] of PLACE_ENTRIES) {
  PLACE_MAP.set(name.toLowerCase(), { municipality, place: name });
}

// ── Zip codes ────────────────────────────────────────────────────
// Every USPS zip code in Westchester County mapped to its parent municipality.
// For zips that straddle towns, mapped to the primary municipality.

const ZIP_MAP: Record<string, { municipality: string; place: string }> = {
  // Greenburgh
  '10502': { municipality: 'Greenburgh', place: 'Ardsley' },
  '10503': { municipality: 'Greenburgh', place: 'Ardsley-on-Hudson' },
  '10522': { municipality: 'Greenburgh', place: 'Dobbs Ferry' },
  '10523': { municipality: 'Greenburgh', place: 'Elmsford' },
  '10530': { municipality: 'Greenburgh', place: 'Hartsdale' },
  '10533': { municipality: 'Greenburgh', place: 'Irvington' },
  '10591': { municipality: 'Greenburgh', place: 'Tarrytown' },
  '10607': { municipality: 'Greenburgh', place: 'Greenburgh' },
  '10706': { municipality: 'Greenburgh', place: 'Hastings-on-Hudson' },

  // Bedford
  '10506': { municipality: 'Bedford', place: 'Bedford Hills' },
  '10507': { municipality: 'Bedford', place: 'Bedford' },
  '10536': { municipality: 'Bedford', place: 'Katonah' },

  // Cortlandt
  '10511': { municipality: 'Cortlandt', place: 'Buchanan' },
  '10520': { municipality: 'Cortlandt', place: 'Croton-on-Hudson' },
  '10521': { municipality: 'Cortlandt', place: 'Croton-on-Hudson' },
  '10548': { municipality: 'Cortlandt', place: 'Montrose' },
  '10567': { municipality: 'Cortlandt', place: 'Cortlandt Manor' },
  '10596': { municipality: 'Cortlandt', place: 'Verplanck' },

  // Eastchester
  '10707': { municipality: 'Eastchester', place: 'Tuckahoe' },
  '10708': { municipality: 'Eastchester', place: 'Bronxville' },
  '10709': { municipality: 'Eastchester', place: 'Eastchester' },

  // Harrison
  '10528': { municipality: 'Harrison', place: 'Harrison' },
  '10577': { municipality: 'Harrison', place: 'Purchase' },

  // Lewisboro
  '10518': { municipality: 'Lewisboro', place: 'Cross River' },
  '10526': { municipality: 'Lewisboro', place: 'Goldens Bridge' },
  '10590': { municipality: 'Lewisboro', place: 'South Salem' },
  '10597': { municipality: 'Lewisboro', place: 'Waccabuc' },

  // Mamaroneck
  '10538': { municipality: 'Mamaroneck', place: 'Larchmont' },
  '10543': { municipality: 'Mamaroneck', place: 'Mamaroneck' },

  // Mount Kisco
  '10549': { municipality: 'Mount Kisco', place: 'Mount Kisco' },

  // Mount Pleasant
  '10510': { municipality: 'Mount Pleasant', place: 'Briarcliff Manor' },
  '10532': { municipality: 'Mount Pleasant', place: 'Hawthorne' },
  '10545': { municipality: 'Mount Pleasant', place: 'Sleepy Hollow' },
  '10570': { municipality: 'Mount Pleasant', place: 'Pleasantville' },
  '10571': { municipality: 'Mount Pleasant', place: 'Pleasantville' },
  '10594': { municipality: 'Mount Pleasant', place: 'Thornwood' },
  '10595': { municipality: 'Mount Pleasant', place: 'Valhalla' },

  // Mount Vernon
  '10550': { municipality: 'Mount Vernon', place: 'Mount Vernon' },
  '10551': { municipality: 'Mount Vernon', place: 'Mount Vernon' },
  '10552': { municipality: 'Mount Vernon', place: 'Mount Vernon' },
  '10553': { municipality: 'Mount Vernon', place: 'Mount Vernon' },
  '10557': { municipality: 'Mount Vernon', place: 'Mount Vernon' },

  // New Castle
  '10514': { municipality: 'New Castle', place: 'Chappaqua' },
  '10546': { municipality: 'New Castle', place: 'Millwood' },

  // New Rochelle
  '10801': { municipality: 'New Rochelle', place: 'New Rochelle' },
  '10802': { municipality: 'New Rochelle', place: 'New Rochelle' },
  '10804': { municipality: 'New Rochelle', place: 'New Rochelle' },
  '10805': { municipality: 'New Rochelle', place: 'New Rochelle' },

  // North Castle
  '10504': { municipality: 'North Castle', place: 'Armonk' },

  // North Salem
  '10519': { municipality: 'North Salem', place: 'Croton Falls' },
  '10560': { municipality: 'North Salem', place: 'North Salem' },
  '10578': { municipality: 'North Salem', place: 'Purdys' },

  // Ossining
  '10562': { municipality: 'Ossining', place: 'Ossining' },

  // Peekskill
  '10566': { municipality: 'Peekskill', place: 'Peekskill' },

  // Pelham
  '10803': { municipality: 'Pelham', place: 'Pelham' },

  // Pound Ridge
  '10576': { municipality: 'Pound Ridge', place: 'Pound Ridge' },

  // Rye
  '10572': { municipality: 'Rye', place: 'Rye Brook' },
  '10573': { municipality: 'Rye', place: 'Port Chester' },
  '10580': { municipality: 'Rye', place: 'Rye' },

  // Scarsdale
  '10583': { municipality: 'Scarsdale', place: 'Scarsdale' },

  // Somers
  '10505': { municipality: 'Somers', place: 'Baldwin Place' },
  '10527': { municipality: 'Somers', place: 'Granite Springs' },
  '10540': { municipality: 'Somers', place: 'Lincolndale' },
  '10587': { municipality: 'Somers', place: 'Shenorock' },
  '10589': { municipality: 'Somers', place: 'Somers' },

  // White Plains
  '10601': { municipality: 'White Plains', place: 'White Plains' },
  '10602': { municipality: 'White Plains', place: 'White Plains' },
  '10603': { municipality: 'White Plains', place: 'White Plains' },
  '10604': { municipality: 'White Plains', place: 'White Plains' },
  '10605': { municipality: 'White Plains', place: 'White Plains' },
  '10606': { municipality: 'White Plains', place: 'White Plains' },
  '10610': { municipality: 'White Plains', place: 'White Plains' },

  // Yonkers
  '10701': { municipality: 'Yonkers', place: 'Yonkers' },
  '10702': { municipality: 'Yonkers', place: 'Yonkers' },
  '10703': { municipality: 'Yonkers', place: 'Yonkers' },
  '10704': { municipality: 'Yonkers', place: 'Yonkers' },
  '10705': { municipality: 'Yonkers', place: 'Yonkers' },
  '10710': { municipality: 'Yonkers', place: 'Yonkers' },

  // Yorktown
  '10517': { municipality: 'Yorktown', place: 'Crompond' },
  '10547': { municipality: 'Yorktown', place: 'Mohegan Lake' },
  '10588': { municipality: 'Yorktown', place: 'Shrub Oak' },
  '10598': { municipality: 'Yorktown', place: 'Yorktown Heights' },
};

// ── Public API ───────────────────────────────────────────────────

/** Resolve a place name or zip code to a municipality. */
export function lookupPlace(query: string): LookupResult | null {
  const trimmed = query.trim();
  if (!trimmed) return null;

  // Try zip code
  if (/^\d{5}$/.test(trimmed)) {
    const zip = ZIP_MAP[trimmed];
    if (!zip) return null;
    return {
      municipality: zip.municipality,
      place: zip.place,
      isDirect: zip.place.toLowerCase() === zip.municipality.toLowerCase(),
    };
  }

  // Try place name
  const entry = PLACE_MAP.get(trimmed.toLowerCase());
  if (!entry) return null;
  return {
    municipality: entry.municipality,
    place: entry.place,
    isDirect: MUNICIPALITY_SET.has(trimmed.toLowerCase()),
  };
}

export interface SearchSuggestion {
  place: string;
  municipality: string;
  isDirect: boolean;
  label: string;     // display string for dropdown
}

/** Return matching suggestions for autocomplete. */
export function searchPlaces(partial: string): SearchSuggestion[] {
  const lower = partial.toLowerCase().trim();
  if (!lower) return [];

  const seen = new Set<string>();
  const results: SearchSuggestion[] = [];

  for (const [name, municipality] of PLACE_ENTRIES) {
    if (!name.toLowerCase().includes(lower)) continue;
    // Deduplicate by place+municipality (e.g. "Goldens Bridge" and "Golden's Bridge")
    const key = `${name.toLowerCase()}|${municipality}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const isDirect = MUNICIPALITY_SET.has(name.toLowerCase());
    results.push({
      place: name,
      municipality,
      isDirect,
      label: isDirect ? name : `${name} (Town of ${municipality})`,
    });
  }

  // Sort: direct municipality matches first, then alphabetical
  results.sort((a, b) => {
    if (a.isDirect !== b.isDirect) return a.isDirect ? -1 : 1;
    return a.place.localeCompare(b.place);
  });

  return results.slice(0, 10);
}

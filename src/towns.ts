export interface TownConfig {
  name: string;
  fips: string;
}

export const WESTCHESTER_TOWNS: TownConfig[] = [
  { name: 'Bedford', fips: '04847' },
  { name: 'Cortlandt', fips: '17464' },
  { name: 'Eastchester', fips: '22202' },
  { name: 'Greenburgh', fips: '30290' },
  { name: 'Harrison', fips: '32511' },
  { name: 'Lewisboro', fips: '42026' },
  { name: 'Mamaroneck', fips: '44633' },
  { name: 'Mount Kisco', fips: '48846' },
  { name: 'Mount Pleasant', fips: '49330' },
  { name: 'Mount Vernon', fips: '49121' },
  { name: 'New Castle', fips: '49902' },
  { name: 'New Rochelle', fips: '50617' },
  { name: 'North Castle', fips: '51956' },
  { name: 'North Salem', fips: '52495' },
  { name: 'Ossining', fips: '55266' },
  { name: 'Peekskill', fips: '56979' },
  { name: 'Pelham', fips: '56781' },
  { name: 'Pound Ridge', fips: '59476' },
  { name: 'Rye', fips: '64529' },
  { name: 'Scarsdale', fips: '65310' },
  { name: 'Somers', fips: '68759' },
  { name: 'White Plains', fips: '81677' },
  { name: 'Yonkers', fips: '84000' },
  { name: 'Yorktown', fips: '84264' },
];

export const TOWN_NAMES = WESTCHESTER_TOWNS.map(t => t.name);

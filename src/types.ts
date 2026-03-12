export interface PermitRecord {
  year: number;
  total: number | null;
  singleFamily: number | null;
  multiFamily: number | null;
  suppressed: boolean;
}

export interface WestchesterRecord {
  year: number;
  total: number | null;
}

export type PermitFilter = 'total' | 'singleFamily' | 'multiFamily';

export type TownPermitData = Record<string, PermitRecord[]>;

// town name → { year → population }
export type PopulationData = Record<string, Record<number, number>>;

// town name → { year → median home value in dollars }
export type HomeValueData = Record<string, Record<number, number>>;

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

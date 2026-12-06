
export interface EspnPlayerStatsResponse {
  $ref?: string;
  athlete?: EspnRef;
  splits?: {
    id?: string;
    name?: string;
    abbreviation?: string;
    type?: string;
    categories?: EspnStatsCategory[];
  };
}

export interface EspnRef {
  $ref: string;
}

export interface EspnStatsCategory {
  name: string;
  displayName?: string;
  stats: EspnStat[];
}

export interface EspnStat {
  name: string;
  displayName?: string;
  abbreviation?: string;
  value?: number;
  displayValue?: string;
  description?: string;
}

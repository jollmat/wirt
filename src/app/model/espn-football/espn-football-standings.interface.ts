
export interface EspnStandingsResponse {
  uid?: string;
  id?: string;
  name?: string;
  abbreviation?: string;
  season?: EspnSeason;
  seasonType?: EspnSeasonType;
  children?: EspnStandingsGroup[];
  entries?: EspnStandingsEntry[];
}

export interface EspnSeason {
  year: number;
  displayName?: string;
  startDate?: string;
  endDate?: string;
}

export interface EspnSeasonType {
  id: string;
  type: number;
  name: string;
  abbreviation?: string;
}

export interface EspnStandingsGroup {
  id?: string;
  name?: string;
  abbreviation?: string;
  standings?: {
    id?: string;
    name?: string;
    entries: EspnStandingsEntry[];
  };
}

export interface EspnStandingsEntry {
  team: EspnStandingsTeam;
  note?: EspnStandingsNote;
  stats: EspnStandingsStat[];
}

export interface EspnStandingsTeam {
  id: string;
  uid?: string;
  name?: string;
  displayName: string;
  shortDisplayName?: string;
  abbreviation?: string;
  location?: string;
  logo?: string;
  logos?: EspnStandingsLogo[];
  links?: EspnLink[];
}

export interface EspnStandingsLogo {
  href: string;
  alt?: string;
  width?: number;
  height?: number;
}

export interface EspnStandingsNote {
  color?: string;
  description?: string;
  rank?: number;
  type?: string;
  category?: string;
}

export interface EspnStandingsStat {
  name: string;
  displayName?: string;
  shortDisplayName?: string;
  description?: string;
  abbreviation?: string;
  type?: string;
  value?: number;
  displayValue?: string;
  rank?: number;
}

export interface EspnLink {
  language?: string;
  rel?: string[];
  href: string;
  text?: string;
  shortText?: string;
}

import { EspnHref } from "./espn-football-news.interface";

export interface EspnTeam {
  id: number;
  description: string;
  abbreviation?: string;
  shortDisplayName?: string;
  links?: EspnEntityLinks;
}

export interface EspnLeague {
  id: number;
  description: string;
  abbreviation?: string;
  links?: EspnEntityLinks;
}

export interface EspnAthlete {
  id: number;
  description: string;
  links?: EspnEntityLinks;
}

export interface EspnEntityLinks {
  mobile?: {
    teams?: EspnHref;
    leagues?: EspnHref;
    athletes?: EspnHref;
  };
  web?: {
    teams?: EspnHref;
    leagues?: EspnHref;
    athletes?: EspnHref;
  };
}

import { EspnAthlete, EspnLeague, EspnTeam } from "./espn-football-teams-leagues-athletes.interface";

export type EspnCategory =
  | EspnTeamCategory
  | EspnLeagueCategory
  | EspnAthleteCategory
  | EspnEventCategory
  | EspnTopicCategory
  | EspnContributorCategory
  | EspnEditorialCategory;

export interface EspnBaseCategory {
  id?: number;
  type: string;
  uid?: string;
  guid?: string;
  description?: string;
}

export interface EspnTeamCategory extends EspnBaseCategory {
  type: 'team';
  sportId?: number;
  teamId?: number;
  team: EspnTeam;
}

export interface EspnLeagueCategory extends EspnBaseCategory {
  type: 'league';
  sportId?: number;
  leagueId?: number;
  league: EspnLeague;
}

export interface EspnAthleteCategory extends EspnBaseCategory {
  type: 'athlete';
  sportId?: number;
  athleteId?: number;
  athlete: EspnAthlete;
}

export interface EspnEventCategory extends EspnBaseCategory {
  type: 'event';
  eventId: number;
  event: {
    id: number;
    sport: string;
    league: string;
    description: string;
  };
}

export interface EspnTopicCategory extends EspnBaseCategory {
  type: 'topic';
  sportId?: number;
  topicId?: number;
}

export interface EspnContributorCategory extends EspnBaseCategory {
  type: 'contributor';
  slug?: string;
  contributor: {
    id: number;
    description: string;
  };
}

export interface EspnEditorialCategory extends EspnBaseCategory {
  type: 'editorialindicator';
}

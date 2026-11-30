import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { forkJoin, map, Observable } from 'rxjs';

export interface MatchEventWithCompetition extends MatchEvent {
  competition: string;
}

export interface FootballResponse {
  leagues: League[];
  season: SeasonInfo;
  day: DayInfo;
  events: MatchEvent[];
  provider: Provider;
}

export interface League {
  id: string;
  uid: string;
  name: string;
  abbreviation: string;
  midsizeName: string;
  slug: string;
  season: LeagueSeason;
  logos: LeagueLogo[];
  calendarType: string;
  calendarIsWhitelist: boolean;
  calendarStartDate: string;
  calendarEndDate: string;
  calendar: Calendar[];
}

export interface LeagueSeason {
  year: number;
  startDate: string;
  endDate: string;
  displayName: string;
  type: SeasonType;
}

export interface SeasonType {
  id: string;
  type: number;
  name: string;
  abbreviation: string;
}

export interface LeagueLogo {
  href: string;
  width: number;
  height: number;
  alt: string;
  rel: string[];
  lastUpdated: string;
}

export interface Calendar {
  label: string;
  startDate: string;
  endDate: string;
  entries: CalendarEntry[];
}

export interface CalendarEntry {
  label: string;
  detail: string;
  value: string;
  startDate: string;
  endDate: string;
}

export interface SeasonInfo {
  type: number;
  year: number;
}

export interface DayInfo {
  date: string;
}

export interface Provider {
  id: string;
  name: string;
  displayName: string;
  priority: number;
}


export interface MatchEvent {
  id: string;
  uid: string;
  date: string;
  name: string;
  shortName: string;
  season: EventSeason;
  competitions: Competition[];
  status: MatchStatus;
  venue: EventVenue;
  links: MatchLink[];
}

export interface EventSeason {
  year: number;
  type: number;
  slug: string;
}

export interface Competition {
  id: string;
  uid: string;
  date: string;
  startDate: string;
  attendance: number;
  timeValid: boolean;
  recent: boolean;
  status: MatchStatus;
  venue: CompetitionVenue;
  format: MatchFormat;
  altGameNote: string;
  notes: unknown[];
  geoBroadcasts: GeoBroadcast[];
  broadcasts: Broadcast[];
  broadcast: string;
  competitors: Competitor[];
  details: MatchDetail[];
  headlines: Headline[];
  odds: (unknown | null)[];
  wasSuspended: boolean;
  playByPlayAvailable: boolean;
  playByPlayAthletes: boolean;
}

export interface MatchStatus {
  clock: number;
  displayClock: string;
  period: number;
  type: MatchStatusType;
}

export interface MatchStatusType {
  id: string;
  name: string;
  state: 'pre' | 'in' | 'post';
  completed: boolean;
  description: string;
  detail: string;
  shortDetail: string;
}

export interface CompetitionVenue {
  id: string;
  fullName: string;
  address: VenueAddress;
}

export interface VenueAddress {
  city: string;
  country: string;
}

export interface EventVenue {
  displayName: string;
}

export interface MatchFormat {
  regulation: {
    periods: number;
  };
}


export interface Competitor {
  id: string;
  uid: string;
  type: string;
  order: number;
  homeAway: 'home' | 'away';
  winner: boolean;
  form: string;
  score: string;
  records: TeamRecord[];
  team: Team;
  statistics: TeamStatistic[];
}

export interface TeamRecord {
  name: string;
  type: string;
  summary: string;
  abbreviation: string;
}

export interface Team {
  id: string;
  uid: string;
  abbreviation: string;
  displayName: string;
  shortDisplayName: string;
  name: string;
  location: string;
  color: string;
  alternateColor: string;
  isActive: boolean;
  logo: string;
  links: TeamLink[];
}

export interface TeamLink {
  rel: string[];
  href: string;
  text: string;
  isExternal: boolean;
  isPremium: boolean;
  isHidden: boolean;
}

export interface TeamStatistic {
  name: string;
  abbreviation: string;
  displayValue: string;
}


export interface MatchDetail {
  type: MatchDetailType;
  clock: MatchClock;
  team: DetailTeam;
  scoreValue: number;
  scoringPlay: boolean;
  redCard: boolean;
  yellowCard: boolean;
  penaltyKick: boolean;
  ownGoal: boolean;
  shootout: boolean;
  athletesInvolved: Athlete[];
}

export interface MatchDetailType {
  id: string;
  text: string;
}

export interface MatchClock {
  value: number;
  displayValue: string;
}

export interface DetailTeam {
  id: string;
}

export interface Athlete {
  id: string;
  displayName: string;
  shortName: string;
  fullName: string;
  jersey: string;
  team: DetailTeam;
  links: AthleteLink[];
  position: string;
}

export interface AthleteLink {
  rel: string[];
  href: string;
  isHidden: boolean;
}

export interface Headline {
  description: string;
  type: string;
  shortLinkText: string;
}


export interface GeoBroadcast {
  type: {
    id: string;
    shortName: string;
  };
  market: {
    id: string;
    type: string;
  };
  media: {
    shortName: string;
  };
  lang: string;
  region: string;
}

export interface Broadcast {
  market: string;
  names: string[];
}

export interface MatchLink {
  language: string;
  rel: string[];
  href: string;
  text: string;
  shortText: string;
  isExternal: boolean;
  isPremium: boolean;
  isHidden: boolean;
}


@Injectable({
  providedIn: 'root',
})
export class FootballDataService {
  private baseUrl = 'https://site.api.espn.com/apis/site/v2/sports/soccer';
  
  private competitions = [
    { name: 'Premier League', id: 'eng.1' },
    { name: 'Premiership', id: 'sco.1' },
    { name: 'La Liga', id: 'esp.1' },
    { name: 'La Liga 2', id: 'esp.2' },
    { name: 'La Liga (Portugal)', id: 'por.1' },
    { name: 'Serie A', id: 'ita.1' },
    { name: 'Bundesliga', id: 'ger.1' },
    { name: 'Ligue 1', id: 'fra.1' },
    { name: 'Champions League', id: 'uefa.champions' }
  ];

  constructor(
    private http: HttpClient
  ) {}

  getLiveMatches(): Observable<MatchEventWithCompetition[]> {
    const requests: Observable<MatchEventWithCompetition[]>[] =
      this.competitions.map((competition) =>
        this.http
          .get<FootballResponse>(
            //`${this.baseUrl}/${competition.id}/scoreboard?dates=20261129`
            `${this.baseUrl}/${competition.id}/scoreboard`
          )
          .pipe(
            map((response: FootballResponse) =>
              (response.events ?? [])
                .filter(
                  (event: MatchEvent) =>
                    event.status?.type?.state === 'in'// || event.status?.type?.state === 'post'
                )
                .map((event: MatchEvent) => ({
                  ...event,
                  competition: competition.name,
                }))
            )
          )
      );

    return forkJoin(requests).pipe(
      map((results) =>
        results
          .flat()
          .sort(
            (a, b) =>
              new Date(a.date).getTime() -
              new Date(b.date).getTime()
          )
      )
    );
  }

  static getTeam(match: MatchEventWithCompetition, teamId: string): Team | undefined {
    const team = match.competitions[0].competitors.find((_team) => {
      return _team.id === teamId;
    });
    return team?.team || undefined;
  }
  
}

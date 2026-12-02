import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { forkJoin, map, Observable } from 'rxjs';
import { FootballResponse, MatchEvent, MatchEventWithCompetition, Team } from '../model/espn-football/espn-football-matches.interface';
import { CompetitionNews, EspnNewsResponse } from '../model/espn-football/espn-football-news.interface';
import { CommonEventInterface } from '../model/common/interfaces/common-event.interface';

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
            `${this.baseUrl}/${competition.id}/scoreboard`
          )
          .pipe(
            map((response: FootballResponse) =>
              (response.events ?? [])
                .filter(
                  (event: MatchEvent) => true || event.status?.type?.state === 'in'// || event.status?.type?.state === 'post'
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

  getAllCompetitionNews(): Observable<CompetitionNews[]> {
    const requests = this.competitions.map(competition => {
      const url = `${this.baseUrl}/${competition.id}/news`;
      return this.http.get<EspnNewsResponse>(url).pipe(
        map(response => ({
          competition: competition.name,
          competitionId: competition.id,
          articles: response.articles.map((_article) => {
            _article.competition = competition.name;
            return _article;
          }) || []
        }))
      );

    });
    return forkJoin(requests);
  }

  static toCommonEvent(footballData: MatchEventWithCompetition): CommonEventInterface {
    return {
      id: footballData.id,
      title: `${footballData.competitions[0].competitors[0].team.shortDisplayName} - ${footballData.competitions[0].competitors[1].team.shortDisplayName}`,
      description: (footballData.competitions && footballData.competitions.length>0 && footballData.competitions[0].details && footballData.competitions[0].details[footballData.competitions[0].details.length-1].athletesInvolved && footballData.competitions[0].details[footballData.competitions[0].details.length-1].athletesInvolved.length>0) ? `${footballData.competitions[0].details[footballData.competitions[0].details.length-1].type} - ${footballData.competitions[0].details[footballData.competitions[0].details.length-1].athletesInvolved[0].displayName}` : ``,
      lat: 0,
      lon: 0,
      dist: 0,
      type: 'football-data',
      time: new Date(),
      origin: 'ESPN Soccer data',
      originIconId: 'football-data',
      link: footballData.links && footballData.links.length>0 ? footballData.links[0].href : 'https://www.espn.com/'
    };
  }

  static getTeam(match: MatchEventWithCompetition, teamId: string): Team | undefined {
    const team = match.competitions[0].competitors.find((_team) => {
      return _team.id === teamId;
    });
    return team?.team || undefined;
  }
  
}

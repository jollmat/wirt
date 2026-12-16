import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { forkJoin, map, Observable } from 'rxjs';
import { Athlete, Competitor, EspnRosterResponse, FootballResponse, MatchDetail, MatchEvent, MatchEventWithCompetition, Team } from '../model/espn-football/espn-football-matches.interface';
import { CompetitionNews, EspnArticle, EspnNewsResponse } from '../model/espn-football/espn-football-news.interface';
import { CommonEventInterface } from '../model/common/interfaces/common-event.interface';
import { EspnStandingsResponse } from '../model/espn-football/espn-football-standings.interface';

export interface FootballDataCompetition {
  id: string;
  name: string;
  enabled?: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class FootballDataService {
  private baseUrl = 'https://site.api.espn.com/apis/site/v2/sports/soccer';

  WIRT_STORED_FOOTBALL_DATA_COMPETITIONS = 'WIRT_STORED_FOOTBALL_DATA_COMPETITIONS';

  public static goalTypes = ['Goal', 'Goal - Volley', 'Goal - Header', 'Penalty - Scored', 'Goal - Free-kick', 'Own Goal'];
  
  competitions: FootballDataCompetition[] = [
    { name: 'Premier League', id: 'eng.1', enabled: true },
    { name: 'Premiership', id: 'sco.1', enabled: true },
    { name: 'FA Cup', id: 'eng.fa', enabled: true },
    { name: 'EFL Cup / Carabao Cup', id: 'eng.league_cup', enabled: true },
    { name: 'La Liga', id: 'esp.1', enabled: true },
    { name: 'La Liga 2', id: 'esp.2', enabled: true },
    { name: 'Copa del Rey', id: 'esp.copa_del_rey', enabled: true },
    { name: 'La Liga (Portugal)', id: 'por.1', enabled: true },
    { name: 'Serie A', id: 'ita.1', enabled: true },
    { name: 'Coppa Italia', id: 'ita.coppa_italia', enabled: true },
    { name: 'Bundesliga', id: 'ger.1', enabled: true },
    { name: 'Ligue 1', id: 'fra.1', enabled: true },
    { name: 'Champions League', id: 'uefa.champions', enabled: true },
    { name: 'Europa League', id: 'uefa.europa', enabled: true },
    { name: 'Conference League', id: 'uefa.europa.conf', enabled: true },
    { name: 'Women\'s Champions League', id: 'uefa.wchampions', enabled: true },
    { name: 'MLS', id: 'usa.1', enabled: true },
    { name: 'NWSL', id: 'usa.nwsl', enabled: true },
    { name: 'Women\'s World Cup', id: 'fifa.wwc', enabled: true },
    { name: 'WSL', id: 'eng.w.1', enabled: true },
    { name: 'Liga F', id: 'esp.w.1', enabled: true }
  ];

  constructor(
    private http: HttpClient
  ) {
    this.loadStoredCompetitions();
  }

  get enabledCompetitions(): FootballDataCompetition[] {
    return this.competitions.filter((_competition) => _competition.enabled);
  }

  loadStoredCompetitions() {
    const storedDataStr = localStorage.getItem(this.WIRT_STORED_FOOTBALL_DATA_COMPETITIONS);
    if (storedDataStr && storedDataStr.length>0) {
      this.setCompetitions(JSON.parse(storedDataStr) as FootballDataCompetition[]);
    } else {
      this.storeCompetitions(this.competitions);
    }
  }
  setCompetitions(competitions: FootballDataCompetition[]) {
    this.competitions = competitions;
    this.storeCompetitions(competitions);
  }
  storeCompetitions(competitions: FootballDataCompetition[]) {
    localStorage.setItem(this.WIRT_STORED_FOOTBALL_DATA_COMPETITIONS, JSON.stringify(competitions));
  }

  getMatches(): Observable<MatchEventWithCompetition[]> {
    const requests: Observable<MatchEventWithCompetition[]>[] =
      this.enabledCompetitions.map((competition) =>
        this.http
          .get<FootballResponse>(
            `${this.baseUrl}/${competition.id}/scoreboard`
          )
          .pipe(
            map((response: FootballResponse) =>
              (response.events ?? [])
                .map((event: MatchEvent) => ({
                  ...event,
                  competition: competition.name,
                  competitionId: competition.id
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
    const requests = this.enabledCompetitions.map(competition => {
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

  getTeamRoster(team: Competitor, competitionId: string): Observable<EspnRosterResponse> {
    const url = `${this.baseUrl}/${competitionId}/teams/${team.id}/roster`;
    return this.http.get<EspnRosterResponse>(url);
  }

  getLeagueStandings(league = 'eng.1'): Observable<EspnStandingsResponse> {
    const url = `https://site.api.espn.com/apis/v2/sports/soccer/${league}/standings`;
    return this.http.get<EspnStandingsResponse>(url);
  }

  static parseMatchMinute(minute: string): number {
    const match = minute.match(/^(\d+)'(?:\+(\d+)')?$/);
    if (!match) return 0;
    return Number(match[1]) + Number(match[2] || 0);
  }

  static getDescriptionHTMLIcon(footballEvent: MatchEventWithCompetition): string {
    if (footballEvent.competitions[0].details.length>0) {
      const detailItem: MatchDetail = footballEvent.competitions[0].details.sort((a,b) => { 
        const aValue = FootballDataService.parseMatchMinute(a.clock.displayValue);
        const bValue = FootballDataService.parseMatchMinute(b.clock.displayValue);
        return aValue > bValue ? 1 : -1;
      })[footballEvent.competitions[0].details.length-1];
      if(FootballDataService.goalTypes.includes(detailItem.type.text)) {
          return `<i class="fas fa-futbol me-2 ${detailItem.ownGoal?'text-danger':'text-light'}"></i>`;
      }
      if(detailItem.yellowCard) {
          return '<i class="fas fa-square text-warning me-2"></i>';
      }
      if(detailItem.redCard) {
          return '<i class="fas fa-square text-danger me-2"></i>';
      }
    }
    return '';
  }

  static toCompetitionCommonEvent(footballData: MatchEventWithCompetition): CommonEventInterface {
    let title = `${FootballDataService.getDescriptionHTMLIcon(footballData)} ${FootballDataService.getMatchTitle(footballData)}`;
    let description = (footballData.competitions && footballData.competitions.length>0 && footballData.competitions[0].details && footballData.competitions[0].details.length>0) ? `${FootballDataService.getDescriptionHTMLIcon(footballData)}${footballData.competitions[0].details[footballData.competitions[0].details.length-1].type.text}` : ``;
    
    if (footballData.competitions && footballData.competitions.length>0 && footballData.competitions[0].details && footballData.competitions[0].details.length>0) {
      const matchDetail: MatchDetail = footballData.competitions[0].details[footballData.competitions[0].details.length-1];
      if (matchDetail) {
        let athlete: Athlete | undefined = footballData.competitions[0].details.sort((a,b) => {
          const aValue = FootballDataService.parseMatchMinute(a.clock.displayValue);
          const bValue = FootballDataService.parseMatchMinute(b.clock.displayValue);
          return aValue > bValue ? 1 : -1;
        })[footballData.competitions[0].details.length-1].athletesInvolved && matchDetail.athletesInvolved.length>0 ? matchDetail.athletesInvolved[matchDetail.athletesInvolved.length-1] : undefined;
        
        if (FootballDataService.isHomeTeam(matchDetail.team.id, footballData)) {
          title = `${FootballDataService.getMatchTitle(footballData)} ${FootballDataService.getDescriptionHTMLIcon(footballData)}`;
        } else {
          title = `${FootballDataService.getDescriptionHTMLIcon(footballData)} ${FootballDataService.getMatchTitle(footballData)}`;
        }
        description = (footballData.competitions && footballData.competitions.length>0 && footballData.competitions[0].details && footballData.competitions[0].details.length>0) ? `${FootballDataService.getDescriptionHTMLIcon(footballData)}${footballData.competitions[0].details[footballData.competitions[0].details.length-1].type.text} - ${athlete?athlete.displayName:''}` : ``;
      }
    }
    
    return {
      id: footballData.id,
      title,
      description,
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

  static toNewsCommonEvent(newsData: EspnArticle): CommonEventInterface {
    return {
      id: newsData.id,
      title: newsData.headline,
      description: newsData.description || '',
      lat: 0,
      lon: 0,
      dist: 0,
      type: 'football-news',
      time: newsData.lastModified ? new Date(newsData.lastModified) : new Date(),
      origin: 'ESPN Soccer news',
      originIconId: 'football-news',
      link: newsData.links && newsData.links.web ? newsData.links.web.href : 'https://www.espn.com/'
    };
  }

  static isHomeTeam(teamId: string, matchEvent: MatchEventWithCompetition): boolean {
    return matchEvent?.competitions[0].competitors[0].team.id===teamId;
  }
  static isAwayTeam(teamId: string, matchEvent: MatchEventWithCompetition): boolean {
    return matchEvent?.competitions[0].competitors[1].team.id===teamId;
  }

  static isGoal(footballData: MatchEventWithCompetition): boolean {
    return footballData.competitions[0].details && footballData.competitions[0].details.length>0 && FootballDataService.goalTypes.includes(footballData.competitions[0].details[footballData.competitions[0].details.length-1].type.text);
  }

  static isNotOwnGoal(footballData: MatchEventWithCompetition): boolean {
    return footballData.competitions[0].details && footballData.competitions[0].details.length>0 && FootballDataService.goalTypes.includes(footballData.competitions[0].details[footballData.competitions[0].details.length-1].type.text) && footballData.competitions[0].details[footballData.competitions[0].details.length-1].type.text !== 'Own Goal';
  }

  static isOwnGoal(footballData: MatchEventWithCompetition): boolean {
    return footballData.competitions[0].details && footballData.competitions[0].details.length>0 && FootballDataService.goalTypes.includes(footballData.competitions[0].details[footballData.competitions[0].details.length-1].type.text) && footballData.competitions[0].details[footballData.competitions[0].details.length-1].type.text === 'Own Goal';
  }

  static getMatchTitle(footballData: MatchEventWithCompetition) {
    const homeTeamId = footballData.competitions[0].competitors[0].id;
    const awayTeamId = footballData.competitions[0].competitors[1].id;
    if (footballData.competitions[0].details && footballData.competitions[0].details.length>0) {
      if (FootballDataService.isGoal(footballData)) {
        const homeScore = footballData.competitions[0].details[footballData.competitions[0].details.length-1].team.id===homeTeamId ? `<span class="blink-smooth text-warning">${footballData.competitions[0].competitors[0].score}</span>` : footballData.competitions[0].competitors[0].score;
        const awayScore = footballData.competitions[0].details[footballData.competitions[0].details.length-1].team.id===awayTeamId ? `<span class="blink-smooth text-warning">${footballData.competitions[0].competitors[1].score}</span>` : footballData.competitions[0].competitors[1].score;
        return `${footballData.competitions[0].competitors[0].team.shortDisplayName} ${homeScore} - ${awayScore} ${footballData.competitions[0].competitors[1].team.shortDisplayName}`;  
      }
      return `${footballData.competitions[0].competitors[0].team.shortDisplayName} ${footballData.competitions[0].competitors[0].score} - ${footballData.competitions[0].competitors[1].score} ${footballData.competitions[0].competitors[1].team.shortDisplayName}`;
    }
    return `${footballData.competitions[0].competitors[0].team.shortDisplayName} ${footballData.competitions[0].competitors[0].score} - ${footballData.competitions[0].competitors[1].score} ${footballData.competitions[0].competitors[1].team.shortDisplayName}`;;
  }

  static getTeam(match: MatchEventWithCompetition, teamId: string): Team | undefined {
    const team = match.competitions[0].competitors.find((_team) => {
      return _team.id === teamId;
    });
    return team?.team || undefined;
  }

  static getTeamRecordSummaryFormatted(recordSummary: string): string {
    const classes = [
      'text-success',
      'text-warning',
      'text-danger'
    ];
    return (recordSummary || '')
      .split('-')
      .map((value, index) => {
        const cssClass = classes[index] ?? '';
        return `<span class="${cssClass}">${value}</span>`;
      })
      .join(' - ');
  }
  
}

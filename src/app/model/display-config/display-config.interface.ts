import { ApiServiceStatus } from "../../services/api-status-service"
import { FootballDataCompetition } from "../../services/football-data-service"
import { OpenMeteoLocation, WeatherResponse } from "../../services/open-meteo-service"
import { NominatimResponse } from "../../services/open-streetmap-service"
import { EspnRosterResponse, MatchEventWithCompetition } from "../espn-football/espn-football-matches.interface"
import { EspnArticle } from "../espn-football/espn-football-news.interface"

export const WidgetWidthClasses = [
  'w-50',
  'w-100',
] as const;

export type WidgetWidthClassType = typeof WidgetWidthClasses[number];
export interface WidgetDisplayConfig { 
  display: boolean; 
  widthClass: string; 
  collapsed: boolean; 
  soundAlert: {enabled: boolean, speaking: boolean},
  realTime: boolean,
  realTimeOnly: boolean,
  paused: boolean,
  layout?: 'TABLE' | 'GRID'
};
export interface WidgetsDisplayConfig {
  nearEvents: WidgetDisplayConfig,
  recentEvents: WidgetDisplayConfig,
  natureEvents: WidgetDisplayConfig,
  alertsLive: WidgetDisplayConfig,
  cityAlertLiveIncidents: WidgetDisplayConfig,
  seismicPortalEvents: WidgetDisplayConfig,
  whoDiseaseNews: WidgetDisplayConfig,
  gNews: WidgetDisplayConfig,
  volcanoes: WidgetDisplayConfig,
  apiStatus: WidgetDisplayConfig,
  openMeteoLocations: WidgetDisplayConfig,
  footballDataLive: WidgetDisplayConfig,
  footballDataNews: WidgetDisplayConfig,

  alertsLiveType: string,
  cityAlertLiveCategory: string,
  cityAlertLiveType: string
}

export interface DisplayConfigInterface {
    widget: WidgetsDisplayConfig,
    map: {
      natureEvents: boolean,
      alertsLive: boolean,
      cityAlertLiveIncidents: boolean,
      seismicPortalEvents: boolean,
      volcanoes: boolean,
      openMeteoLocations: boolean
    }, 
    detail: {
      apiStatus?: ApiServiceStatus,
      openMeteo?: {location: OpenMeteoLocation, forecast: WeatherResponse, openStreetmapLocation?: NominatimResponse, openStreetmapLocationPath?: string},
      footballDataLive?: MatchEventWithCompetition,
      footballDataNews?: EspnArticle,
      footballDataTeamRoster?: EspnRosterResponse,
      footballDataCompetitions?: FootballDataCompetition[]
    }
  }
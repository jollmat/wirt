import { Component, DestroyRef, effect, HostListener, inject, OnDestroy, OnInit, SecurityContext, signal, TemplateRef } from '@angular/core';
import { DatePipe, DecimalPipe, NgClass, NgTemplateOutlet } from '@angular/common';
import { Dialog } from '@angular/cdk/dialog';
import { FormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';

import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';

import moment from 'moment';
import isEqual from 'lodash/isEqual';

import { interval, Observable, startWith, Subscription } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { DomSanitizer } from '@angular/platform-browser';

import { LeafletMap, MapLocation } from '../../../shared/components/leaflet-map/leaflet-map';
import { LeafletMapService } from '../../../../services/leaflet-map-service';

import { Header } from '../../../shared/components/header/header';
import { Footer } from '../../../shared/components/footer/footer';
import { DateRangeConverted } from '../../../shared/components/date-range-picker/date-range-picker';
import { LocationSelect } from '../../../shared/components/location-select/location-select';

import { DeviceDirective } from '../../../shared/directives/device-directive';

import { AppConfigService } from '../../../../services/app-config-service';
import { EarthquakeUsgsService } from '../../../../services/earthquake-usgs-service';
import { NasaEonetService } from '../../../../services/nasa-eonet-service';
import { AlertsLiveService } from '../../../../services/alerts-live-service';
import { CityAlertLiveService } from '../../../../services/city-alert-live-service';
import { WhoDiseaseNewsService } from '../../../../services/who-disease-news-service';
import { SeismicPortalEvent, SeismicPortalService } from '../../../../services/seismic-portal-service';
import { EarthquakePerception, SeismicMetricsService } from '../../../../services/seismic-metrics-service';
import { GNewsArticle, GNewsService } from '../../../../services/gnews-service';
import { VolcanoActivityReportInterface, VolcanoesService } from '../../../../services/volcanoes-service';
import { ApiStatusInterface, ApiStatusService } from '../../../../services/api-status-service';
import { OpenMeteoLocation, OpenMeteoService, WeatherResponse } from '../../../../services/open-meteo-service';
import { NominatimResponse, OpenStreetmapService, OSMLocation } from '../../../../services/open-streetmap-service';
import { FootballDataService } from '../../../../services/football-data-service';

import { EarthquakeFeatureUsgsInterface } from '../../../../model/earthquake-usgs/interfaces/earthquake-feature-usgs.interface';
import { NasaNatureEventInterface } from '../../../../model/nasa-eonet/interfaces/nasa-eonet-event.interface';
import { AlertsLiveEventInterface } from '../../../../model/alerts-live/alerts-live-event.interface';
import { CityAlertIncidentInterface } from '../../../../model/city-alert/city-alert-incident.interface';
import { CommonEventInterface } from '../../../../model/common/interfaces/common-event.interface';
import { WhoDiseaseNewsInterface } from '../../../../model/who-disease-news/interfaces/who-disease-news.interface';
import { Competitor, EspnAthlete, MatchDetail, MatchEventWithCompetition } from '../../../../model/espn-football/espn-football-matches.interface';
import { CompetitionNews, EspnArticle } from '../../../../model/espn-football/espn-football-news.interface';
import { DisplayConfigInterface, WidgetDisplayConfig, WidgetWidthClasses, WidgetWidthClassType } from '../../../../model/display-config/display-config.interface';

import { WEATHER_ICONS } from '../../../../model/common/interfaces/weather-icon.interface';
import { SwalService } from '../../../../services/swal-service';
import { InchesToCmPipe } from '../../../shared/pipes/inches-to-cm-pipe';
import { PoundsToKgPipe } from '../../../shared/pipes/pounds-to-kg-pipe';
import { EspnStandingsEntry, EspnStandingsResponse, EspnStandingsStat } from '../../../../model/espn-football/espn-football-standings.interface';

export interface DeviceInfo {
  isTablet: boolean,
  isMobile: boolean,
  isDesktop: boolean,
  landscape: boolean,
  portrait: boolean
};

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [Header, DatePipe, DecimalPipe, NgClass, LeafletMap, FormsModule, NgSelectModule, NgbTooltip, NgTemplateOutlet, DeviceDirective, Footer, LocationSelect, InchesToCmPipe, PoundsToKgPipe],
  providers: [DatePipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class Dashboard implements OnInit, OnDestroy {

  private datePipe = inject(DatePipe);

  private refreshSubscription5m?: Subscription;
  private refreshSubscription1m?: Subscription;
  private refreshSubscription30s?: Subscription;
  private refreshSubscription15s?: Subscription;

  viewType = signal('GRID');
  dateFrom!: Date;
  dateTo!: Date;

  currentTime = signal(Date.now());

  EarthquakeUsgsService = EarthquakeUsgsService;
  SeismicPortalService = SeismicPortalService;
  AlertsLiveService = AlertsLiveService;
  CityAlertLiveService = CityAlertLiveService;
  NasaEonetService = NasaEonetService;
  WhoDiseaseNewsService = WhoDiseaseNewsService;
  GNewsService = GNewsService;
  VolcanoesService = VolcanoesService;
  ApiStatusService = ApiStatusService;
  OpenMeteoService = OpenMeteoService;
  FootballDataService = FootballDataService;

  private appConfigService = inject(AppConfigService);
  private swal = inject(SwalService);
  private leafletMapsService = inject(LeafletMapService);
  private earthquakeUsgsService = inject(EarthquakeUsgsService);
  private nasaEonetService = inject(NasaEonetService);
  private alertsLiveService = inject(AlertsLiveService);
  private cityAlertLiveService = inject(CityAlertLiveService);
  private whoDiseaseNewsService = inject(WhoDiseaseNewsService);
  private seismicService = inject(SeismicPortalService);
  private gNewsService = inject(GNewsService);
  private volcanoesService = inject(VolcanoesService);
  private apiStatusService = inject(ApiStatusService);
  private openMeteoService = inject(OpenMeteoService);
  private openStreetmapService = inject(OpenStreetmapService);
  private footballDataService = inject(FootballDataService);  

  private dialogService = inject(Dialog);

  userCoordsSubscription?: Subscription;
  earthQuakeUsgsSubscription?: Subscription;
  nasaEonetSubscription?: Subscription;
  alertsLiveSubscription?: Subscription;
  cityAlertLiveSubscription?: Subscription;
  whoDiseaseNewsSubscription?: Subscription;
  seismicPortalSocketConnectedStatusSubscription?: Subscription;
  seismicPortalSocketConnectSubscription?: Subscription;
  seismicPortalSocketSubscription?: Subscription;
  seismicPortalStoredEventsSubscription?: Subscription;
  gNewsServiceSubscription?: Subscription;
  volcanoesServiceSubscription?: Subscription;
  apiStatusServiceSubscription?: Subscription;
  openMeteoServiceSubscription?: Subscription;
  openMeteoUserLocationSubscription?: Subscription;
  openMeteoLocationsSubscription?: Subscription;
  footballDataLiveSubscription?: Subscription;
  footballDataTeamRosterSubscription?: Subscription;
  footballDataNewsSubscription?: Subscription;
  footballDataLeagueStandingsSubscription?: Subscription;
  
  earthQuakes: EarthquakeFeatureUsgsInterface[] = [];
  natureEvents: NasaNatureEventInterface[] = [];
  alertsLiveEvents: AlertsLiveEventInterface[] = [];
  alertsLiveTypes: string[] = [];
  cityAlertLiveIncidents: CityAlertIncidentInterface[] = [];
  cityAlertLiveCategories: string[] = [];
  cityAlertLiveTypes: string[] = [];
  whoDiseaseNews: WhoDiseaseNewsInterface[] = [];
  seismicPortalEearthquakes: SeismicPortalEvent[] = [];
  gNews: GNewsArticle[] = [];
  volcanoesReports: VolcanoActivityReportInterface[] = [];
  apiStatus: ApiStatusInterface[] = [];
  apiStatusNotOperationalOnly = true;
  openMeteoLocations: {location: OpenMeteoLocation, forecast: WeatherResponse}[] = [];
  footballDataLiveCompetitions: MatchEventWithCompetition[] = [];
  footballDataLiveDetailTab: 'STATS' | 'DETAILS' = 'STATS';
  footballDataNews: CompetitionNews[] = [];
  footballDataStatsPlayer?: EspnAthlete;
  footballDataLeagueStandings?: EspnStandingsResponse;

  earthQuakesError?: string;
  natureEventsError?: string;
  alertsLiveError?: string;
  cityAlertLiveError?: string;
  whoDiseaseNewsError?: string;
  gNewsError?: string;
  volcanoesError?: string;
  apiStatusError?: string;
  openMeteoLocationsError?: string;
  footballDataLiveError?: string;
  footballDataNewsError?: string;

  nearEventsSortConfig: {field: string, dir: 'ASC' | 'DESC'} = {field:'time', dir:'DESC'};
  recentEventsSortConfig: {field: string, dir: 'ASC' | 'DESC'} = {field:'time', dir:'DESC'};
  earthQuakesSortConfig: {field: string, dir: 'ASC' | 'DESC'} = {field:'time', dir:'DESC'};
  natureEventsSortConfig: {field: string, dir: 'ASC' | 'DESC'} = {field:'time', dir:'DESC'};
  alertsLiveSortConfig: {field: string, dir: 'ASC' | 'DESC'} = {field:'time', dir:'DESC'};
  cityAlertSortConfig: {field: string, dir: 'ASC' | 'DESC'} = {field:'time', dir:'DESC'};
  whoDiseaseNewsSortConfig: {field: string, dir: 'ASC' | 'DESC'} = {field:'time', dir:'DESC'};
  seismicPortalEearthquakesSortConfig: {field: string, dir: 'ASC' | 'DESC'} = {field:'time', dir:'DESC'};
  gNewsSortConfig: {field: string, dir: 'ASC' | 'DESC'} = {field:'time', dir:'DESC'};
  volcanoesSortConfig: {field: string, dir: 'ASC' | 'DESC'} = {field:'time', dir:'DESC'};
  apiStatusSortConfig: {field: string, dir: 'ASC' | 'DESC'} = {field:'name', dir:'ASC'};
  openMeteoSortConfig: {field: string, dir: 'ASC' | 'DESC'} = {field:'name', dir:'ASC'};
  footballDataLiveSortConfig: {field: string, dir: 'ASC' | 'DESC'} = {field:'startDate', dir:'ASC'};
  footballDataNewsSortConfig: {field: string, dir: 'ASC' | 'DESC'} = {field:'lastModified', dir:'DESC'};
  footballDataRosterSortConfig: {field: string, dir: 'ASC' | 'DESC'} = {field:'position', dir:'ASC'};
  footballDataLeagueStandingsSortConfig: {field: string, dir: 'ASC' | 'DESC'} = {field:'rank', dir:'ASC'};

  /* Map & Widgets display config */
  displayConfig!: DisplayConfigInterface;
  displayConfigEditing!: DisplayConfigInterface;
  locations: MapLocation[] = [];

  maximizedWidgetId?: string;

  typesIcons: {type: string, icon: string}[] = [
    {type: 'gathering', icon: 'fa-people-group'},
    {type: 'clashes', icon: 'fa-hand-fist'},
    {type: 'shooting', icon: 'fa-gun'},
    {type: 'assault', icon: 'fa-person-rifle'},
    {type: 'closure', icon: 'fa-road-barrier'},
    {type: 'api-status', icon: 'fa-signal'},
    {type: 'football-news', icon: 'fa-futbol'},
    {type: 'football-data', icon: 'fa-futbol'},
    {type: 'open-meteo', icon: 'fa-cloud-sun-rain'},

    {type: 'crime', icon: 'fa-skull'},
    {type: 'violent crime', icon: 'fa-gun'},
    {type: 'disaster', icon: 'fa-burst'},
    {type: 'fire', icon: 'fa-fire'},
    {type: 'health', icon: 'fa-house-medical'},
    {type: 'infra', icon: 'fa-warning'},
    {type: 'report', icon: 'fa-newspaper'},
    {type: 'unrest', icon: 'fa-explosion'},
    {type: 'weather', icon: 'fa-cloud-showers-water'},
    {type: 'Weather events', icon: 'fa-cloud-showers-water'},
    {type: 'demonstration', icon: 'fa-binoculars'},
    {type: 'piracy', icon: 'fa-skull-crossbones'},
    {type: 'armed clash', icon: 'fa-person-rifle'},
    {type: 'fighting', icon: 'fa-hand-fist'},
    {type: 'vessel attack', icon: 'fa-ship'},
    {type: 'earthquake', icon: 'fa-house-chimney-crack'},
    {type: 'emergencia', icon: 'fa-truck-medical'},
    {type: 'urgence', icon: 'fa-truck-medical'},
    {type: 'emergenza', icon: 'fa-truck-medical'},
    {type: 'emergència', icon: 'fa-truck-medical'},
    {type: 'emergency', icon: 'fa-truck-medical'},
    {type: 'coastal flood advisory', icon: 'fa-house-flood-water'},
    {type: 'flash flood warning', icon: 'fa-house-flood-water'},
    {type: 'flood advisory', icon: 'fa-house-flood-water'},
    {type: 'flood warning', icon: 'fa-house-flood-water'},
    {type: 'flood watch', icon: 'fa-house-flood-water'},
    {type: 'volcanic bulletin', icon: 'fa-volcano'},
    {type: 'volcano aviation notice', icon: 'fa-volcano'},
    {type: 'tropical cyclone', icon: 'fa-volcano'},
    {type: 'volcano unrest', icon: 'fa-volcano'},
    {type: 'tropical cyclone', icon: 'fa-hurricane'},
    {type: 'advice / health', icon: 'fa-comment-medical'},
    {type: 'rescue / rescue road trap', icon: 'fa-life-ring'},
    {type: 'smoke alert', icon: 'fa-smog'},
    {type: 'delito', icon: 'fa-skull'},
    {type: 'collision', icon: 'fa-burst'},
    {type: 'crash', icon: 'fa-burst'},
    {type: 'colisión', icon: 'fa-burst'},
    {type: 'load shedding', icon: 'fa-plug-circle-minus'},
    {type: 'accident', icon: 'fa-triangle-exclamation'},
    {type: 'road condition', icon: 'fa-person-digging'},
    {type: 'roadwork', icon: 'fa-person-digging'},
    {type: 'closure', icon: 'fa-road-barrier'},
    {type: 'closed roads', icon: 'fa-road-barrier'},
    {type: 'power outage', icon: 'fa-plug-circle-minus'},
    {type: 'ground stop', icon: 'fa-hand'},
    {type: 'road work', icon: 'fa-person-digging'},
    {type: 'construction', icon: 'fa-person-digging'},
    {type: 'trafikk', icon: 'fa-traffic-light'},
    {type: 'airport closure', icon: 'fa-plane-lock'},
    {type: 'waze incidents', icon: 'fa-biohazard'},
    {type: 'waze incident', icon: 'fa-biohazard'},
    {type: 'waze_accident', icon: 'fa-biohazard'},
    {type: 'border wait time', icon: 'fa-hourglass'},
    {type: 'active roadwork', icon: 'fa-person-digging'},
    {type: 'missing person', icon: 'fa-person-circle-exclamation'},
    {type: 'persona desapareguda', icon: 'fa-person-circle-exclamation'},
    {type: 'personne disparue', icon: 'fa-person-circle-exclamation'},
    {type: 'pessoa desaparecida', icon: 'fa-person-circle-exclamation'},
    {type: 'persona desaparecida', icon: 'fa-person-circle-exclamation'},
    {type: 'sigmet thunderstorms', icon: 'fa-cloud-bolt'},
    {type: 'heatwave warning', icon: 'fa-temperature-arrow-up'},
    {type: 'strong winds and rough seas warning', icon: 'fa-wind'},
    {type: 'moderate rain', icon: 'fa-cloud-rain'},
    {type: 'gale warning', icon: 'fa-cloud-showers-water'},
    {type: 'weather warning', icon: 'fa-warning'},
    {type: 'wind advisory', icon: 'fa-wind'},
    {type: 'winter weather advisory', icon: 'fa-snowflake'},
    {type: 'high wind watch', icon: 'fa-wind'},
    {type: 'severe wind report', icon: 'fa-wind'},
    {type: 'fog', icon: 'fa-smog'},
    {type: 'lluvias', icon: 'fa-cloud-rain'},
    {type: 'temperaturas máximas', icon: 'fa-temperature-arrow-up'},
    {type: 'deshielos', icon: 'fa-icicles'},
    {type: 'costeros', icon: 'fa-warning'},
    {type: 'seism-portal', icon: 'fa-house-chimney-crack'},
    {type: 'crimine', icon:'fa-gavel'}
  ];
  mapSelectorMaximized = signal(true);

  userCoords = signal<{ latitude: number; longitude: number } | null>(null);
  userNearKm = 100;
  nearKmOptions = [5,10,50,100,250,500,1000,2500,5000];

  withinTimeOptions: {text: string, value: number}[] = [
    {text: '10 min', value: 0.1667},
    {text: '15 min', value: 0.25},
    {text: '30 min', value: 0.5},
    {text: '1 hour', value: 1},
    {text: '12 hour', value: 12},
    {text: '24 hour', value: 24}
  ]
  withinTimeHours = this.withinTimeOptions[0].value;

  widgetWidthClasses = [...WidgetWidthClasses];

  deviceInfo: DeviceInfo = {
    isTablet: false,
    isMobile: false,
    isDesktop: true,
    landscape: true,
    portrait: false
  };

  /* Voice alerts */
  voiceLanguage = 'en-GB';
  voices: SpeechSynthesisVoice[] = [];
  voicesAvailable: SpeechSynthesisVoice[] = [];
  currentVoice?: SpeechSynthesisVoice;

  realTimeMode = signal(false);

  constructor(
    private sanitizer: DomSanitizer
  ) {

    this.detectDevice();

    const destroyRef = inject(DestroyRef);
    interval(60 * 1000).pipe(
      startWith(0),
      takeUntilDestroyed(destroyRef)
    ).subscribe(() => {
      this.currentTime.set(Date.now());
    });

    effect(() => {
      const coords = this.userCoords();
      if (coords) {
        //console.log('Coordinates changed:', coords);
      }
    });
  }

  @HostListener('window:resize')
  @HostListener('window:orientationchange')
  detectDevice() {
    const width = window.innerWidth;
    const height = window.innerHeight;

    if (width <= 767) {
      this.deviceInfo = {
        isMobile: true,
        isTablet: false,
        isDesktop: false,
        landscape: width > height,
        portrait: height > width
      };
    } else if (width <= 1366) {
      this.deviceInfo = {
        isMobile: false,
        isTablet: true,
        isDesktop: false,
        landscape: width > height,
        portrait: height > width
      };
    } else {
      this.deviceInfo = {
        isMobile: false,
        isTablet: false,
        isDesktop: true,
        landscape: width > height,
        portrait: height > width
      };
    }
  }

  storeDisplayConfig() {
    this.appConfigService.storeDisplayConfig(this.displayConfig);
  }

  updateWidgetDisplayConfig(widgetId: string, widgetDisplayConf: WidgetDisplayConfig) {
    switch(widgetId) {
      case 'nearEvents':
        this.displayConfig.widget.nearEvents = widgetDisplayConf;
        break;
      case 'recentEvents':
        this.displayConfig.widget.recentEvents = widgetDisplayConf;
        break;
      case 'usgsEarthquakes':
        this.displayConfig.widget.earthQuakes = widgetDisplayConf;
        break;
      case 'seismicPortal':
        this.displayConfig.widget.seismicPortalEvents = widgetDisplayConf;
        break;
      case 'alertsLive':
        this.displayConfig.widget.alertsLive = widgetDisplayConf;
        break;
      case 'cityAlert':
        this.displayConfig.widget.cityAlertLiveIncidents = widgetDisplayConf;
        break;
      case 'naturalEvents':
        this.displayConfig.widget.natureEvents = widgetDisplayConf;
        break;
      case 'whoDisease':
        this.displayConfig.widget.whoDiseaseNews = widgetDisplayConf;
        break;
      case 'gNews':
        this.displayConfig.widget.gNews = widgetDisplayConf;
        break;
      case 'volcanoes':
        this.displayConfig.widget.volcanoes = widgetDisplayConf;
        break;
    }
    this.storeDisplayConfig();
  }

  updateWidgetWidth(widgetId: string, widgetDisplayConf: WidgetDisplayConfig, widthClass: WidgetWidthClassType) {
    widgetDisplayConf.widthClass = widthClass;
    this.updateWidgetDisplayConfig(widgetId, widgetDisplayConf);
  }

  updateWidgetLayout(widgetId: string, widgetDisplayConf: WidgetDisplayConfig, layout: 'TABLE' | 'GRID') {
    widgetDisplayConf.layout = layout;
    this.updateWidgetDisplayConfig(widgetId, widgetDisplayConf);
  }

  sanitizeHtml(html: string): string {
    return this.sanitizer.sanitize(SecurityContext.HTML, html) ?? '';
  }

  sanitizeUrl(url: string): string {
    try {
      const parsedUrl = new URL(url);

      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        return '';
      }

      return parsedUrl.href;
    } catch {
      return '';
    }
  }

  getSeismicPortalEventIconColor(earthquakePerception?: EarthquakePerception): string {
    let res = '#b1afaf';
    if (earthquakePerception?.level) {
      switch(earthquakePerception.level) {
        case 'very-weak':
        case 'weak':
          res = 'rgb(172, 248, 157)';
          break;
        case 'light':
        case 'moderate':
          res = 'rgb(228, 203, 59)';
          break;
        case 'strong':
        case 'very-strong':
          res = '#dc0028';
          break;
      }
    }
    return res;
  }

  getFaIconByTypeOrCategory(type: string, category?: string): string {
    let iconClass = this.typesIcons.find((_typeIcon) => _typeIcon.type.toLowerCase()===type.toLowerCase())?.icon;
    if (!iconClass && category) {
      iconClass = this.typesIcons.find((_typeIcon) => _typeIcon.type.toLowerCase()===category.toLowerCase())?.icon;
    }
    return iconClass || 'fa-exclamation-circle';
  }

  setViewType(vType: 'MAP' | 'GRID') {
    this.viewType.set(vType);
  }

  getFormattedDate(d: Date, strFormat = 'YYYY-MM-DD'): string {
    return moment(d).format(strFormat);
  }

  getItemDisplayConfig(source: string, type: string, category?: string, iconColor?: string): {icon: string, iconTag: string, color: string} {
    let color = iconColor || '';
    let icon = '';
    switch (source) {
      case 'earthQuakes':
        icon = 'fa-house-chimney-crack';
        color = iconColor || '#dca900';
        break;
      case 'volcanoes':
        icon = 'fa-volcano';
        color = iconColor || '#dc4d00';
        break;
      case 'natureEvents':
        icon = 'fa-cloud-bolt';
        color = iconColor || '#040d57';
        if (category) {
          switch(category) {
            case 'Severe Storms':
              icon = 'fa-cloud-bolt';
              break;
            case 'Wildfires':
              icon = 'fa-fire';
              color = '#9a0606';
              break;
            case 'Sea and Lake Ice':
              icon = 'fa-icicles';
              color = '#3192d2';
              break;
          }
        }
        break;
      case 'alertsLive':
        icon = this.getFaIconByTypeOrCategory(type);
        color = iconColor || '#dc0b00';
        break;
      case 'cityAlert':
        icon = this.getFaIconByTypeOrCategory(type, category);
        color = iconColor || '#dc0b00';
        break;
      case 'seismPortal':
        icon = this.getFaIconByTypeOrCategory('seism-portal');
        color = iconColor || '#dc0b00';
        break;
      case 'api-status':
        icon = this.getFaIconByTypeOrCategory('api-status');
        color = iconColor || '#dc0b00';
        break;
      case 'football-data':
        icon = this.getFaIconByTypeOrCategory(source);
        color = iconColor || '#dc0b00';
        break;
      case 'football-news':
        icon = this.getFaIconByTypeOrCategory(source);
        color = iconColor || '#dc0b00';
        break;
      case 'open-meteo':
        icon = this.getFaIconByTypeOrCategory(source);
        color = iconColor || 'orange';
        break;
    }
    return {
      icon,
      iconTag: `<span class="icon-wrapper p-1" style="box-shadow: 0 2px 6px rgba(0, 0, 0, .35);border-radius:25px; background-color:${color} !important;color:#fff !important;"><i class="fas ${icon}"></i></span>`,
      color
    };
  }

  isToday(date: Date | string | null): boolean {
    if (!date) {
      return true;
    }
    const inputDate = new Date(date);
    const today = new Date();

    return (
      inputDate.getDate() === today.getDate() &&
      inputDate.getMonth() === today.getMonth() &&
      inputDate.getFullYear() === today.getFullYear()
    );
  }

  isWithinTime(date: string | Date, hours = this.withinTimeHours): boolean {
    const eventTime = new Date(date).getTime();
    const now = Date.now();

    const difference = now - eventTime;

    return difference >= 0 && difference < hours * 60 * 60 * 1000;
  }

  onDateRangeChange(event: DateRangeConverted): void {
    this.realTimeMode.set(!event.from && !event.to);

    if (this.realTimeMode()) {
      event = {from: new Date(), to: new Date()};
      event.from?.setHours(0);
      event.from?.setMinutes(0);
      event.from?.setSeconds(0);
      event.to?.setHours(23);
      event.to?.setMinutes(59);
      event.to?.setSeconds(59);
    }

    if (event.from && event.to) {
      event.from.setHours(0);
      event.from.setMinutes(0);
      event.from.setSeconds(0);
      event.to.setHours(23);
      event.to.setMinutes(59);
      event.to.setSeconds(59);
      this.dateFrom = event.from;
      this.dateTo = event.to;
    }
    this.requestData5m();
    this.requestData1m();
    this.requestData15s();
    this.requestData30s();
  }

  toggleSort(sortConfig: {field: string, dir: 'ASC' | 'DESC'}, field: string) {
    if (sortConfig.field===field) {
      sortConfig.dir = sortConfig.dir==='ASC' ? 'DESC' : 'ASC';
    }
    sortConfig.field = field;
  }

  requestData5m() {
    if (this.displayConfig) {
      this.loadOpenMeteo();
    }
  }

  requestData1m() {
    if (this.displayConfig) {
      this.loadEarthquakes();
      this.loadNaturalEvents();
      this.loadAlertsLive();
      this.loadCityAlertsLive();
      this.loadVolcanoes();
      this.loadApiStatus();
      this.loadWhoDiseaseNews();
      this.loadGNews();
    }
  }

  requestData30s() {
    if (this.displayConfig) {
      this.loadFootballDataNews();
    }
  }

  requestData15s() {
    if (this.displayConfig) {
      this.loadFootbalDataMatches();
    }
  }

  loadGNews() {
    this.gNewsError = undefined;
    if (this.displayConfig.widget.gNews.display && !this.displayConfig.widget.gNews.paused && ((!this.realTimeMode() && !this.displayConfig.widget.gNews.realTimeOnly) || (this.realTimeMode() && this.displayConfig.widget.gNews.realTime))){
      this.gNewsServiceSubscription = this.gNewsService.obtenerNoticias().subscribe({
        next: (_gNews) => {
          this.displayConfig.widget.gNews.display = true;
          this.gNews = _gNews.articles;
        }, 
        error: (_error) => {
          this.gNewsError = _error.error.error;
          this.displayConfig.widget.gNews.display = false;
        }
      });
    }
  }
  loadWhoDiseaseNews() {
    this.whoDiseaseNewsError = undefined;
    if (this.displayConfig.widget.whoDiseaseNews.display && !this.displayConfig.widget.whoDiseaseNews.paused && ((!this.realTimeMode() && !this.displayConfig.widget.whoDiseaseNews.realTimeOnly) || (this.realTimeMode() && this.displayConfig.widget.whoDiseaseNews.realTime))){
      this.whoDiseaseNewsSubscription = this.whoDiseaseNewsService.getWhoDiseaseNews(this.dateFrom, this.dateTo).subscribe({
        next: (_whoDiseaseNews) => {
          this.displayConfig.widget.whoDiseaseNews.display = true;
          this.whoDiseaseNews = _whoDiseaseNews;
        }, 
        error: (_error) => {
          this.whoDiseaseNewsError = _error.error.error;
          this.displayConfig.widget.whoDiseaseNews.display = false;
        }
      });
    }
  }
  loadOpenMeteo() {
    this.openMeteoLocationsError = undefined;
    if (this.displayConfig.widget.openMeteoLocations.display && !this.displayConfig.widget.openMeteoLocations.paused && ((!this.realTimeMode() && !this.displayConfig.widget.openMeteoLocations.realTimeOnly) || (this.realTimeMode() && this.displayConfig.widget.openMeteoLocations.realTime))){
      const locations: OpenMeteoLocation[] = this.openMeteoService.getStoredLocations();
      const userLocation = this.openMeteoService.userLocation$.getValue();

      if (userLocation) {
        locations.push(userLocation);
      }

      this.openMeteoServiceSubscription = this.openMeteoService.getForecasts(locations).subscribe({
        next: (_res) => {
          this.displayConfig.widget.openMeteoLocations.display = true;
          this.openMeteoLocations = _res;
        },
        error: (_error) => {
          this.openMeteoLocationsError = _error.error.error;
          this.displayConfig.widget.openMeteoLocations.display = false;
        }
      });
    }
  }
  loadApiStatus() {
    this.apiStatusError = undefined;
    if (this.displayConfig.widget.apiStatus.display && !this.displayConfig.widget.apiStatus.paused && ((!this.realTimeMode() && !this.displayConfig.widget.apiStatus.realTimeOnly) || ((this.isToday(this.dateFrom) && this.isToday(this.dateTo)) || (this.realTimeMode() && this.displayConfig.widget.apiStatus.realTime)))){
      this.apiStatusServiceSubscription = this.apiStatusService.getApis().subscribe({
        next: (_apiStatus) => {
          this.displayConfig.widget.apiStatus.display = true;
          this.apiStatus = _apiStatus;
        },
        error: (_error) => {
          this.apiStatusError = _error.error.error;
          this.displayConfig.widget.apiStatus.display = false;
        }
      });
    }
  }
  loadVolcanoes() {
    this.volcanoesError = undefined;
    if (this.displayConfig.widget.volcanoes.display && !this.displayConfig.widget.volcanoes.paused && ((!this.realTimeMode() && !this.displayConfig.widget.volcanoes.realTimeOnly) || (this.realTimeMode() && this.displayConfig.widget.volcanoes.realTime))){
      this.volcanoesServiceSubscription = this.volcanoesService.getVolcanoes().subscribe({
        next: (_volcanosInfo) => {
          this.displayConfig.widget.volcanoes.display = true;
          this.volcanoesReports = [];
          _volcanosInfo.forEach((_volcanoInfo) => {
            _volcanoInfo.reports.forEach((_volcanoReport) => {
              this.volcanoesReports.push(_volcanoReport);
            });
          });
        },
        error: (_error) => {
          this.volcanoesError = _error.error.error;
          this.displayConfig.widget.volcanoes.display = false;
        }
      });
    }
  }
  loadCityAlertsLive() {
    this.cityAlertLiveError = undefined;
    if ((this.displayConfig.widget.cityAlertLiveIncidents.display && !this.displayConfig.widget.cityAlertLiveIncidents.paused && ((!this.realTimeMode() && !this.displayConfig.widget.cityAlertLiveIncidents.realTimeOnly) || (this.realTimeMode() && this.displayConfig.widget.cityAlertLiveIncidents.realTime)))){
      this.cityAlertLiveSubscription = this.cityAlertLiveService.getCityAlertIncidents(this.dateFrom, this.dateTo).subscribe({
        next: (_cityAlertLiveIncidents) => {
          this.displayConfig.widget.cityAlertLiveIncidents.display = true;
          function getUniqueCategories(
            incidents: CityAlertIncidentInterface[]
          ): string[] {
            return [...new Set(incidents.map(incident => incident.category))].sort((a,b) => a>b?1:-1);
          }
          this.cityAlertLiveCategories = getUniqueCategories(_cityAlertLiveIncidents);
          this.cityAlertLiveCategories.unshift('all');
          function getUniqueTypes(
            incidents: CityAlertIncidentInterface[]
          ): string[] {
            return [...new Set(incidents.map(incident => incident.type))].sort((a,b) => a>b?1:-1);
          }
          this.cityAlertLiveTypes = getUniqueTypes(_cityAlertLiveIncidents);
          this.cityAlertLiveTypes.unshift('all');
          this.cityAlertLiveIncidents = _cityAlertLiveIncidents.sort((a,b) => a.time>b.time? -1 : 1);
        },
        error: (_error) => {
          this.cityAlertLiveError = _error.error.error;
          this.displayConfig.widget.cityAlertLiveIncidents.display = false;
        }
      });
    }
  }
  loadAlertsLive() {
    this.alertsLiveError = undefined;
    if (this.displayConfig.widget.alertsLive.display && !this.displayConfig.widget.alertsLive.paused && ((!this.realTimeMode() && !this.displayConfig.widget.alertsLive.realTimeOnly) || (this.realTimeMode() && this.displayConfig.widget.alertsLive.realTime))) {
      this.alertsLiveSubscription = this.alertsLiveService.getAlertsLiveEvents(this.dateFrom, this.dateTo).subscribe({
        next: (_alertsLiveEvents) => {
          this.displayConfig.widget.alertsLive.display = true;
          // Categories filter
          function getUniqueTypes(
            events: AlertsLiveEventInterface[]
          ): string[] {
            return [...new Set(events.map(event => event.type))].sort((a,b) => a>b?1:-1);
          }
          this.alertsLiveTypes = getUniqueTypes(_alertsLiveEvents);
          this.alertsLiveTypes.unshift('all');
          this.alertsLiveEvents = _alertsLiveEvents.sort((a,b) => a.last_seen>b.last_seen? -1 : 1);
        },
        error: (_error) => {
          this.alertsLiveError = _error.error.error;
          this.alertsLiveEvents = this.alertsLiveService.getStoredAlertLiveEvents();
          this.displayConfig.widget.alertsLive.display = false;
        }
      });
    }
  }
  loadNaturalEvents() {
    this.natureEventsError = undefined;
    if (this.displayConfig.widget.natureEvents.display && !this.displayConfig.widget.natureEvents.paused && ((!this.realTimeMode() && !this.displayConfig.widget.natureEvents.realTimeOnly) || (this.realTimeMode() && this.displayConfig.widget.natureEvents.realTime))) {
      this.nasaEonetSubscription = this.nasaEonetService.getNaturalEvents(this.dateFrom, this.dateTo).subscribe({
        next: (_naturalEvents) => {
          this.displayConfig.widget.natureEvents.display = true;
          this.natureEvents = [];
          _naturalEvents.forEach((_naturalEvent) => {
            _naturalEvent.geometry.forEach((_naturalEventItem) => {
              _naturalEventItem.title = _naturalEvent.title;
              _naturalEventItem.description = _naturalEvent.description || (`${_naturalEventItem.magnitudeValue} ${_naturalEventItem.magnitudeUnit}`);
              _naturalEventItem.url = _naturalEvent.link;
              _naturalEventItem.type = _naturalEvent.categories.map(category => category.title).join(", ");
              this.natureEvents.push(_naturalEventItem);
            });
          });
          this.natureEvents.sort((a,b) => {
            const aDate = new Date(a.date);
            const bDate = new Date(b.date)
            return (aDate && bDate && aDate.getTime()>bDate.getTime()) ? -1 : 1;
          });
        },
        error: (_error) => {
          this.natureEventsError = _error.error.error;
          this.displayConfig.widget.natureEvents.display = false;
        }
      });
    }
  }
  loadEarthquakes() {
    this.earthQuakesError = undefined;
    if (this.displayConfig.widget.earthQuakes.display && !this.displayConfig.widget.earthQuakes.paused && ((!this.realTimeMode() && !this.displayConfig.widget.earthQuakes.realTimeOnly) || (this.realTimeMode() && this.displayConfig.widget.earthQuakes.realTime))) {
      this.earthQuakeUsgsSubscription = this.earthquakeUsgsService.getEarthQuakes(this.dateFrom, this.dateTo).subscribe({
        next: (_earthquakesLast24h) => {
          this.displayConfig.widget.earthQuakes.display = true;
          this.earthQuakes = _earthquakesLast24h.sort((a,b) => a.properties.time>b.properties.time? -1 : 1);
        },
        error: (_error) => {
          this.earthQuakesError = _error.error.error;
          this.displayConfig.widget.earthQuakes.display = false;
        }
      });
    }
  }
  loadFootballDataNews() {
    this.footballDataNewsError = undefined;
    if (this.displayConfig.widget.footballDataNews.display && !this.displayConfig.widget.footballDataNews.paused && ((!this.realTimeMode() && !this.displayConfig.widget.footballDataNews.realTimeOnly) || (this.realTimeMode() && this.displayConfig.widget.footballDataNews.realTime))){
      this.footballDataNewsSubscription = this.footballDataService.getAllCompetitionNews().subscribe({
        next: (_footballNewsData) => {
          this.footballDataNews = _footballNewsData;
          if (this.footballDataNews.length>0 && this.displayConfig.detail.footballDataNews) {
            this.footballDataNews.forEach((_footballDataNews) => {
              _footballDataNews.articles.forEach((_article) => {
                if (_article.id === this.displayConfig.detail.footballDataNews?.id) {
                  this.displayConfig.detail.footballDataNews = _article;
                }
              });
            })
          }
        },
        error: (err) => {
          this.footballDataNewsError = err;
        }
      });
    }
  }
  loadFootbalDataMatches() {
    this.footballDataLiveError = undefined;
    if (this.displayConfig.widget.footballDataLive.display && !this.displayConfig.widget.footballDataLive.paused && ((!this.realTimeMode() && !this.displayConfig.widget.footballDataLive.realTimeOnly) || (this.realTimeMode() && this.displayConfig.widget.footballDataLive.realTime))){
      this.footballDataLiveSubscription = this.footballDataService.getMatches().subscribe({
        next: (_liveMatchesData) => {
          this.footballDataLiveCompetitions = _liveMatchesData;
          if (this.footballDataLiveCompetitions.length>0 && this.displayConfig.detail.footballDataLive) {
            this.footballDataLiveCompetitions.forEach((_footballDataLiveCompetition) => {
              if (_footballDataLiveCompetition.id === this.displayConfig.detail.footballDataLive?.id) {
                this.displayConfig.detail.footballDataLive = _footballDataLiveCompetition;
              }
            })
          }
        },
        error: (err) => {
          this.footballDataLiveError = err;
        }
      });
    }
  }

  getStatsTextClass(concept: string, values: string[], teamIdx: 0 | 1): string {
    const positiveWin = ['appearances', 'wonCorners', 'goalAssists', 'possessionPct', 'shotAssists', 'shotsOnTarget', 'totalGoals', 'totalShots'];
    if (positiveWin.includes(concept)) {
        return Number(values[teamIdx])>Number(values[teamIdx===0?1:0]) ? 'text-success' : ((Number(values[teamIdx])<Number(values[teamIdx===0?1:0])) ? 'text-danger' : '');
    } else {
      return Number(values[teamIdx])<Number(values[teamIdx===0?1:0]) ? 'text-success' : ((Number(values[teamIdx])>Number(values[teamIdx===0?1:0])) ? 'text-danger' : '');
    }
  }

  getWeatherDescription(code: number): string {
    return OpenMeteoService.getWeatherDescription(code);
  }

  getWeatherIcon(code: number, isDay: number): string {
    return OpenMeteoService.getWeatherIcon(code, isDay);
  }

  getStringToDate(dateStr: string): Date {
    return new Date(dateStr);
  }

  addingStreetmapLocation = signal(false);
  appendOpenStreetmapLocation(openStreetmapLocation: OSMLocation) {
    this.addingStreetmapLocation.set(true);
    this.openMeteoService.storeLocation({
      lat: Number(openStreetmapLocation.lat),
      lon: Number(openStreetmapLocation.lon),
      name: openStreetmapLocation.address.city || openStreetmapLocation.address.village  || openStreetmapLocation.address.town || openStreetmapLocation.address.county || '?'
    }).subscribe({
      next: () => {
        this.addingStreetmapLocation.set(false);
      }
    });
  }

  removeOpenMeteoLocation(location: {location: OpenMeteoLocation, forecast: WeatherResponse}) {
    this.openMeteoService.removeOpenMeteoLocation({
      lat: Number(location.location.lat),
      lon: Number(location.location.lon),
      name: location.location.name
    }, this.openMeteoLocations.map((_openMeteoLocation) => _openMeteoLocation.location)).subscribe(() => {});
  }

  get filteredNearEvents(): CommonEventInterface[] {
    const sortConfig = this.nearEventsSortConfig;
    const res: CommonEventInterface[] = [];

    if (this.displayConfig) {
      if (this.displayConfig.widget.earthQuakes.display) {
        this.filteredEarthquakes.forEach((_event) => {
          const commonEvent = EarthquakeUsgsService.toCommonEvent(_event);
          if (this.isWithinRadius(commonEvent.lat, commonEvent.lon)) {
            res.push(commonEvent);
          }
        });
      }
      if (this.displayConfig.widget.natureEvents.display) {
        this.filteredNatureEvents.forEach((_event) => {
          const commonEvent = NasaEonetService.toCommonEvent(_event);
          if (this.isWithinRadius(commonEvent.lat, commonEvent.lon)) {
            res.push(commonEvent);
          }
        });
      }
      if (this.displayConfig.widget.alertsLive.display) {
      this.filteredAlertsLiveEvents.forEach((_event) => {
          const commonEvent = AlertsLiveService.toCommonEvent(_event);
          if (this.isWithinRadius(commonEvent.lat, commonEvent.lon)) {
            res.push(commonEvent);
          }
        });
      }
      if (this.displayConfig.widget.cityAlertLiveIncidents.display) {
        this.filteredCityAlertLiveIncidents.forEach((_event) => {
          const commonEvent = CityAlertLiveService.toCommonEvent(_event);
          if (this.isWithinRadius(commonEvent.lat, commonEvent.lon)) {
            res.push(commonEvent);
          }
        });
      }
      if (this.displayConfig.widget.seismicPortalEvents.display) {
        this.filteredSeismicPortalEearthquakes.forEach((_event) => {
          const commonEvent = SeismicPortalService.toCommonEvent(_event);
          if (this.isWithinRadius(commonEvent.lat, commonEvent.lon)) {
            res.push(commonEvent);
          }
        });
      }
      if (this.displayConfig.widget.openMeteoLocations.display) {
        this.filteredOpenMeteoLocations.forEach((_event) => {
          const commonEvent = OpenMeteoService.toCommonEvent(_event);
          if (this.isWithinRadius(commonEvent.lat, commonEvent.lon)) {
            res.push(commonEvent);
          }
        });
      }
    }
    return res.sort((a,b) => {
      let append = 1;
      if (sortConfig.field==='time') {
        const aTime = a.time ? new Date(a.time).getTime() : 0;
        const bTime = a.time ? new Date(b.time).getTime() : 0;
        if (sortConfig.dir==='DESC') {
          append = aTime > bTime ? -1 : 1;
        } else {
          append = aTime > bTime ? 1 : -1;
        }
      }
      if (sortConfig.field==='type') {
        if (sortConfig.dir==='DESC') {
          append = a.type > b.type ? -1 : 1;
        } else {
          append = a.type > b.type ? 1 : -1;
        }
      }
      if (sortConfig.field==='category') {
        if (sortConfig.dir==='DESC') {
          append = (a.category || '') > (b.category || '') ? -1 : 1;
        } else {
          append = (a.category || '') > (b.category || '') ? 1 : -1;
        }
      }
      if (sortConfig.field==='origin') {
        if (sortConfig.dir==='DESC') {
          append = a.origin > b.origin ? -1 : 1;
        } else {
          append = a.origin > b.origin ? 1 : -1;
        }
      }
      if (sortConfig.field==='title') {
        if (sortConfig.dir==='DESC') {
          append = a.title > b.title ? -1 : 1;
        } else {
          append = a.title > b.title ? 1 : -1;
        }
      }
      if (sortConfig.field==='description') {
        if (sortConfig.dir==='DESC') {
          append = a.description > b.description ? -1 : 1;
        } else {
          append = a.description > b.description ? 1 : -1;
        }
      }
      if (sortConfig.field==='dist') {
        if (sortConfig.dir==='DESC') {
          append = this.getDistanceKm(a.lat, a.lon) > this.getDistanceKm(b.lat, b.lon) ? -1 : 1;
        } else {
          append = this.getDistanceKm(a.lat, a.lon) > this.getDistanceKm(b.lat, b.lon) ? 1 : -1;
        }
      }
      return append;
    });
  }

  get filteredRecentEvents(): CommonEventInterface[] {
    const sortConfig = this.recentEventsSortConfig;
    const res: CommonEventInterface[] = [];
    if (this.displayConfig) {
      if (this.displayConfig.widget.earthQuakes.display) {
        this.filteredEarthquakes.forEach((_event) => {
          const commonEvent = EarthquakeUsgsService.toCommonEvent(_event);
          if (this.isWithinTime(commonEvent.time, this.withinTimeHours)) {
            res.push(commonEvent);
          }
        });
      }
      if (this.displayConfig.widget.natureEvents.display) {
        this.filteredNatureEvents.forEach((_event) => {
          const commonEvent = NasaEonetService.toCommonEvent(_event);
          if (this.isWithinTime(commonEvent.time, this.withinTimeHours)) {
            res.push(commonEvent);
          }
        });
      }
      if (this.displayConfig.widget.openMeteoLocations.display) {
        this.filteredOpenMeteoLocations.forEach((_event) => {
          const commonEvent = OpenMeteoService.toCommonEvent(_event);
          if (this.isWithinTime(commonEvent.time)) {
            res.push(commonEvent);
          }
        });
      }
      if (this.displayConfig.widget.alertsLive.display) {
        this.filteredAlertsLiveEvents.forEach((_event) => {
          const commonEvent = AlertsLiveService.toCommonEvent(_event);
          if (this.isWithinTime(commonEvent.time, this.withinTimeHours)) {
            res.push(commonEvent);
          }
        });
      }
      if (this.displayConfig.widget.cityAlertLiveIncidents.display) {
        this.filteredCityAlertLiveIncidents.forEach((_event) => {
          const commonEvent = CityAlertLiveService.toCommonEvent(_event);
          if (this.isWithinTime(commonEvent.time, this.withinTimeHours)) {
            res.push(commonEvent);
          }
        });
      }
      if (this.displayConfig.widget.seismicPortalEvents.display) {
        this.filteredSeismicPortalEearthquakes.forEach((_event) => {
          const commonEvent = SeismicPortalService.toCommonEvent(_event);
          if (this.isWithinTime(commonEvent.time, this.withinTimeHours)) {
            res.push(commonEvent);
          }
        });
      }
      if (this.displayConfig.widget.apiStatus.display) {
        this.filteredApiStatus.filter((_event) => _event.current_status!=='operational').forEach((_event) => {
          const commonEvent = ApiStatusService.toCommonEvent(_event);
          if (this.isWithinTime(commonEvent.time, this.withinTimeHours)) {
            res.push(commonEvent);
          }
        });
      }
      if (this.displayConfig.widget.footballDataLive.display) {
        this.filteredFootballDataLive.forEach((_event) => {
          const minuteEventDetail = (_event.competitions[0].details && _event.competitions[0].details.length>0) ? Number(_event.competitions[0].details[_event.competitions[0].details.length-1].clock.displayValue.replace('\'', '')) : undefined;
          const minuteEvent = _event.competitions[0].status.displayClock ? Number(_event.competitions[0].status.displayClock.replace('\'', '')) : undefined;
          const withinMins = this.withinTimeHours * 60;
          if ((minuteEventDetail!=undefined && minuteEvent!==undefined && (minuteEvent-minuteEventDetail<=withinMins) && _event.status.type.state==='in') || (_event.status.type.state!=='in' && this.isWithinTime(_event.competitions[0].date, this.withinTimeHours))) {
            const commonEvent = FootballDataService.toCompetitionCommonEvent(_event);
            res.push(commonEvent);
          }
        });
      }
      if (this.displayConfig.widget.footballDataNews.display) {
        this.filteredFootballNews.forEach((_event) => {
          if(_event.lastModified && this.isWithinTime(new Date(_event.lastModified))) {
            const commonEvent = FootballDataService.toNewsCommonEvent(_event);
            res.push(commonEvent);
          }
        });
      }
    }
    return res.sort((a,b) => {
      let append = 1;
      if (sortConfig.field==='time') {
        const aTime = a.time ? new Date(a.time) : 0;
        const bTime = b.time ? new Date(b.time) : 0;
        if (sortConfig.dir==='DESC') {
          append = aTime > bTime ? -1 : 1;
        } else {
          append = aTime > bTime ? 1 : -1;
        }
      }
      if (sortConfig.field==='type') {
        if (sortConfig.dir==='DESC') {
          append = a.type > b.type ? -1 : 1;
        } else {
          append = a.type > b.type ? 1 : -1;
        }
      }
      if (sortConfig.field==='category') {
        if (sortConfig.dir==='DESC') {
          append = (a.category || '') > (b.category || '') ? -1 : 1;
        } else {
          append = (a.category || '') > (b.category || '') ? 1 : -1;
        }
      }
      if (sortConfig.field==='origin') {
        if (sortConfig.dir==='DESC') {
          append = a.origin > b.origin ? -1 : 1;
        } else {
          append = a.origin > b.origin ? 1 : -1;
        }
      }
      if (sortConfig.field==='title') {
        if (sortConfig.dir==='DESC') {
          append = a.title > b.title ? -1 : 1;
        } else {
          append = a.title > b.title ? 1 : -1;
        }
      }
      if (sortConfig.field==='description') {
        if (sortConfig.dir==='DESC') {
          append = a.description > b.description ? -1 : 1;
        } else {
          append = a.description > b.description ? 1 : -1;
        }
      }
      if (sortConfig.field==='dist') {
        const aDist = this.getDistanceKm(a.lat, a.lon);
        const bDist = this.getDistanceKm(b.lat, b.lon);
        if (sortConfig.dir==='DESC') {
          append = aDist > bDist ? -1 : 1;
        } else {
          append = aDist > bDist ? 1 : -1;
        }
      }
      return append;
    });
  }

  get filteredEarthquakes(): EarthquakeFeatureUsgsInterface[] {
    const sortConfig = this.earthQuakesSortConfig;
    this.earthQuakes.sort((a,b) => {
      let append = 1;
      if (sortConfig.field==='time') {
        const aTime = a.properties.time ? new Date(a.properties.time).getTime() : 0;
        const bTime = b.properties.time ? new Date(b.properties.time).getTime() : 0;
        if (sortConfig.dir==='DESC') {
          append = aTime > bTime ? -1 : 1;
        } else {
          append = aTime > bTime ? 1 : -1;
        }
      }
      if (sortConfig.field==='depth') {
        if (sortConfig.dir==='DESC') {
          append = a.geometry.coordinates[2] > b.geometry.coordinates[2] ? -1 : 1;
        } else {
          append = a.geometry.coordinates[2] > b.geometry.coordinates[2] ? 1 : -1;
        }
      }
      if (sortConfig.field==='dist') {
        const aDist = this.getDistanceKm(a.geometry.coordinates[1], a.geometry.coordinates[0]);
        const bDist = this.getDistanceKm(b.geometry.coordinates[1], b.geometry.coordinates[0]);
        if (sortConfig.dir==='DESC') {
          append = aDist > bDist ? -1 : 1;
        } else {
          append = aDist > bDist ? 1 : -1;
        }
      }
      if (sortConfig.field==='mag') {
        if (sortConfig.dir==='DESC') {
          append = a.properties.mag > b.properties.mag ? -1 : 1;
        } else {
          append = a.properties.mag > b.properties.mag ? 1 : -1;
        }
      }
      if (sortConfig.field==='perception') {
        if (sortConfig.dir==='DESC') {
          append = (a.properties.perception?.level || '') > (b.properties.perception?.level || '') ? -1 : 1;
        } else {
          append = (a.properties.perception?.level || '') > (b.properties.perception?.level || '') ? 1 : -1;
        }
      }
      return append;
    });
    return this.earthQuakes;
  }

  get filteredNatureEvents(): NasaNatureEventInterface[] {
    const sortConfig = this.natureEventsSortConfig;
    return this.natureEvents.filter((_natureEvent) => {
      const eventDate = new Date(_natureEvent.date);
      return eventDate.getTime()>=this.dateFrom.getTime() && eventDate.getTime()<=this.dateTo.getTime();
    }).sort((a,b) => {
      let append = 1;
      if (sortConfig.field==='time') {
        const aDate = new Date(a.date);
        const bDate = new Date(b.date)
        if (aDate && bDate) {
          if (sortConfig.dir==='DESC') {
            append = aDate?.getTime() > bDate?.getTime() ? -1 : 1;
          } else {
            append = aDate?.getTime() > bDate?.getTime() ? 1 : -1;
          }
        }
      }
      if (sortConfig.field==='dist') {
        const aDist = this.getDistanceKm(a.coordinates[1], a.coordinates[0]);
        const bDist = this.getDistanceKm(b.coordinates[1], b.coordinates[0]);
        if (sortConfig.dir==='DESC') {
          append = aDist > bDist ? -1 : 1;
        } else {
          append = aDist > bDist ? 1 : -1;
        }
      }
      if (sortConfig.field==='type') {
        if (sortConfig.dir==='DESC') {
          append = a.type > b.type ? -1 : 1;
        } else {
          append = a.type > b.type ? 1 : -1;
        }
      }
      if (sortConfig.field==='title') {
        if (sortConfig.dir==='DESC') {
          append = a.title > b.title ? -1 : 1;
        } else {
          append = a.title > b.title ? 1 : -1;
        }
      }
      return append;
    });
  }

  get filteredAlertsLiveEvents(): AlertsLiveEventInterface[] {
    const sortConfig = this.alertsLiveSortConfig;
    let res : AlertsLiveEventInterface[] = this.alertsLiveEvents;
    if (this.displayConfig.widget.alertsLiveType!=='all') {
      res = this.displayConfig.widget.alertsLiveType
        ? this.alertsLiveEvents.filter(i => i.type === this.displayConfig.widget.alertsLiveType)
        : this.alertsLiveEvents;
    }
    return res.sort((a,b) => {
      let append = 1;
      if (sortConfig.field==='time') {
        const aTime = a.first_seen ? new Date(a.first_seen).getTime() : 0;
        const bTime = b.first_seen ? new Date(b.first_seen).getTime() : 0;
        if (sortConfig.dir==='DESC') {
          append = aTime > bTime ? -1 : 1;
        } else {
          append = aTime > bTime ? 1 : -1;
        }
      }
      if (sortConfig.field==='dist') {
        const aDist = this.getDistanceKm(a.lat, a.lon);
        const bDist = this.getDistanceKm(b.lat, b.lon);
        if (sortConfig.dir==='DESC') {
          append = aDist > bDist ? -1 : 1;
        } else {
          append = aDist > bDist ? 1 : -1;
        }
      }
      if (sortConfig.field==='type') {
        if (sortConfig.dir==='DESC') {
          append = a.type > b.type ? -1 : 1;
        } else {
          append = a.type > b.type ? 1 : -1;
        }
      }
      if (sortConfig.field==='title') {
        if (sortConfig.dir==='DESC') {
          append = a.title > b.title ? -1 : 1;
        } else {
          append = a.title > b.title ? 1 : -1;
        }
      }
      return append;
    });
  }

  get filteredVolcanoes(): VolcanoActivityReportInterface[] {
    const sortConfig = this.volcanoesSortConfig;
    return this.volcanoesReports.filter((_volcanoReport) => {
      return true;
    }).sort((a,b) => {
      let append = 1;
      if (sortConfig.field==='time') {
        const aDate = new Date(a.date);
        const bDate = new Date(b.date);
        if (sortConfig.dir==='DESC') {
          append = aDate.getTime() > bDate.getTime() ? -1 : 1;
        } else {
          append = aDate.getTime() > bDate.getTime() ? 1 : -1;
        }
      }
      if (sortConfig.field==='title') {
        if (sortConfig.dir==='DESC') {
          append = a.title > b.title ? -1 : 1;
        } else {
          append = a.title > b.title ? 1 : -1;
        }
      }
      if (sortConfig.field==='description') {
        if (sortConfig.dir==='DESC') {
          append = a.kind > b.kind ? -1 : 1;
        } else {
          append = a.kind > b.kind ? 1 : -1;
        }
      }
      if (sortConfig.field==='dist') {
        const aDist = this.getDistanceKm(a.lat, a.lon);
        const bDist = this.getDistanceKm(b.lat, b.lon);
        if (sortConfig.dir==='DESC') {
          append = aDist > bDist ? -1 : 1;
        } else {
          append = aDist > bDist ? 1 : -1;
        }
      }
      if (sortConfig.field==='reported_by') {
        if (sortConfig.dir==='DESC') {
          append = a.reported_by > b.reported_by ? -1 : 1;
        } else {
          append = a.reported_by > b.reported_by ? 1 : -1;
        }
      }
      if (sortConfig.field==='source') {
        if (sortConfig.dir==='DESC') {
          append = a.source > b.source ? -1 : 1;
        } else {
          append = a.source > b.source ? 1 : -1;
        }
      }
      return append;
    });
  }

  get filteredCityAlertLiveIncidents(): CityAlertIncidentInterface[] {
    const sortConfig = this.cityAlertSortConfig;
    let res : CityAlertIncidentInterface[] = this.cityAlertLiveIncidents;
    if (this.displayConfig.widget.cityAlertLiveCategory!=='all') {
      res = this.displayConfig.widget.cityAlertLiveCategory
        ? this.cityAlertLiveIncidents.filter(i => i.category === this.displayConfig.widget.cityAlertLiveCategory)
        : this.cityAlertLiveIncidents;
    }
    return res.sort((a,b) => {
      let append = 1;
      if (sortConfig.field==='time') {
        const aTime = a.time ? new Date(a.time).getTime() : 0;
        const bTime = b.time ? new Date(b.time).getTime() : 0;
        if (sortConfig.dir==='DESC') {
          append = aTime > bTime ? -1 : 1;
        } else {
          append = aTime > bTime ? 1 : -1;
        }
      }
      if (sortConfig.field==='dist') {
        if (sortConfig.dir==='DESC') {
          append = this.getDistanceKm(a.lat, a.lon) > this.getDistanceKm(b.lat, b.lon) ? -1 : 1;
        } else {
          append = this.getDistanceKm(a.lat, a.lon) > this.getDistanceKm(b.lat, b.lon) ? 1 : -1;
        }
      }
      if (sortConfig.field==='category') {
        if (sortConfig.dir==='DESC') {
          append = a.category > b.category ? -1 : 1;
        } else {
          append = a.category > b.category ? 1 : -1;
        }
      }
      if (sortConfig.field==='type') {
        if (sortConfig.dir==='DESC') {
          append = a.type > b.type ? -1 : 1;
        } else {
          append = a.type > b.type ? 1 : -1;
        }
      }
      if (sortConfig.field==='title') {
        if (sortConfig.dir==='DESC') {
          append = a.title > b.title ? -1 : 1;
        } else {
          append = a.title > b.title ? 1 : -1;
        }
      }
      return append;
    });
  }

  get filteredApiStatus(): ApiStatusInterface[] {
    const sortConfig = this.apiStatusSortConfig;
    return this.apiStatus.filter((_apiStatus) => {
      return (this.apiStatusNotOperationalOnly && _apiStatus.current_status!=='operational') || 
        !this.apiStatusNotOperationalOnly;

    }).sort((a,b) => {
      let append = 1;
      if (sortConfig.field==='name') {
        if (sortConfig.dir==='DESC') {
          append = a.name > b.name ? -1 : 1;
        } else {
          append = a.name > b.name ? 1 : -1;
        }
      }
      if (sortConfig.field==='slug') {
        if (sortConfig.dir==='DESC') {
          append = a.slug > b.slug ? -1 : 1;
        } else {
          append = a.slug > b.slug ? 1 : -1;
        }
      }
      if (sortConfig.field==='category') {
        if (sortConfig.dir==='DESC') {
          append = a.category > b.category ? -1 : 1;
        } else {
          append = a.category > b.category ? 1 : -1;
        }
      }
      if (sortConfig.field==='current_status') {
        if (sortConfig.dir==='DESC') {
          append = a.current_status > b.current_status ? -1 : 1;
        } else {
          append = a.current_status > b.current_status ? 1 : -1;
        }
      }
      return append;
    });
  }

  get filteredWhoDiseaseNews(): WhoDiseaseNewsInterface[] {
    const sortConfig = this.whoDiseaseNewsSortConfig;
    let res : WhoDiseaseNewsInterface[] = this.whoDiseaseNews;
    return res.filter((_newsItem) => {
      return _newsItem.LastModified.getTime()>=this.dateFrom.getTime() && _newsItem.LastModified.getTime() <= this.dateTo.getTime();
    }).sort((a,b) => {
      let append = 1;
      if (sortConfig.field==='time') {
        if (sortConfig.dir==='DESC') {
          append = a.LastModified.getTime() > b.LastModified.getTime() ? -1 : 1;
        } else {
          append = a.LastModified.getTime() > b.LastModified.getTime() ? 1 : -1;
        }
      }
      return append;
    });
  }

  get filteredSeismicPortalEearthquakes(): SeismicPortalEvent[] {
    const sortConfig = this.seismicPortalEearthquakesSortConfig;
    let res = this.seismicPortalEearthquakes.map((_seismEvent) => {
      if (typeof _seismEvent.data.properties.receptionDate === 'string') {
        _seismEvent.data.properties.receptionDate = new Date(_seismEvent.data.properties.lastupdate);
      }
      return _seismEvent;
    });
    return res.filter((_event) => {
      return _event.data.properties.receptionDate.getTime()>=this.dateFrom.getTime() && _event.data.properties.receptionDate.getTime() <= this.dateTo.getTime();
    }).sort((a,b) => {
      let append = 1;
      if (sortConfig.field==='time') {
        if (sortConfig.dir==='DESC') {
          append = a.data.properties.receptionDate.getTime() > b.data.properties.receptionDate.getTime() ? -1 : 1;
        } else {
          append = a.data.properties.receptionDate.getTime() > b.data.properties.receptionDate.getTime() ? 1 : -1;
        }
      }
      if (sortConfig.field==='dist') {
        if (sortConfig.dir==='DESC') {
          append = this.getDistanceKm(a.data.properties.lat, a.data.properties.lon) > this.getDistanceKm(b.data.properties.lat, b.data.properties.lon) ? -1 : 1;
        } else {
          append = this.getDistanceKm(a.data.properties.lat, a.data.properties.lon) > this.getDistanceKm(b.data.properties.lat, b.data.properties.lon) ? 1 : -1;
        }
      }
      if (sortConfig.field==='place') {
        if (sortConfig.dir==='DESC') {
          append = a.data.properties.flynn_region > b.data.properties.flynn_region ? -1 : 1;
        } else {
          append = a.data.properties.flynn_region > b.data.properties.flynn_region ? 1 : -1;
        }
      }
      if (sortConfig.field==='depth') {
        if (sortConfig.dir==='DESC') {
          append = a.data.properties.depth > b.data.properties.depth ? -1 : 1;
        } else {
          append = a.data.properties.depth > b.data.properties.depth ? 1 : -1;
        }
      }
      if (sortConfig.field==='mag') {
        if (sortConfig.dir==='DESC') {
          append = a.data.properties.mag > b.data.properties.mag ? -1 : 1;
        } else {
          append = a.data.properties.mag > b.data.properties.mag ? 1 : -1;
        }
      }
      if (sortConfig.field==='perception') {
        if (sortConfig.dir==='DESC') {
          append = (a.data.properties.perception?.level || '') > (b.data.properties.perception?.level || '') ? -1 : 1;
        } else {
          append = (a.data.properties.perception?.level || '') > (b.data.properties.perception?.level || '') ? 1 : -1;
        }
      }
      return append;
    });
  }

  get seismicPortalEarthquakesMagMax(): number {
    return this.filteredSeismicPortalEearthquakes.reduce(
      (maxMag, earthquake) => {
        const magnitude = earthquake.data.properties.mag;
        return magnitude != null ? Math.max(maxMag, magnitude) : maxMag;
      },
      0
    );
  }

  get seismicPortalEarthquakesMagAvg(): number {
    const earthquakes = this.filteredSeismicPortalEearthquakes;
    const { total, count } = earthquakes.reduce(
      (acc, earthquake) => {
        const magnitude = earthquake.data.properties.mag;

        if (magnitude != null) {
          acc.total += Math.abs(magnitude);
          acc.count++;
        }

        return acc;
      },
      { total: 0, count: 0 }
    );

    return count > 0 ? total / count : 0;
  }

  get filteredGNews(): GNewsArticle[] {
    const sortConfig = this.gNewsSortConfig;
    return this.gNews.filter((_newsItem) => {
      _newsItem.published = new Date(_newsItem.publishedAt);
      return _newsItem.published.getTime()>=this.dateFrom.getTime() && _newsItem.published.getTime() <= this.dateTo.getTime();
    }).sort((a,b) => {
      let append = 1;
      if (sortConfig.field==='time') {
        if (sortConfig.dir==='DESC') {
          append = new Date(a.publishedAt).getTime() > new Date(b.publishedAt).getTime() ? -1 : 1;
        } else {
          append = new Date(a.publishedAt).getTime() > new Date(b.publishedAt).getTime() ? 1 : -1;
        }
      }
      if (sortConfig.field==='title') {
        if (sortConfig.dir==='DESC') {
          append = a.title > b.title ? -1 : 1;
        } else {
          append = a.title > b.title ? 1 : -1;
        }
      }
      if (sortConfig.field==='description') {
        if (sortConfig.dir==='DESC') {
          append = a.description > b.description ? -1 : 1;
        } else {
          append = a.description > b.description ? 1 : -1;
        }
      }
      if (sortConfig.field==='source') {
        if (sortConfig.dir==='DESC') {
          append = a.source.name > b.source.name ? -1 : 1;
        } else {
          append = a.source.name > b.source.name ? 1 : -1;
        }
      }
      return append;
    });
  }

  get filteredOpenMeteoLocations(): {location: OpenMeteoLocation, forecast: WeatherResponse}[] {
    const sortConfig = this.openMeteoSortConfig;
    return this.openMeteoLocations.sort((a, b) => {
      let append = 1;
      if (sortConfig.field==='time') {
        const aTime = new Date(a.forecast.current.time);
        const bTime = new Date(b.forecast.current.time);
        if (sortConfig.dir==='DESC') {
          append = aTime.getTime() > bTime.getTime() ? -1 : 1;
        } else {
          append = aTime.getTime() > bTime.getTime() ? 1 : -1;
        }
      }
      if (sortConfig.field==='location') {
        const aValue = a.location.name;
        const bValue = b.location.name;
        if (sortConfig.dir==='DESC') {
          append = aValue > bValue ? -1 : 1;
        } else {
          append = aValue > bValue ? 1 : -1;
        }
      }
      if (sortConfig.field==='dist') {
        if (sortConfig.dir==='DESC') {
          append = this.getDistanceKm(a.location.lat, a.location.lon) > this.getDistanceKm(b.location.lat, b.location.lon) ? -1 : 1;
        } else {
          append = this.getDistanceKm(a.location.lat, a.location.lon) > this.getDistanceKm(b.location.lat, b.location.lon) ? 1 : -1;
        }
      }
      if (sortConfig.field==='temperature') {
        const aValue = a.forecast.current.temperature_2m;
        const bValue = b.forecast.current.temperature_2m;
        if (sortConfig.dir==='DESC') {
          append = aValue > bValue ? -1 : 1;
        } else {
          append = aValue > bValue ? 1 : -1;
        }
      }
      if (sortConfig.field==='apparent_temperature') {
        const aValue = a.forecast.current.apparent_temperature;
        const bValue = b.forecast.current.apparent_temperature;
        if (sortConfig.dir==='DESC') {
          append = aValue > bValue ? -1 : 1;
        } else {
          append = aValue > bValue ? 1 : -1;
        }
      }
      if (sortConfig.field==='relative_humidity') {
        const aValue = a.forecast.current.relative_humidity_2m;
        const bValue = b.forecast.current.relative_humidity_2m;
        if (sortConfig.dir==='DESC') {
          append = aValue > bValue ? -1 : 1;
        } else {
          append = aValue > bValue ? 1 : -1;
        }
      }
      if (sortConfig.field==='wind-speed') {
        const aValue = a.forecast.current.wind_speed_10m;
        const bValue = b.forecast.current.wind_speed_10m;
        if (sortConfig.dir==='DESC') {
          append = aValue > bValue ? -1 : 1;
        } else {
          append = aValue > bValue ? 1 : -1;
        }
      }
      if (sortConfig.field==='precipitation') {
        const aValue = a.forecast.current.precipitation;
        const bValue = b.forecast.current.precipitation;
        if (sortConfig.dir==='DESC') {
          append = aValue > bValue ? -1 : 1;
        } else {
          append = aValue > bValue ? 1 : -1;
        }
      }
      return append;
    });
  }

  get filteredFootballDataLive(): MatchEventWithCompetition[] {
    const sortConfig = this.footballDataLiveSortConfig;
    return this.footballDataLiveCompetitions.filter((_match) => {
      const matchDate = new Date(_match.date);
      if (!this.realTimeMode()) {
        
        return matchDate.getTime()>=this.dateFrom.getTime() && matchDate.getTime()<=this.dateTo.getTime();
      }
      return _match.status.type.state==='in';
    }).sort((a,b) => {
      let sortRes = 1;
      switch(sortConfig.field) {
        case 'startDate':
          if (a.competitions[0].date && b.competitions[0].date) {
            const aTime = new Date(a.competitions[0].startDate).getTime();
            const bTime = new Date(b.competitions[0].startDate).getTime();
            if (sortConfig.dir==='ASC') {
              sortRes = aTime>bTime ? 1 : -1;
            } else {
              sortRes = aTime>bTime ? -1 : 1;
            }
          }
          break;
        case 'minute':
          if (a.competitions[0].status.displayClock && b.competitions[0].status.displayClock) {
            const aValue = a.competitions[0].status.displayClock;
            const bValue = b.competitions[0].status.displayClock;
            if (sortConfig.dir==='ASC') {
              sortRes = aValue>bValue ? 1 : -1;
            } else {
              sortRes = aValue>bValue ? -1 : 1;
            }
          }
          break;
        case 'competition':
          if (a.competition && b.competition) {
            const aValue = a.competition;
            const bValue = b.competition;
            if (sortConfig.dir==='ASC') {
              sortRes = aValue>bValue ? 1 : -1;
            } else {
              sortRes = aValue>bValue ? -1 : 1;
            }
          }
          break;
        case 'home':
          if (a.competitions && b.competitions) {
            const aValue = a.competitions[0].competitors[0].team.displayName;
            const bValue = b.competitions[0].competitors[0].team.displayName;
            if (sortConfig.dir==='ASC') {
              sortRes = aValue>bValue ? 1 : -1;
            } else {
              sortRes = aValue>bValue ? -1 : 1;
            }
          }
          break;
        case 'away':
          if (a.competitions && b.competitions) {
            const aValue = a.competitions[0].competitors[1].team.displayName;
            const bValue = b.competitions[0].competitors[1].team.displayName;
            if (sortConfig.dir==='ASC') {
              sortRes = aValue>bValue ? 1 : -1;
            } else {
              sortRes = aValue>bValue ? -1 : 1;
            }
          }
          break;
      }
      return sortRes;
    });;
  }

  get liveFootballMatches(): boolean {
    return this.filteredFootballDataLive.some((_liveMatch) => {
      return _liveMatch.status.type.state==='in';
    });
  }

  get filteredFootballNews(): EspnArticle[] {
    let results: EspnArticle[] = [];
    this.footballDataNews.forEach((_footballNews) => {
      results = results.concat(_footballNews.articles);
    });
    const sortConfig = this.footballDataNewsSortConfig;
    return results.filter((_footallArticle) => {
      if (!_footallArticle.lastModified) {
        return false;
      }
      const dateModified = new Date(_footallArticle.lastModified);
      if (this.realTimeMode()) {
        return this.isWithinTime(dateModified, this.withinTimeHours);
      }
      return dateModified.getTime()>=this.dateFrom.getTime() && dateModified.getTime()<=this.dateTo.getTime();
    }).sort((a,b) => {
      let sortRes = 1;
      switch(sortConfig.field) {
        case 'lastModified':
          if (a.lastModified && b.lastModified) {
            const aTime = new Date(a.lastModified).getTime();
            const bTime = new Date(b.lastModified).getTime();
            if (sortConfig.dir==='ASC') {
              sortRes = aTime>bTime ? 1 : -1;
            } else {
              sortRes = aTime>bTime ? -1 : 1;
            }
          }
          break;
        case 'competition':
          if (a.competition && b.competition) {
            const aValue = a.competition;
            const bValue = b.competition;
            if (sortConfig.dir==='ASC') {
              sortRes = aValue>bValue ? 1 : -1;
            } else {
              sortRes = aValue>bValue ? -1 : 1;
            }
          }
          break;
        case 'headline':
          if (a.headline && b.headline) {
            const aValue = a.headline;
            const bValue = b.headline;
            if (sortConfig.dir==='ASC') {
              sortRes = aValue>bValue ? 1 : -1;
            } else {
              sortRes = aValue>bValue ? -1 : 1;
            }
          }
          break;
        case 'description':
          if (a.description && b.description) {
            const aValue = a.description;
            const bValue = b.description;
            if (sortConfig.dir==='ASC') {
              sortRes = aValue>bValue ? 1 : -1;
            } else {
              sortRes = aValue>bValue ? -1 : 1;
            }
          }
          break;
        case 'byline':
          if (a.byline && b.byline) {
            const aValue = a.byline;
            const bValue = b.byline;
            if (sortConfig.dir==='ASC') {
              sortRes = aValue>bValue ? 1 : -1;
            } else {
              sortRes = aValue>bValue ? -1 : 1;
            }
          }
          break;
      }
      return sortRes;
    });
  }

  get filteredMapItems(): MapLocation[] {
    this.locations = [];
    if (this.displayConfig.map.earhQuakes) {
      this.earthQuakes.forEach((_earthQuake, idx) => {
        const desc = `Magnitude: ${_earthQuake.properties.mag}<br />Depth: ${_earthQuake.geometry.coordinates[2]} Km<br />Perception: ${_earthQuake.properties.perception?.level}<br /><br /><a href="${_earthQuake.properties.url}" target="_blank">+ info</a><br /><br />Source: <a href="https://earthquake.usgs.gov/" target="_blank">Eathquake USGS</a>`;
        const color = this.getSeismicPortalEventIconColor(_earthQuake.properties.perception);
        const itemDisplayConfig = this.getItemDisplayConfig('earthQuakes', _earthQuake.properties.type, undefined, color);
        const iconTag = `${itemDisplayConfig.iconTag}<br /><br />`;
        const icon = `${itemDisplayConfig.icon} ${(this.isWithinTime(_earthQuake.properties.time, this.withinTimeHours))?'blink-smooth':''}`;
        this.locations.push({
          id: crypto.getRandomValues(
            new Uint32Array(1)
          )[0],
          name: `${iconTag}${this.datePipe.transform(_earthQuake.properties.time, 'DD/MM/yyyy - HH:mm')}<br />${_earthQuake.properties.place}`,
          latitude: _earthQuake.geometry.coordinates[1],
          longitude: _earthQuake.geometry.coordinates[0],
          description: desc || undefined,
          icon,
          color
        });
      });
    }
    if (this.displayConfig.map.seismicPortalEvents) {
      this.filteredSeismicPortalEearthquakes.forEach((_seismPortalEvent, idx) => {
        const color = this.getSeismicPortalEventIconColor(_seismPortalEvent.data.properties.perception);
        const itemDisplayConfig = this.getItemDisplayConfig('seismPortal', _seismPortalEvent.data.type, undefined, color);
        const iconTag = `${itemDisplayConfig.iconTag}<br /><br />`;
        const icon = `${itemDisplayConfig.icon} ${(this.isWithinTime(_seismPortalEvent.data.properties.lastupdate, this.withinTimeHours))?'blink-smooth':''}`;
        this.locations.push({
          id: crypto.getRandomValues(
            new Uint32Array(1)
          )[0],
          name: `${iconTag}${this.getFormattedDate(_seismPortalEvent.data.properties.lastupdate, 'DD/MM/yyyy HH:mm')}<br />${_seismPortalEvent.data.properties.flynn_region}`,
          latitude: _seismPortalEvent.data.properties.lat,
          longitude: _seismPortalEvent.data.properties.lon,
          description: `Magnitude: ${_seismPortalEvent.data.properties.mag}<br />Depth: ${_seismPortalEvent.data.properties.depth} Km<br />Perception: ${_seismPortalEvent.data.properties.perception?.level}<br /><br />Source: <a href="https://www.seismicportal.eu" target="_blank">Seismic Portal</a>`,
          icon,
          color
        });
      });
    }
    if (this.displayConfig.map.natureEvents) {
      this.natureEvents.forEach((_natureEvent, idx) => {
        const highestDate = _natureEvent.date;
        const itemDisplayConfig = this.getItemDisplayConfig('natureEvents', _natureEvent.description, _natureEvent.type);
        const color = itemDisplayConfig.color;
        const iconTag = `${itemDisplayConfig.iconTag}<br /><br />`;
        const icon = `${itemDisplayConfig.icon} ${(highestDate && this.isWithinTime(highestDate, this.withinTimeHours))?'blink-smooth':''}`;
        this.locations.push({
          id: crypto.getRandomValues(
            new Uint32Array(1)
          )[0],
          name: `${iconTag}${(highestDate)?this.getFormattedDate(highestDate, 'DD/MM/yyyy - HH:mm'):''}<br />${_natureEvent.title}`,
          latitude: _natureEvent.coordinates[1],
          longitude: _natureEvent.coordinates[0],
          description: `${_natureEvent.type || '-'}<br />${_natureEvent.description || '-'}<br /><br /><a href="${_natureEvent.url}" target="_blank">+ info</a><br /><br />Source: <a href="https://eonet.gsfc.nasa.gov/" target="_blank">NASA EONET</a>`,
          icon,
          color
        });
      });
    }
    if (this.displayConfig.map.alertsLive) {
      this.filteredAlertsLiveEvents.forEach((_alertsLiveEvent, idx) => {
        const highestDate = _alertsLiveEvent.last_seen;
        const itemDisplayConfig = this.getItemDisplayConfig('alertsLive', _alertsLiveEvent.type);
        const color = itemDisplayConfig.color;
        const iconTag = `${itemDisplayConfig.iconTag}<br /><br />`;
        const icon = `${itemDisplayConfig.icon} ${(this.isWithinTime(highestDate, this.withinTimeHours))?'blink-smooth':''}`;
        this.locations.push({
          id: crypto.getRandomValues(
            new Uint32Array(1)
          )[0],
          name: `${iconTag}${(highestDate!=null) ? this.getFormattedDate(highestDate, 'DD/MM/yyyy HH:mm') : ''}<br />${_alertsLiveEvent.title}`,
          latitude: _alertsLiveEvent.lat,
          longitude: _alertsLiveEvent.lon,
          description: `${_alertsLiveEvent.type}<br /><br /><a href="${_alertsLiveEvent.url}" target="_blank">+ info</a><br /><br />Source: <a href="https://alerts.live/" target="_blank">Alerts Live</a>`,
          icon,
          color
        });
      });
    }
    if (this.displayConfig.map.cityAlertLiveIncidents) {
      this.filteredCityAlertLiveIncidents.forEach((_cityAlertLiveIncident, idx) => {
        const highestDate = _cityAlertLiveIncident.time;
        const itemDisplayConfig = this.getItemDisplayConfig('cityAlert', _cityAlertLiveIncident.type, _cityAlertLiveIncident.category);
        const color = itemDisplayConfig.color;
        const iconTag = `${itemDisplayConfig.iconTag}<br /><br />`;
        const icon = `${itemDisplayConfig.icon} ${(this.isWithinTime( _cityAlertLiveIncident.time, this.withinTimeHours))?'blink-smooth':''}`;
        this.locations.push({
          id: crypto.getRandomValues(
            new Uint32Array(1)
          )[0],
          name: `${iconTag}${(highestDate!=null) ? this.getFormattedDate(highestDate, 'DD/MM/yyyy HH:mm') : ''}<br />${_cityAlertLiveIncident.title}`,
          latitude: _cityAlertLiveIncident.lat,
          longitude: _cityAlertLiveIncident.lon,
          description: `${_cityAlertLiveIncident.type}<br /><br /><a href="${_cityAlertLiveIncident.url}" target="_blank">+ info</a><br /><br />Source: <a href="https://cityalert.live/" target="_blank">City Alert Live</a>`,
          icon,
          color
        });
      });
    }
    if (this.displayConfig.map.volcanoes) {
      this.filteredVolcanoes.forEach((_volcanoReport) => {
        const date = _volcanoReport.date;
        const itemDisplayConfig = this.getItemDisplayConfig('volcanoes', 'volcano');
        const color = itemDisplayConfig.color;
        const iconTag = `${itemDisplayConfig.iconTag}<br /><br />`;
        const icon = `${itemDisplayConfig.icon} ${(this.isWithinTime( _volcanoReport.date, this.withinTimeHours))?'blink-smooth':'blink-slower'}`;
        this.locations.push({
          id: crypto.getRandomValues(
            new Uint32Array(1)
          )[0],
          name: `${iconTag}${(date!=null) ? this.getFormattedDate(date, 'DD/MM/yyyy HH:mm') : ''}<br />${_volcanoReport.title}`,
          latitude: _volcanoReport.lat,
          longitude: _volcanoReport.lon,
          description: `${_volcanoReport.kind}<br /><br /><a href="${_volcanoReport.link}" target="_blank">+ info</a><br /><br />Source: ${_volcanoReport.source}`,
          icon,
          color
        });
      });
    }
    if (this.displayConfig.map.openMeteoLocations) {
      this.openMeteoLocations.forEach((_openMeteoLocation, idx) => {
        const description = `<div class="p-1 mt-2">${OpenMeteoService.getHtmlTooltipDescription(_openMeteoLocation)}</div>`;
        const color = 'transparent';
        const mapLocation: MapLocation = {
          id: crypto.getRandomValues(
            new Uint32Array(1)
          )[0],
          name: `${OpenMeteoService.getWeatherIcon(_openMeteoLocation.forecast.current.weather_code, _openMeteoLocation.forecast.current.is_day)} ${_openMeteoLocation.location.name}`,
          latitude: _openMeteoLocation.location.lat,
          longitude: _openMeteoLocation.location.lon,
          description,
          icon: OpenMeteoService.getWeatherIcon(_openMeteoLocation.forecast.current.weather_code, _openMeteoLocation.forecast.current.is_day),
          color
        }
        this.locations.push(mapLocation);
      });
    }
    return this.locations;
  }

  getUserCoords(): Observable<{latitude: number, longitude: number} | undefined> {
    return new Observable<{latitude: number, longitude: number} | undefined>((observer) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.userCoords.set({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });

          observer.next({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
          observer.complete();
        },
        (error) => {
          console.error(error.message);

          observer.next(undefined);
          observer.complete();
        }
      );
    });
  }

  getDistanceKm(latitude: number,
    longitude: number): number {
      const userCoords = this.userCoords();

      if (!userCoords) {
        return -1;
      }

      const toRadians = (degrees: number) => degrees * Math.PI / 180;

      const earthRadiusKm = 6371;

      const lat1 = toRadians(userCoords.latitude);
      const lat2 = toRadians(latitude);

      const deltaLat = toRadians(latitude - userCoords.latitude);
      const deltaLon = toRadians(longitude - userCoords.longitude);

      const a =
        Math.sin(deltaLat / 2) ** 2 +
        Math.cos(lat1) * Math.cos(lat2) *
        Math.sin(deltaLon / 2) ** 2;

      return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  isWithinRadius(
    latitude: number,
    longitude: number
  ): boolean {
    const userCoords = this.userCoords();
    if (!userCoords) {
      return false;
    }
    const distanceKm = this.getDistanceKm(latitude, longitude);
    return distanceKm <= this.userNearKm;
  }

  showWidgetConfigurationPopupTemplate(templateElement: TemplateRef<unknown>) {
    this.displayConfigEditing = JSON.parse(JSON.stringify(this.displayConfig));
    this.dialogService.open(templateElement, {
      width: '450px'
    });
  }

  isWidgetConfigurationModified(): boolean {
    return isEqual(this.displayConfigEditing, this.displayConfig);
  }

  saveWidgetConfiguration() {
    // Refresh widget if is set to visible
    let widgetsDisplays: {widgetId: string, originalVisibility?: boolean, newVisibility?: boolean}[] = [];
    Object.entries(this.displayConfig.widget).forEach(([key, value]) => {
      if (value.display!==undefined) {
        widgetsDisplays.push({widgetId: key, originalVisibility: value.display});
      }
    });
    Object.entries(this.displayConfigEditing.widget).forEach(([key, value]) => {
      if (value.display!==undefined) {
        const widgetsDisplaysItem = widgetsDisplays.find((_widgetsDisplayItem) => _widgetsDisplayItem.widgetId===key);
        if (widgetsDisplaysItem) {
          widgetsDisplaysItem.newVisibility = value.display;
        }
      }
    });
    widgetsDisplays = widgetsDisplays.filter((a) => {
      return (a.newVisibility!==a.originalVisibility) && a.newVisibility===true;
    });
    
    // Update and store config
    this.appConfigService.storeDisplayConfig(this.displayConfigEditing);
    this.displayConfig = JSON.parse(JSON.stringify(this.displayConfigEditing));

    // Load widget data if is set to visible
    if (widgetsDisplays.length>0) {
      widgetsDisplays.forEach((_widgetDisplay) => {
        switch(_widgetDisplay.widgetId) {
          case 'earthQuakes':
            this.loadEarthquakes();
            break;
          case 'natureEvents':
            this.loadNaturalEvents();
            break;
          case 'alertsLive':
            this.loadAlertsLive();
            break;
          case 'cityAlertLiveIncidents':
            this.loadCityAlertsLive();
            break;
          case 'whoDiseaseNews':
            this.loadWhoDiseaseNews();
            break;
          case 'gNews':
            this.loadGNews();
            break;
          case 'volcanoes':
            this.loadVolcanoes();
            break;
          case 'apiStatus':
            this.loadApiStatus();
            break;
          case 'openMeteoLocations':
            this.loadOpenMeteo();
            break;
          case 'footballDataLive':
            this.loadFootbalDataMatches();
            break;
          case 'footballDataNews':
            this.loadFootballDataNews();
            break;
        }
      })
    }
    this.closeDialogPopup()
  }

  closeDialogPopup() {
    this.dialogService.closeAll();
  }

  toggleMaximizedWidget(widgetId: string) {
    this.maximizedWidgetId = (this.maximizedWidgetId) ? undefined : widgetId;
  }

  goToMapCoords(coords: {lat: number, lng: number}) {
    this.viewType.set('MAP');
    setTimeout(() => {
      this.leafletMapsService.setPosition({lat: coords.lat, lng: coords.lng, zoom: 12});
    }, 200);
  }

    /* Football data */
  openFootballDataTeamRoster(team: Competitor, competitionId: string, templateElement?: TemplateRef<unknown>) {
    this.displayConfig.detail.footballDataTeamRoster = undefined;
    this.footballDataRosterSortConfig.dir = 'ASC';
    this.footballDataRosterSortConfig.field = 'position';
    this.playerStatsId.set('');
    this.playerStatscategoryIndex.set(0);

    this.footballDataTeamRosterSubscription = this.footballDataService.getTeamRoster(team, competitionId).subscribe({
      next: (_teamRoster) => {
        this.displayConfig.detail.footballDataTeamRoster = _teamRoster;
        if (templateElement) {
          this.dialogService.open(templateElement, {
            width: '800px',
            minWidth: '600px',
            maxWidth: '90vw'
          });
        }
      }
    });
  }

  playerStatsId = signal('');
  playerStatscategoryIndex = signal(0);
  loadFootballDataPlayerStats(player: EspnAthlete) {
    if (player.id!==this.playerStatsId()) {
      this.playerStatscategoryIndex.set(0);
      this.playerStatsId.set(player.id);
      this.footballDataStatsPlayer = player;
      console.log(this.footballDataStatsPlayer);
    } else {
      this.playerStatscategoryIndex.set(0);
      this.playerStatsId.set('');
      this.footballDataStatsPlayer= undefined;
    }
  }

  isRecentGoal(footballEvent: MatchEventWithCompetition, competitor: Competitor): boolean {
    if (FootballDataService.isGoal(footballEvent)) {
      const detail: MatchDetail = footballEvent.competitions[0].details.sort((a,b) => Number(a.clock.displayValue.replace('\'', '')) > Number(b.clock.displayValue.replace('\'', '')) ? 1 : -1)[footballEvent.competitions[0].details.length-1];
      const minuteEventDetail = (footballEvent.competitions[0].details && footballEvent.competitions[0].details.length>0) ? Number(footballEvent.competitions[0].details[footballEvent.competitions[0].details.length-1].clock.displayValue.replace('\'', '')) : undefined;
      const minuteEvent = footballEvent.competitions[0].status.displayClock ? Number(footballEvent.competitions[0].status.displayClock.replace('\'', '')) : undefined;
      const withinMins = this.withinTimeHours * 60;
      if ((minuteEventDetail!=undefined && minuteEvent!==undefined && (minuteEvent-minuteEventDetail<=withinMins) && footballEvent.status.type.state==='in') || (footballEvent.status.type.state!=='in' && this.isWithinTime(footballEvent.competitions[0].date, this.withinTimeHours))) {
        return detail.team.id === competitor.team.id;
      }
    }
    return false;
  }
  get filteredRosterPlayers(): EspnAthlete[] {
    const sortConfig = this.footballDataRosterSortConfig;
    const res = this.displayConfig.detail.footballDataTeamRoster?.athletes || [];
    return res.sort((a,b) => {
      let append = 1;
      if (sortConfig.field==='jersey') {
        if (sortConfig.dir==='DESC') {
          append = Number(a.jersey || '0') > Number(b.jersey || '0') ? -1 : 1;
        } else {
          append = Number(a.jersey || '0') > Number(b.jersey || '0') ? 1 : -1;
        }
      }
      if (sortConfig.field==='displayName') {
        if (sortConfig.dir==='DESC') {
          append = a.displayName > b.displayName ? -1 : 1;
        } else {
          append = a.displayName > b.displayName ? 1 : -1;
        }
      }
      if (sortConfig.field==='dateOfBirth') {
        const aValue = a.dateOfBirth ? new Date(a.dateOfBirth).getTime() : 0;
        const bValue = b.dateOfBirth ? new Date(b.dateOfBirth).getTime() : 0;
        if (sortConfig.dir==='DESC') {
          append = aValue > bValue ? -1 : 1;
        } else {
          append = aValue > bValue ? 1 : -1;
        }
      }
      if (sortConfig.field==='age') {
        const aValue = a.age ? a.age : 0;
        const bValue = b.age ? b.age : 0;
        if (sortConfig.dir==='DESC') {
          append = aValue > bValue ? -1 : 1;
        } else {
          append = aValue > bValue ? 1 : -1;
        }
      }
      if (sortConfig.field==='country') {
        const aValue = (a.flag && a.flag.alt) ? a.flag.alt : '';
        const bValue = (b.flag && b.flag.alt) ? b.flag.alt : '';
        if (sortConfig.dir==='DESC') {
          append = aValue > bValue ? -1 : 1;
        } else {
          append = aValue > bValue ? 1 : -1;
        }
      }
      if (sortConfig.field === 'position') {
        const positions = ['Goalkeeper', 'Defender', 'Midfielder', 'Forward'];
        const aValue = positions.indexOf(a.position?.displayName || '');
        const bValue = positions.indexOf(b.position?.displayName || '');
        if (aValue !== bValue) {
          append = sortConfig.dir === 'DESC'
            ? bValue - aValue
            : aValue - bValue;
        } else {
          append = a.displayName.localeCompare(b.displayName);
          if (sortConfig.dir === 'DESC') {
            append *= -1;
          }
        }
      }
      if (sortConfig.field==='height') {
        const aValue = a.height ? a.height : 0;
        const bValue = b.height ? b.height : 0;
        if (sortConfig.dir==='DESC') {
          append = aValue > bValue ? -1 : 1;
        } else {
          append = aValue > bValue ? 1 : -1;
        }
      }
      if (sortConfig.field==='weight') {
        const aValue = a.weight ? a.weight : 0;
        const bValue = b.weight ? b.weight : 0;
        if (sortConfig.dir==='DESC') {
          append = aValue > bValue ? -1 : 1;
        } else {
          append = aValue > bValue ? 1 : -1;
        }
      }
      return append;
    });
  }
  
  loadFootballDataLeagueStandings(leagueName: string, templateElement?: TemplateRef<unknown>) {
    this.footballDataLeagueStandings = undefined;
    this.footballDataLeagueStandingsSortConfig.dir = 'ASC';
    this.footballDataLeagueStandingsSortConfig.field = 'rank';
    const competition = FootballDataService.competitions.find((_competition) => _competition.name===leagueName);
    if (competition) {
      this.footballDataLeagueStandingsSubscription = this.footballDataService.getLeagueStandings(competition.id).subscribe({
        next: (_leagueStandings) => {
          this.footballDataLeagueStandings = _leagueStandings;
          if (templateElement) {
            this.dialogService.open(templateElement, {
              width: '650px',
              minWidth: '650px',
              maxWidth: '90vw'
            });
          }
        }
      });
    }
  }

  get filteredFootballDataLeagueStandings(): EspnStandingsEntry[] {
    if (this.footballDataLeagueStandings && this.footballDataLeagueStandings.children && this.footballDataLeagueStandings.children.length>0 && this.footballDataLeagueStandings.children[0].standings) {
      const sortConfig = this.footballDataLeagueStandingsSortConfig;
      return this.footballDataLeagueStandings.children[0].standings.entries.sort((a,b) => {
        let append = 1;
        if (sortConfig.field==='team') {
          const aValue = a.team.displayName;
          const bValue = b.team.displayName;
          if (sortConfig.dir==='ASC') {
            append = aValue > bValue ? -1 : 1;
          } else {
            append = aValue > bValue ? 1 : -1;
          }
        } else {
          const aValue = this.getLeagueStatsItemByName(sortConfig.field, a.stats)?.value || 0;
          const bValue = this.getLeagueStatsItemByName(sortConfig.field, b.stats)?.value || 0;
          if (sortConfig.dir==='DESC') {
            append = aValue > bValue ? -1 : 1;
          } else {
            append = aValue > bValue ? 1 : -1;
          }
        }
        return append;
      }) || [];
    }
    return this.footballDataLeagueStandings?.entries || [];
  }

  get sortedMatchDetails(): any[] {
    if (this.displayConfig.detail.footballDataLive && this.displayConfig.detail.footballDataLive.competitions && this.displayConfig.detail.footballDataLive.competitions.length>0 && this.displayConfig.detail.footballDataLive.competitions[0].details) {
      return this.displayConfig.detail.footballDataLive.competitions[0].details.sort((a,b) => {
        const aValue = FootballDataService.parseMatchMinute(a.clock.displayValue);
        const bValue = FootballDataService.parseMatchMinute(b.clock.displayValue);
        return aValue > bValue ? 1 : -1;
      });
    }
    return [];
  }

  getLeagueStatsItemByName(statName: string, standingsStat: EspnStandingsStat[]): EspnStandingsStat | undefined {
    return standingsStat.find((_stat) => _stat.name===statName);
  }

  isHomeTeam(teamId: string, matchEvent?: MatchEventWithCompetition): boolean {
    if (!matchEvent) {
      matchEvent = this.displayConfig.detail.footballDataLive;
    }
    return matchEvent ? FootballDataService.isHomeTeam(teamId, matchEvent) : false;
  }
  isAwayTeam(teamId: string, matchEvent?: MatchEventWithCompetition): boolean {
    if (!matchEvent) {
      matchEvent = this.displayConfig.detail.footballDataLive;
    }
    return matchEvent ? FootballDataService.isAwayTeam(teamId, matchEvent) : false;
  }
  /* End Football data */

  speakText(textToSpeak: string, soundConfig?: {enabled: boolean, speaking?: boolean}) {
    //console.log('speakText()', textToSpeak);

    const speech = new SpeechSynthesisUtterance(textToSpeak);
    speech.lang = this.voiceLanguage;
    speech.rate = 0.75;
    speech.pitch = 0.5;

    if (this.currentVoice) {
      speech.voice = this.currentVoice;
    }

    if (soundConfig) {
      soundConfig.speaking = true;
    }
    window.speechSynthesis.speak(speech);

    // Speech has finished
    speech.onend = () => {
      //console.log('Speech finished');
      if (soundConfig) {
        soundConfig.speaking = false;
      }
    };

    // Handle errors
    speech.onerror = (event) => {
      console.error('Speech error:', event.error);
      if (soundConfig) {
        soundConfig.speaking = false;
      }
      window.speechSynthesis.resume();
    };
  }

  handleVoicesChanged() {
    this.voices = window.speechSynthesis.getVoices();
    this.voicesAvailable = this.voices.filter((_voice) => _voice.lang===this.voiceLanguage);
    this.currentVoice = (this.voices.length>0 && this.voicesAvailable.length>0) ? this.voicesAvailable.find((_voice, idx) => idx===0) : undefined;
    // console.log('Voice config:', {voices: this.voices, voicesAvailable: this.voicesAvailable, currentVoice: this.currentVoice});
  }

  stopSpeaking() {
    window.speechSynthesis.cancel();
  }

  async resetLocalStorage() {
    const confirmed = await this.swal.confirm(
      'Delete all stored data?',
      'This will delete display configuration, Alerts Live, Open Meteo locations and Seismic ocations stored.',
      'Yes, delete it',
      'Cancel'
    );
    if (confirmed) {
      localStorage.removeItem('WIRT_STORED_ALERTSLIVE');
      localStorage.removeItem('WIRT_STORED_APP_DISPLAY_CONFIG_KEY');
      localStorage.removeItem('WIRT_STORED_LOCATIONS');
      localStorage.removeItem('WIRT_STORED_APP_DISPLAY_CONFIG_KEY');
      location.reload();
    }
  }

  viewMoreInfo(widgetId: string, itemRef: unknown, templateElement?: TemplateRef<unknown>) {
    switch(widgetId) {
      case 'apiStatus':
        this.apiStatusService.getApiCurrentStatus(itemRef as string).subscribe({
          next: (_currentStatus) => {
            this.displayConfig.detail.apiStatus = _currentStatus;
            if (templateElement) {
              this.dialogService.open(templateElement, {
                width: '850px',
                minWidth: '600px',
                maxWidth: '90vw'
              });
            }
          }
        });
        break;
      case 'openWeatherLocations':
        this.displayConfig.detail.openMeteo = itemRef as {location: OpenMeteoLocation, forecast: WeatherResponse, openStreetmapLocation?: NominatimResponse};
        if (templateElement) {
          this.openStreetmapService.getAddress(this.displayConfig.detail.openMeteo.location.lat, this.displayConfig.detail.openMeteo.location.lon).subscribe({
            next: (_osmItem) => {
              if (this.displayConfig.detail.openMeteo) {
                this.displayConfig.detail.openMeteo.openStreetmapLocation = _osmItem;
                this.displayConfig.detail.openMeteo.openStreetmapLocationPath = this.openStreetmapService.getOSMAddressPath(this.displayConfig.detail.openMeteo.openStreetmapLocation.address);
                this.dialogService.open(templateElement, {
                  width: '850px',
                  minWidth: '600px',
                  maxWidth: '90vw'
                });
              }
            }
          });
        }
        break;
      case 'footballDataLive':
        this.displayConfig.detail.footballDataLive = itemRef as MatchEventWithCompetition;
        this.footballDataLiveDetailTab = this.displayConfig.detail.footballDataLive && this.displayConfig.detail.footballDataLive.competitions[0].details.length>0 ? 'DETAILS' : 'STATS';
        if (templateElement) {
          this.dialogService.open(templateElement, {
            width: '750px',
            minWidth: '600px',
            maxWidth: '90vw'
          });
        }
        break;
      case 'footballDataNews':
        this.displayConfig.detail.footballDataNews = itemRef as EspnArticle;
        if (templateElement) {
          this.dialogService.open(templateElement, {
            width: '550px',
            minWidth: '500px',
            maxWidth: '90vw'
          });
        }
        break;
    }
  }

  ngOnInit(): void {

    this.appConfigService.displayConfig$.subscribe((_displayConfig) => {
      if (_displayConfig) {
        this.displayConfig = _displayConfig;
      }
    });

    window.speechSynthesis.addEventListener(
      'voiceschanged',
      () => {
        this.handleVoicesChanged();
      }
    );

    this.userCoordsSubscription = this.getUserCoords().subscribe({
      next: (_res) => {
        //console.log('User coords loaded!', _res);
      }
    });

    // Init dates
    this.dateTo = new Date();
    this.dateFrom = new Date();
    this.dateFrom.setHours(0, 0, 0);
    
    // No socket data
    this.requestData5m();
    this.refreshSubscription5m = interval((5 * 60) * 1000).subscribe(() => {
      this.requestData5m();
    });

    this.requestData1m();
    this.refreshSubscription1m = interval(60 * 1000).subscribe(() => {
      this.requestData1m();
    });

    this.requestData30s();
    this.refreshSubscription30s = interval(30 * 1000).subscribe(() => {
      this.requestData30s();
    });

    this.requestData15s();
    this.refreshSubscription15s = interval(15 * 1000).subscribe(() => {
      this.requestData15s();
    });

    // Seismic data (socketjs)
    this.seismicPortalSocketConnectedStatusSubscription = this.seismicService.socketConnected$.subscribe({
      next: (_connected) => {
          this.displayConfig.widget.seismicPortalEvents.paused = !_connected;
          if (!_connected && this.seismicPortalSocketConnectSubscription) {
            setTimeout(() => {
              console.log('Seismic Portal socket has been disconnected. Trying to reconnect...');
              this.seismicPortalSocketConnectSubscription?.unsubscribe();
              this.seismicPortalSocketConnectSubscription = this.seismicService.connect().subscribe((_connected) => {
                console.log('Seismic Portal socket has been reconnected successfully!');
              });
            }, 3000);
          }
      }
    });
    this.seismicPortalSocketConnectSubscription = this.seismicService.connect().subscribe(() => {});
    this.seismicPortalStoredEventsSubscription = this.seismicService.getStoredEvents().subscribe({
      next: (_seismicPortalEvents) => {
        this.seismicPortalEearthquakes = _seismicPortalEvents;
      }
    });
    this.seismicPortalSocketSubscription = this.seismicService.events$.subscribe(_seismicEvent => {
      this.seismicPortalEearthquakes.unshift(_seismicEvent);
      if (this.displayConfig.widget.seismicPortalEvents.soundAlert?.enabled) {
        const perceptionLevel = SeismicMetricsService.getPerception(_seismicEvent.data.properties.mag, _seismicEvent.data.properties.magtype, _seismicEvent.data.properties.depth).level;
        if (['weak', 'light','moderate','strong', 'very-strong'].includes(perceptionLevel)) {
          const textToAlert = `Attention: ${SeismicPortalService.toCommonEvent(_seismicEvent).description}`;
          this.speakText(textToAlert, this.displayConfig.widget.seismicPortalEvents.soundAlert);
          if (this.viewType()==='MAP') {
            //this.goToMapCoords(_seismicEvent.data.properties.lat, _seismicEvent.data.properties.lon);
          }
        }
      } else {
        //console.log('Added new seismic event', _seismicEvent);
      }
    });

    // Open meteo
    this.openMeteoUserLocationSubscription = this.openMeteoService.userLocation$.subscribe({
      next: (_userLocation) => {
        this.loadOpenMeteo();
      }
    });
    this.openMeteoLocationsSubscription = this.openMeteoService.locations$.subscribe({
      next: (_locations) => {
        this.loadOpenMeteo();
      }
    });

  }

  ngOnDestroy(): void {
    this.refreshSubscription5m?.unsubscribe();
    this.refreshSubscription1m?.unsubscribe();
    this.refreshSubscription15s?.unsubscribe();
    this.refreshSubscription30s?.unsubscribe();

    this.userCoordsSubscription?.unsubscribe();
    this.earthQuakeUsgsSubscription?.unsubscribe();
    this.nasaEonetSubscription?.unsubscribe();
    this.alertsLiveSubscription?.unsubscribe();
    this.cityAlertLiveSubscription?.unsubscribe();
    this.whoDiseaseNewsSubscription?.unsubscribe();
    this.seismicPortalSocketConnectSubscription?.unsubscribe();
    this.seismicPortalSocketSubscription?.unsubscribe();
    this.seismicPortalStoredEventsSubscription?.unsubscribe();
    this.gNewsServiceSubscription?.unsubscribe();
    this.volcanoesServiceSubscription?.unsubscribe();
    this.apiStatusServiceSubscription?.unsubscribe();
    this.openMeteoServiceSubscription?.unsubscribe();
    this.openMeteoUserLocationSubscription?.unsubscribe();
    this.openMeteoLocationsSubscription?.unsubscribe();
    this.footballDataLiveSubscription?.unsubscribe();
    this.footballDataTeamRosterSubscription?.unsubscribe();
    this.footballDataNewsSubscription?.unsubscribe();
    this.footballDataLeagueStandingsSubscription?.unsubscribe();

    window.speechSynthesis.cancel();
    window.speechSynthesis.removeEventListener('voiceschanged',this.handleVoicesChanged);

    this.dialogService.closeAll();
  }
}

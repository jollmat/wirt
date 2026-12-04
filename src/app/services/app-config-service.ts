import { EventEmitter, Injectable, signal } from '@angular/core';
import { DisplayConfigInterface } from '../model/display-config/display-config.interface';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AppConfigService {

  STORED_APP_DISPLAY_CONFIG_SERVICE_KEY = 'WIRT_STORED_APP_DISPLAY_CONFIG_KEY';

  displayConfig$ = new BehaviorSubject<DisplayConfigInterface | undefined>(undefined);

  resetDisplayConfigStored = signal(false);

  constructor() {

    if (this.resetDisplayConfigStored()) {
      localStorage.removeItem(this.STORED_APP_DISPLAY_CONFIG_SERVICE_KEY);
    }

    this.displayConfig$.subscribe({
      next: () => this.storeDisplayConfig()
    });

    const storedDisplayConfig: string | null = localStorage.getItem(this.STORED_APP_DISPLAY_CONFIG_SERVICE_KEY);
    if (storedDisplayConfig) {
      this.displayConfig$.next(JSON.parse(storedDisplayConfig) as DisplayConfigInterface);
    } else {
      this.loadDefaults();
    }
  }

  storeDisplayConfig(displayConfig?: DisplayConfigInterface) {
    if (!displayConfig) {
      displayConfig = this.displayConfig$.getValue();
    }
    if (displayConfig) {
      localStorage.setItem(this.STORED_APP_DISPLAY_CONFIG_SERVICE_KEY, JSON.stringify(displayConfig));
      console.log('Stored display config (size:', (new Blob([JSON.stringify(displayConfig)]).size / 1024).toFixed(2), 'KB)');
    }
  }

  loadDefaults() {
    this.displayConfig$.next({
      widget: {
        nearEvents: {
          display: true,
          widthClass: 'w-50',
          collapsed: false,
          realTime: true,
          realTimeOnly: false,
          paused: false,
          soundAlert: {enabled: false, speaking: false}
        },
        recentEvents: {
          display: true,
          widthClass: 'w-50',
          collapsed: false,
          realTime: true,
          realTimeOnly: false,
          paused: false,
          soundAlert: {enabled: false, speaking: false}
        },
        earthQuakes: {
          display: false,
          widthClass: 'w-50',
          collapsed: false,
          realTime: false,
          realTimeOnly: false,
          paused: false,
          soundAlert: {enabled: false, speaking: false}
        },
        natureEvents: {
          display: false,
          widthClass: 'w-50',
          collapsed: false,
          realTime: true,
          realTimeOnly: false,
          paused: false,
          soundAlert: {enabled: false, speaking: false}
        },
        alertsLive: {
          display: true,
          widthClass: 'w-50',
          collapsed: false,
          realTime: false,
          realTimeOnly: false,
          paused: false,
          soundAlert: {enabled: false, speaking: false}
        },
        alertsLiveType: 'all',
        cityAlertLiveIncidents: {
          display: true,
          widthClass: 'w-50',
          collapsed: false,
          realTime: true,
          realTimeOnly: false,
          paused: false,
          soundAlert: {enabled: false, speaking: false}
        },
        cityAlertLiveCategory: 'all',
        cityAlertLiveType: 'all',
        seismicPortalEvents: {
          display: true,
          widthClass: 'w-50',
          collapsed: false,
          soundAlert: {enabled: false, speaking: false},
          realTime: true,
          realTimeOnly: false,
          paused: false
        },
        whoDiseaseNews: {
          display: false,
          widthClass: 'w-50',
          collapsed: false,
          realTime: false,
          realTimeOnly: false,
          paused: false,
          soundAlert: {enabled: false, speaking: false}
        },
        gNews: {
          display: false,
          widthClass: 'w-50',
          collapsed: false,
          realTime: false,
          realTimeOnly: false,
          paused: false,
          soundAlert: {enabled: false, speaking: false}
        },
        volcanoes: {
          display: false,
          widthClass: 'w-50',
          collapsed: false,
          realTime: false,
          realTimeOnly: false,
          paused: false,
          soundAlert: {enabled: false, speaking: false}
        },
        apiStatus: {
          display: true,
          widthClass: 'w-50',
          collapsed: false,
          realTime: true,
          realTimeOnly: true,
          paused: false,
          soundAlert: {enabled: false, speaking: false}
        },
        openMeteoLocations: {
          display: true,
          widthClass: 'w-50',
          collapsed: false,
          realTime: true,
          paused: false,
          soundAlert: {enabled: false, speaking: false},
          realTimeOnly: false
        },
        footballDataLive: {
          display: true,
          widthClass: 'w-50',
          collapsed: false,
          realTime: true,
          paused: false,
          soundAlert: {enabled: false, speaking: false},
          realTimeOnly: false
        },
        footballDataNews: {
          display: true,
          widthClass: 'w-50',
          collapsed: false,
          realTime: true,
          paused: false,
          soundAlert: {enabled: false, speaking: false},
          realTimeOnly: false
        }
      },
      map: {
        earhQuakes: false,
        natureEvents: false,
        alertsLive: false,
        cityAlertLiveIncidents: false,
        seismicPortalEvents: true,
        volcanoes: false,
        openMeteoLocations: false
      },
      detail: {
        apiStatus: undefined, 
        openMeteo: undefined,
        footballDataLive: undefined
      }
    });
  }
  
}

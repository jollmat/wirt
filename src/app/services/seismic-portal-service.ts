import { Injectable, NgZone, OnDestroy, inject, signal } from '@angular/core';
import SockJS from 'sockjs-client';
import { BehaviorSubject, Observable, of, Subject, Subscription } from 'rxjs';
import { CommonEventInterface } from '../model/common/interfaces/common-event.interface';
import { EarthquakePerception, MagnitudeType, SeismicMetricsService } from './seismic-metrics-service';

export interface SeismicPortalEvent {
  action: string;
  data: {
    id: string;
    type: string;
    geometry: {
      type: string;
      coordinates: number[];
    };
    properties: {
      auth: string;
      depth: number;
      flynn_region: string;
      lastupdate: Date;
      receptionDate: Date;
      lat: number;
      lon: number;
      mag: number;
      magtype: MagnitudeType;
      magTypeDesc: string;
      perception?: EarthquakePerception;
      source_catalog: string;
      source_id: string;
      time: Date;
      unid: string;
    }
  }
}

@Injectable({
  providedIn: 'root'
})
export class SeismicPortalService implements OnDestroy {

  socketConnected$ = new BehaviorSubject<boolean>(false);

  STORED_SEISMIC_PORTAL_EVENTS_KEY = 'WIRT_STORED_SEISMIC_PORTAL_EVENTS_KEY';
  maxStoredEvents = signal(1000);

  private zone = inject(NgZone);
  private socket: WebSocket | null = null;

  private eventsSubject = new Subject<SeismicPortalEvent>();
  events$ = this.eventsSubject.asObservable();

  storeEventSubscription?: Subscription;
  getStoredEventsSubscription?: Subscription;

  connect(): Observable<boolean> {

    if (this.socket) return of (true);

    this.socket = new SockJS(
      'https://www.seismicportal.eu/standing_order'
    ) as unknown as WebSocket;

    this.socket.onopen = () => {
      console.log('Seismic service socket connected');
      this.socketConnected$.next(true);
    };

    this.socket.onmessage = (event: MessageEvent) => {

      this.zone.run(() => {
        try {
          const eventItem = JSON.parse(event.data) as SeismicPortalEvent;
          eventItem.data.properties.receptionDate = new Date();
          eventItem.data.properties.mag = Math.abs(eventItem.data.properties.mag);
          eventItem.data.properties.magTypeDesc = this.getMagTypeDescription(eventItem.data.properties.magtype);
          eventItem.data.properties.perception = SeismicMetricsService.getPerception(eventItem.data.properties.mag, eventItem.data.properties.magtype, Math.abs(eventItem.data.properties.depth));
          this.eventsSubject.next(eventItem);
          this.storeEvent(eventItem);

          //console.log('Seismic event:', eventItem);
          
        } catch (error) {
          console.error('Invalid seismic JSON:', error);
        }
      });

    };

    this.socket.onclose = () => {
      console.log('Seismic service disconnected');
      this.socket = null;
      this.socketConnected$.next(false);
    };

    this.socket.onerror = (error) => {
      console.error('Seismic service socket error:', error);
    };

    return of (true);
  }

  disconnect(): void {
    this.socket?.close();
    this.socket = null;
    this.socketConnected$.next(false);
  }

  ngOnDestroy(): void {
    this.disconnect();
    this.eventsSubject.complete();

    this.storeEventSubscription?.unsubscribe();
    this.getStoredEventsSubscription?.unsubscribe();
  }

  storeEvent(e: SeismicPortalEvent) {
    this.storeEventSubscription = this.getStoredEvents().subscribe({
      next: (_events) => {
        _events.push(e);
        _events = [...new Set(_events.sort((a,b) => {
          return a.data.properties.receptionDate>b.data.properties.receptionDate ? 1 : -1;
        }).slice(0, this.maxStoredEvents()))];
        localStorage.setItem(this.STORED_SEISMIC_PORTAL_EVENTS_KEY, JSON.stringify(_events));
        console.log(`${_events.length} Stored seismic portal events (size:`, (new Blob([JSON.stringify(_events)]).size / 1024).toFixed(2), 'KB)', {_events});
      }
    });
  }

  getStoredEvents(): Observable<SeismicPortalEvent[]> {
    const eventsStr = localStorage.getItem(this.STORED_SEISMIC_PORTAL_EVENTS_KEY);
    let events:  SeismicPortalEvent[] = [];
    if (eventsStr) {
      events = JSON.parse(eventsStr) as SeismicPortalEvent[];
      const hasDuplicates = events.length !== new Set(events).size;
      if (hasDuplicates) {
        events = [...new Set(events)];
      }
      events = events.map((_event) => {
        _event.data.properties.depth = Math.abs(_event.data.properties.depth);
        _event.data.properties.mag = Math.abs(_event.data.properties.mag);
        _event.data.properties.magTypeDesc = this.getMagTypeDescription(_event.data.properties.magtype);
        _event.data.properties.perception = SeismicMetricsService.getPerception(_event.data.properties.mag, _event.data.properties.magtype, _event.data.properties.depth);
        if (typeof _event.data.properties.lastupdate === 'string') {
          _event.data.properties.lastupdate = new Date(_event.data.properties.lastupdate);
        }
        if (typeof _event.data.properties.receptionDate === 'string') {
          _event.data.properties.receptionDate = new Date(_event.data.properties.receptionDate);
        }
        return _event;
      }).sort((a,b) => {
        return a.data.properties.receptionDate>b.data.properties.receptionDate ? 1 : -1;
      }).slice(0, this.maxStoredEvents());
    }
    return of(events);
  }


  private getMagTypeDescription(magType: string) {
    const typeItem = SeismicMetricsService.magTypesDescs.find((_typeDesc) => {
      return _typeDesc.mType.toLowerCase() === magType.toLowerCase();
    });
    return typeItem ? `${magType} - ${typeItem.desc}` : magType;
  }

  public static toCommonEvent(event: SeismicPortalEvent): CommonEventInterface {
    const perceptionLevel = SeismicMetricsService.getPerception(event.data.properties.mag, event.data.properties.magtype, event.data.properties.depth).level;
    const title = `Mag.<span class="mx-2 mag mag-${perceptionLevel}">${event.data.properties.mag}</span> in ${event.data.properties.flynn_region}`;
    const commonEvent: CommonEventInterface = {
      id: event.data.id,
      title,
      description: `${perceptionLevel.replace(/-/g, ' ')} seism with magnitude ${event.data.properties.mag} in ${event.data.properties.flynn_region}`,
      lat: event.data.properties.lat,
      lon: event.data.properties.lon,
      type: 'earthquake',
      category: event.data.properties.magtype || '-',
      time: event.data.properties.receptionDate,
      receptionDate: event.data.properties.receptionDate,
      origin: 'Seismic Portal',
      originIconId: 'earthQuakes',
      link: `https://www.seismicportal.eu/`
    } as CommonEventInterface;
    return commonEvent;
  }
}
import { Component, EventEmitter, Input, OnInit, Output, signal, TemplateRef } from '@angular/core';
import { KeyValue, KeyValuePipe, JsonPipe } from '@angular/common';
import { NgClass } from '@angular/common';
import { WidgetDisplayConfig, WidgetsDisplayConfig } from '../../../dashboard/components/dashboard/dashboard';

@Component({
  selector: 'app-display-config',
  standalone: true,
  imports: [KeyValuePipe, NgClass, JsonPipe],
  templateUrl: './display-config.html',
  styleUrl: './display-config.scss',
})
export class DisplayConfigComponent implements OnInit {

  @Output()
  onSave = new EventEmitter<WidgetsDisplayConfig>();

  @Input() 
  widgetsConfig!: WidgetsDisplayConfig;
  widgetsConfigCloned!: WidgetsDisplayConfig;

  selectedWidgetConfigurationId?: keyof WidgetsDisplayConfig;
  selectedWidgetConfiguration?: WidgetDisplayConfig;

  widgetChanged = signal(false);

  isBoolean(val: unknown) {
    return typeof val === 'boolean';
  }

  isObject(val: unknown) {
    return typeof val === 'object';
  }

  isString(val: unknown) {
    return typeof val === 'string';
  }

  selectCurrentWidgetConfig(widget: KeyValue<string, string | WidgetDisplayConfig>) {
    console.log('selectCurrentWidgetConfig()', widget);
    if (widget.key) {
      this.selectedWidgetConfigurationId = widget.key as keyof WidgetsDisplayConfig;
      this.selectedWidgetConfiguration = widget.value as WidgetDisplayConfig;
    }
  }

  setValue(widgeConfigWidget: WidgetsDisplayConfig, widgetsConfigWidget: keyof WidgetsDisplayConfig, widgetsConfigWidgetAttr: keyof WidgetDisplayConfig, newValue: unknown) {
    console.log('setValue()', widgeConfigWidget, widgetsConfigWidget, widgetsConfigWidgetAttr, newValue);

    /*
    function updateConfig<K extends keyof WidgetDisplayConfig>(
      config: WidgetDisplayConfig,
      attribute: K,
      value: WidgetDisplayConfig[K]
    ): void {
      config[attribute] = value;
    }

    if (this.widgetsConfigCloned) {
      const widgetsDisplayConfig = widgeConfigWidget[widgetsConfigWidget] as WidgetDisplayConfig;
      console.log(widgetsDisplayConfig);
      console.log(widgetsDisplayConfig[widgetsConfigWidgetAttr]);
      if (this.isBoolean(newValue)) {
         
      }
      this.widgetChanged.set(false);
    }
    */
  }

  saveWidgetConfig() {
    console.log('saveWidgetConfig()', this.selectedWidgetConfiguration);
    if (this.selectedWidgetConfigurationId && this.selectedWidgetConfiguration) {
      switch(this.selectedWidgetConfigurationId) {
        case 'alertsLive':
          this.widgetsConfig.alertsLive = this.selectedWidgetConfiguration;
          break;
        case 'apiStatus':
          this.widgetsConfig.apiStatus = this.selectedWidgetConfiguration;
          break;
        case 'cityAlertLiveIncidents':
          this.widgetsConfig.cityAlertLiveIncidents = this.selectedWidgetConfiguration;
          break;
        case 'earthQuakes':
          this.widgetsConfig.earthQuakes = this.selectedWidgetConfiguration;
          break;
        case 'footballDataLive':
          this.widgetsConfig.footballDataLive = this.selectedWidgetConfiguration;
          break;
        case 'gNews':
          this.widgetsConfig.gNews = this.selectedWidgetConfiguration;
          break;
        case 'natureEvents':
          this.widgetsConfig.natureEvents = this.selectedWidgetConfiguration;
          break;
        case 'nearEvents':
          this.widgetsConfig.nearEvents = this.selectedWidgetConfiguration;
          break;
        case 'openMeteoLocations':
          this.widgetsConfig.openMeteoLocations = this.selectedWidgetConfiguration;
          break;
        case 'recentEvents':
          this.widgetsConfig.recentEvents = this.selectedWidgetConfiguration;
          break;
        case 'seismicPortalEvents':
          this.widgetsConfig.seismicPortalEvents = this.selectedWidgetConfiguration;
          break;
        case 'volcanoes':
          this.widgetsConfig.volcanoes = this.selectedWidgetConfiguration;
          break;
        case 'whoDiseaseNews':
          this.widgetsConfig.whoDiseaseNews = this.selectedWidgetConfiguration;
          break;
      }
      this.onSave.emit(this.widgetsConfig);
    }
  }

  ngOnInit(): void {
    this.selectedWidgetConfigurationId = 'recentEvents';
    this.selectedWidgetConfiguration = this.widgetsConfig.recentEvents;

    this.widgetsConfigCloned = JSON.parse(JSON.stringify(this.widgetsConfig));
  }

}

// -----------------------------------------------------------------------------
// Dashboard widget: the data usage of a broadband service.
// Declared in the manifest `widgets`; registered by index.js.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { FEATURE, deviceExternalId, featureExternalId } from './devices/broadband.js';

const logger = createLogger({ name: 'widgets' });

export const USAGE_WIDGET = 'data_usage';
const ACTIONS = { REFRESH: 'refresh' };

const NO_SERVICE = {
  en: 'No service yet: check the login in the configuration.',
  fr: 'Aucun service : vérifiez la connexion dans la configuration.',
  de: 'Noch kein Dienst: Anmeldung in der Konfiguration prüfen.',
  es: 'Aún sin servicio: compruebe el acceso en la configuración.',
};

export const WIDGETS = {
  [USAGE_WIDGET]: {
    // `settings.service` is a `devices` select: the chosen device external_id,
    // empty for the first service.
    async get(gladys, { settings = {}, tracker }) {
      logger.debug(`onWidgetGet <- ${USAGE_WIDGET}`);
      const service =
        tracker.services.find((s) => deviceExternalId(gladys, s) === settings.service) ??
        tracker.services[0];
      if (!service) {
        return { ttl_seconds: 300, components: [{ type: 'text', text: NO_SERVICE }] };
      }
      const feature = (key) => featureExternalId(gladys, service, key);
      return {
        // The tiles are LIVE (device-bound); the TTL only covers the title.
        ttl_seconds: 900,
        components: [
          { type: 'text', text: service.name, variant: 'heading' },
          {
            type: 'gauge',
            label: { en: 'Quota used', fr: 'Quota utilisé', de: 'Kontingent', es: 'Cuota usada' },
            device_feature: feature(FEATURE.USED_PERCENT),
            min: 0,
            max: 100,
          },
          {
            type: 'value',
            label: { en: 'Used', fr: 'Utilisé', de: 'Verbraucht', es: 'Usado' },
            icon: 'download-cloud',
            device_feature: feature(FEATURE.USED),
          },
          {
            type: 'value',
            label: { en: 'Remaining', fr: 'Restant', de: 'Verbleibend', es: 'Restante' },
            icon: 'database',
            device_feature: feature(FEATURE.REMAINING),
          },
          {
            type: 'value',
            label: { en: 'Resets in', fr: 'Reset dans', de: 'Reset in', es: 'Reinicio en' },
            icon: 'calendar',
            device_feature: feature(FEATURE.DAYS_REMAINING),
          },
          {
            type: 'button',
            label: { en: 'Refresh now', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
            icon: 'refresh-cw',
            style: 'secondary',
            // Declared here and sent back as-is: no user input reaches the handler.
            action: { key: ACTIONS.REFRESH, params: { device: deviceExternalId(gladys, service) } },
          },
        ],
      };
    },

    async action(gladys, { actionKey, params, tracker }) {
      logger.info(`onWidgetAction <- ${USAGE_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        const service = tracker.findService(gladys, params.device);
        if (!service) {
          throw new Error('Unknown service');
        }
        await tracker.refreshUsage(gladys, service);
        return {
          en: 'Usage refreshed.',
          fr: 'Consommation actualisée.',
          de: 'Verbrauch aktualisiert.',
          es: 'Consumo actualizado.',
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull the widgets now (services list changed). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}

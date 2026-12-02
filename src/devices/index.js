// -----------------------------------------------------------------------------
// Device registry and usage tracker.
//
// The devices are not static: one per broadband service of the account, found
// by logging in to Aussie Broadband. The tracker owns the cloud session, the
// list of services, the throttled polling and the scene triggers.
// -----------------------------------------------------------------------------

import { createLogger, DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { AussieError, createClient } from '../aussie.js';
import { buildDevice, deviceExternalId, publishUsage } from './broadband.js';

const logger = createLogger({ name: 'tracker' });

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const USAGE_THRESHOLD_TRIGGER = 'usage_threshold_reached';
export const USAGE_RESET_TRIGGER = 'usage_period_reset';
export const SCENE_TRIGGER_KEYS = [USAGE_THRESHOLD_TRIGGER, USAGE_RESET_TRIGGER];

// Quota percentages the `usage_threshold_reached` trigger can filter on (the
// `threshold` options of the manifest).
export const THRESHOLDS = [80, 90, 100];

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

const toGigabytes = (mb) => (mb === null ? 0 : Math.round((mb / 1000) * 100) / 100);

export function createTracker({ clientFactory = createClient } = {}) {
  let client = null;
  let credentialsKey = null;
  let services = [];
  // Per service id: what was last seen, and the thresholds already announced.
  const seen = new Map();
  const lastReads = new Map();

  function configure(config) {
    const key = `${config.username}\n${config.password}`;
    if (key !== credentialsKey) {
      credentialsKey = key;
      client = config.username && config.password ? clientFactory(config) : null;
      services = [];
      seen.clear();
      lastReads.clear();
    }
  }

  function requireClient() {
    if (!client) {
      throw new AussieError('Enter the My Aussie username and password first', {
        code: 'credentials',
      });
    }
    return client;
  }

  async function refreshServices() {
    services = await requireClient().getServices();
    return services;
  }

  const findService = (gladys, externalId) =>
    services.find((service) => deviceExternalId(gladys, service) === externalId);

  async function fireTriggers(gladys, service, usage) {
    const previous = seen.get(service.id);
    const device = deviceExternalId(gladys, service);
    const announced = previous?.announced ?? new Set();
    const pending = [];
    for (const threshold of THRESHOLDS) {
      if (usage.usedPercent === null || usage.usedPercent < threshold) {
        announced.delete(threshold);
      } else if (!announced.has(threshold)) {
        announced.add(threshold);
        // The first read after a start only records: no event for a quota
        // that was already crossed before the integration looked.
        if (previous) {
          pending.push([
            USAGE_THRESHOLD_TRIGGER,
            {
              device,
              threshold: String(threshold),
              used_percent: usage.usedPercent,
              remaining_gb: toGigabytes(usage.remainingMb),
            },
          ]);
        }
      }
    }
    if (previous && previous.usedMb !== null && usage.usedMb < previous.usedMb) {
      pending.push([
        USAGE_RESET_TRIGGER,
        { device, previous_used_gb: toGigabytes(previous.usedMb) },
      ]);
    }
    seen.set(service.id, { usedMb: usage.usedMb, announced });
    for (const [key, data] of pending) {
      try {
        await gladys.publishSceneEvent(key, data);
      } catch (err) {
        // A refused event must not lose the states: log it and go on.
        logger.error(`Scene event ${key} refused`, err);
      }
    }
  }

  /** Read the usage of one service, publish it, fire the triggers. */
  async function refreshUsage(gladys, service) {
    const usage = await requireClient().getUsage(service.id);
    await publishUsage(gladys, service, usage);
    await fireTriggers(gladys, service, usage);
    lastReads.set(deviceExternalId(gladys, service), Date.now());
    return usage;
  }

  /**
   * `onPoll` dispatcher: read at the refresh interval of the config (seconds)
   * although Gladys polls every minute. Resolves false when skipped.
   */
  async function poll(gladys, device, config) {
    const service = findService(gladys, device.external_id);
    if (!service) {
      return false;
    }
    const lastRead = lastReads.get(device.external_id);
    if (
      lastRead !== undefined &&
      Date.now() - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await refreshUsage(gladys, service);
    return true;
  }

  return {
    configure,
    refreshServices,
    refreshUsage,
    poll,
    findService,
    get services() {
      return services;
    },
    get configured() {
      return client !== null;
    },
    buildDiscoveredDevices: (gladys) => services.map((service) => buildDevice(gladys, service)),
  };
}

/** Message shown to the user for a failed call, in the four languages. */
export function describeError(err) {
  if (err?.code === 'credentials') {
    return {
      en: 'Login refused: check your My Aussie username and password.',
      fr: 'Connexion refusée : vérifiez votre identifiant et mot de passe My Aussie.',
      de: 'Anmeldung abgelehnt: Prüfen Sie Benutzername und Passwort von My Aussie.',
      es: 'Acceso rechazado: compruebe su usuario y contraseña de My Aussie.',
    };
  }
  return {
    en: 'Aussie Broadband could not be reached or answered an error, try again later.',
    fr: 'Aussie Broadband est injoignable ou a répondu une erreur, réessayez plus tard.',
    de: 'Aussie Broadband ist nicht erreichbar oder meldet einen Fehler, später erneut versuchen.',
    es: 'Aussie Broadband no responde o devolvió un error, inténtelo más tarde.',
  };
}

/** Handler of the `test_connection` manifest action. */
export async function testConnection(tracker) {
  try {
    const services = await tracker.refreshServices();
    return {
      en: `Connection OK: ${services.length} broadband service(s) found.`,
      fr: `Connexion OK : ${services.length} service(s) internet trouvé(s).`,
      de: `Verbindung OK: ${services.length} Breitbanddienst(e) gefunden.`,
      es: `Conexión correcta: ${services.length} servicio(s) de banda ancha encontrado(s).`,
    };
  } catch (err) {
    if (err instanceof AussieError) {
      return describeError(err);
    }
    throw err;
  }
}

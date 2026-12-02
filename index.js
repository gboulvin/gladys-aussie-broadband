// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration: SDK wiring only. The work is
// in src/ (cloud client, devices, scenes, widgets). Handlers are registered
// BEFORE connect().
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { createTracker, describeError, testConnection } from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const tracker = createTracker();
let config = normalizeConfig();

const NEEDS_CREDENTIALS = {
  en: 'Enter your My Aussie username and password in the configuration.',
  fr: 'Saisissez votre identifiant et mot de passe My Aussie dans la configuration.',
  de: 'Geben Sie Benutzername und Passwort von My Aussie in der Konfiguration ein.',
  es: 'Introduzca su usuario y contraseña de My Aussie en la configuración.',
};

// Log in, list the services and publish them as discoverable devices.
async function sync() {
  tracker.configure(config);
  if (!tracker.configured) {
    await gladys.setConnectionStatus(false, NEEDS_CREDENTIALS);
    return;
  }
  try {
    await tracker.refreshServices();
    await gladys.publishDiscoveredDevices(tracker.buildDiscoveredDevices(gladys));
    refreshWidgets(gladys);
    await gladys.setConnectionStatus(true);
  } catch (err) {
    // Never log the credentials: the message only carries the HTTP outcome.
    logger.error(`Synchronization failed: ${err.message}`);
    await gladys.setConnectionStatus(false, describeError(err)).catch(() => {});
  }
}

gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> refreshing the services');
  await sync();
});

// Read-only sensors: nothing to command.
gladys.onSetValue(async (device) => {
  throw new Error(`${device.external_id} is read-only`);
});

gladys.onPoll(async (device) => {
  if (!(await tracker.poll(gladys, device, config))) {
    logger.debug(`onPoll skipped (not due) for ${device.external_id}`);
  }
});

gladys.onAction('test_connection', async () => {
  tracker.configure(config);
  return testConnection(tracker);
});

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, tracker }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, tracker }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, tracker }),
    );
  }
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await sync();
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await sync();
  } catch (err) {
    logger.error(`Post-connection initialization failed: ${err.message}`);
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Aussie Broadband integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});

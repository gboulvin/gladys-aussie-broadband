import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createTracker } from '../src/devices/index.js';
import { deviceExternalId } from '../src/devices/broadband.js';
import { USAGE_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { SERVICES, fakeClientFactory } from './helpers.js';

const widget = WIDGETS[USAGE_WIDGET];

async function ready(withServices = true) {
  const gladys = createFakeGladys();
  const tracker = createTracker({ clientFactory: fakeClientFactory() });
  tracker.configure(normalizeConfig({ username: 'u', password: 'p' }));
  if (withServices) await tracker.refreshServices();
  return { gladys, tracker };
}

test('the content is rendered exactly as sent', async () => {
  const { gladys, tracker } = await ready();
  const content = await widget.get(gladys, { settings: {}, tracker });
  assert.deepEqual(validateWidgetContent(content), []);
});

test('the live tiles reference features the integration publishes', async () => {
  const { gladys, tracker } = await ready();
  const ids = new Set(
    tracker.buildDiscoveredDevices(gladys).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const content = await widget.get(gladys, { settings: {}, tracker });
  const tiles = content.components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) assert.ok(ids.has(tile.device_feature));
});

test('the setting picks the service; without services the widget says so', async () => {
  const { gladys, tracker } = await ready();
  const content = await widget.get(gladys, {
    settings: { service: deviceExternalId(gladys, SERVICES[0]) },
    tracker,
  });
  assert.equal(content.components[0].text, SERVICES[0].name);

  const empty = await ready(false);
  const none = await widget.get(empty.gladys, { settings: {}, tracker: empty.tracker });
  assert.deepEqual(validateWidgetContent(none), []);
});

test('the refresh button reads the usage and answers a short toast', async () => {
  const { gladys, tracker } = await ready();
  const content = await widget.get(gladys, { settings: {}, tracker });
  const { action } = content.components.find((c) => c.type === 'button');
  const toast = await widget.action(gladys, {
    actionKey: action.key,
    params: action.params,
    tracker,
  });
  assert.ok(toast.en.length <= 200);
  assert.equal(gladys.fake.states.length > 0, true);
});

test('an unknown widget action fails, so the user sees the error', async () => {
  const { gladys, tracker } = await ready();
  await assert.rejects(
    widget.action(gladys, { actionKey: 'unknown', params: {}, tracker }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});

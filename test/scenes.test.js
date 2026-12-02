import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createTracker, SCENE_TRIGGER_KEYS } from '../src/devices/index.js';
import { deviceExternalId } from '../src/devices/broadband.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';
import { SERVICES, fakeClientFactory, usage } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const keysOf = (list) => (list ?? []).map((entry) => entry.key);

async function ready(queue) {
  const gladys = createFakeGladys();
  const tracker = createTracker({ clientFactory: fakeClientFactory(queue) });
  tracker.configure(normalizeConfig({ username: 'u', password: 'p' }));
  await tracker.refreshServices();
  return { gladys, tracker };
}

test('refresh_usage reads the usage and returns the declared outputs', async () => {
  const { gladys, tracker } = await ready();
  const outputs = await SCENE_ACTIONS.refresh_usage(gladys, {
    fields: { device: deviceExternalId(gladys, SERVICES[0]) },
    tracker,
  });
  assert.deepEqual(outputs, { used_gb: 200, remaining_gb: 800, used_percent: 20 });
  const declared = keysOf(manifest.scene_actions.find((a) => a.key === 'refresh_usage').outputs);
  assert.deepEqual(Object.keys(outputs).sort(), [...declared].sort());
});

test('refresh_usage fails for an unknown service', async () => {
  const { gladys, tracker } = await ready();
  await assert.rejects(
    SCENE_ACTIONS.refresh_usage(gladys, { fields: { device: 'nope' }, tracker }),
    /Unknown service/,
  );
});

test('the events only carry keys their trigger declares, as primitives', async () => {
  const { gladys, tracker } = await ready([
    usage({ usedMb: 950_000, usedPercent: 50 }),
    usage({ usedMb: 100, usedPercent: 95 }),
  ]);
  await tracker.refreshUsage(gladys, SERVICES[0]);
  await tracker.refreshUsage(gladys, SERVICES[0]);
  const fired = new Set(gladys.fake.sceneEvents.map((e) => e.key));
  assert.deepEqual([...fired].sort(), [...SCENE_TRIGGER_KEYS].sort());
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === key);
    const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
    for (const [name, value] of Object.entries(data)) {
      assert.ok(declared.includes(name), `${key}: data.${name} is not declared`);
      assert.notEqual(typeof value, 'object');
    }
    const threshold = trigger.fields.find((f) => f.key === 'threshold');
    if (threshold) {
      assert.ok(threshold.options.some((o) => o.value === data.threshold));
    }
  }
});

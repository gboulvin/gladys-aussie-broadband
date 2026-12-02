import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  THRESHOLDS,
  USAGE_RESET_TRIGGER,
  USAGE_THRESHOLD_TRIGGER,
  createTracker,
  describeError,
  testConnection,
} from '../src/devices/index.js';
import {
  buildDevice,
  deviceExternalId,
  FEATURE,
  featureExternalId,
} from '../src/devices/broadband.js';
import { AussieError } from '../src/aussie.js';
import { normalizeConfig } from '../src/config.js';
import { SERVICES, fakeClientFactory, usage } from './helpers.js';

const config = normalizeConfig({ username: 'u', password: 'p' });
const [service] = SERVICES;

async function ready(queue) {
  const gladys = createFakeGladys();
  const tracker = createTracker({ clientFactory: fakeClientFactory(queue) });
  tracker.configure(config);
  await tracker.refreshServices();
  return { gladys, tracker };
}

test('Gladys accepts the discovery payload, one device per service', async () => {
  const { gladys, tracker } = await ready();
  await gladys.publishDiscoveredDevices(tracker.buildDiscoveredDevices(gladys));
  assert.equal(gladys.fake.discoveredDevices.length, 1);
});

test('the external id is built from the service id, not its label', () => {
  const gladys = createFakeGladys();
  const renamed = { ...service, name: 'Another label' };
  assert.equal(deviceExternalId(gladys, service), deviceExternalId(gladys, renamed));
  assert.ok(deviceExternalId(gladys, service).includes(service.id));
});

test('every feature carries the columns Gladys needs to create it', () => {
  const device = buildDevice(createFakeGladys(), service);
  assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  for (const feature of device.features) {
    assert.ok(feature.name, 'name');
    assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max));
    assert.ok(feature.min <= feature.max);
    assert.equal(feature.read_only, true);
    assert.equal(feature.has_feedback, false);
  }
});

test('polling publishes the usage', async () => {
  const { gladys, tracker } = await ready();
  const device = { external_id: deviceExternalId(gladys, service) };
  assert.equal(await tracker.poll(gladys, device, config), true);
  assert.equal(gladys.fake.lastState(featureExternalId(gladys, service, FEATURE.USED)), 200_000);
  assert.equal(gladys.fake.lastState(featureExternalId(gladys, service, FEATURE.USED_PERCENT)), 20);
});

test('an unlimited plan publishes no remaining quota', async () => {
  const { gladys, tracker } = await ready([usage({ remainingMb: null, usedPercent: null })]);
  await tracker.refreshUsage(gladys, service);
  assert.equal(gladys.fake.lastState(featureExternalId(gladys, service, FEATURE.USED)), 200_000);
  assert.equal(
    gladys.fake.lastState(featureExternalId(gladys, service, FEATURE.REMAINING)),
    undefined,
  );
});

test('the poller reads at the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const { gladys, tracker } = await ready();
  const device = { external_id: deviceExternalId(gladys, service) };
  const every5 = normalizeConfig({ username: 'u', password: 'p', poll_frequency: 300 });
  assert.equal(await tracker.poll(gladys, device, every5), true);
  for (let minute = 1; minute < 5; minute += 1) {
    t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    assert.equal(await tracker.poll(gladys, device, every5), false);
  }
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES - 50);
  assert.equal(await tracker.poll(gladys, device, every5), true);
});

test('the poller ignores an unknown device', async () => {
  const { gladys, tracker } = await ready();
  assert.equal(await tracker.poll(gladys, { external_id: 'nope' }, config), false);
});

test('a threshold event fires once per crossing, not on the first read', async () => {
  const { gladys, tracker } = await ready([
    usage({ usedPercent: 85 }), // first read: only recorded
    usage({ usedPercent: 86 }),
    usage({ usedPercent: 91 }), // crosses 90
    usage({ usedPercent: 92 }),
  ]);
  for (let i = 0; i < 4; i += 1) await tracker.refreshUsage(gladys, service);
  const events = gladys.fake.sceneEvents;
  assert.equal(events.length, 1);
  assert.equal(events[0].key, USAGE_THRESHOLD_TRIGGER);
  assert.equal(events[0].data.threshold, '90');
  assert.equal(events[0].data.device, deviceExternalId(gladys, service));
  assert.ok(THRESHOLDS.includes(Number(events[0].data.threshold)));
});

test('a new period fires the reset event and re-arms the thresholds', async () => {
  const { gladys, tracker } = await ready([
    usage({ usedMb: 950_000, usedPercent: 95 }),
    usage({ usedMb: 1_000, usedPercent: 0.1 }),
    usage({ usedMb: 900_000, usedPercent: 90 }),
  ]);
  for (let i = 0; i < 3; i += 1) await tracker.refreshUsage(gladys, service);
  const keys = gladys.fake.sceneEvents.map((e) => e.key);
  // Back to 90 % crosses 80 and 90 again.
  assert.deepEqual(keys, [USAGE_RESET_TRIGGER, USAGE_THRESHOLD_TRIGGER, USAGE_THRESHOLD_TRIGGER]);
  assert.equal(gladys.fake.sceneEvents[0].data.previous_used_gb, 950);
});

test('changing the credentials drops the cached services', async () => {
  const { tracker } = await ready();
  assert.equal(tracker.services.length, 1);
  tracker.configure(normalizeConfig({ username: 'other', password: 'x' }));
  assert.equal(tracker.services.length, 0);
  tracker.configure(normalizeConfig());
  assert.equal(tracker.configured, false);
});

test('testConnection reports the services found, in four languages', async () => {
  const tracker = createTracker({ clientFactory: fakeClientFactory() });
  tracker.configure(config);
  const message = await testConnection(tracker);
  assert.match(message.en, /1 broadband/);
  for (const lang of ['fr', 'de', 'es']) assert.ok(message[lang]);
});

test('testConnection explains a refused login instead of throwing', async () => {
  const tracker = createTracker({
    clientFactory: () => ({
      getServices: async () => {
        throw new AussieError('refused', { code: 'credentials' });
      },
    }),
  });
  tracker.configure(config);
  assert.deepEqual(await testConnection(tracker), describeError({ code: 'credentials' }));
  tracker.configure(normalizeConfig());
  assert.match((await testConnection(tracker)).en, /Login refused/);
});

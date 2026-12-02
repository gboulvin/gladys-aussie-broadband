// -----------------------------------------------------------------------------
// Device type: BROADBAND SERVICE. One Gladys device per Aussie Broadband
// service (NBN, fibre...), keyed by the service id the platform gives.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'broadband';

// Feature keys: forever, Gladys keys the history on them.
export const FEATURE = {
  USED: 'used',
  DOWNLOADED: 'downloaded',
  UPLOADED: 'uploaded',
  REMAINING: 'remaining',
  USED_PERCENT: 'used-percent',
  DAYS_REMAINING: 'days-remaining',
};

const sensor = (ids, key, name, extra) => ({
  name,
  external_id: ids.feature(key),
  read_only: true,
  has_feedback: false,
  keep_history: true,
  ...extra,
});

const megabytes = (ids, key, name) =>
  sensor(ids, key, name, {
    category: DEVICE_FEATURE_CATEGORIES.DATA,
    type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
    unit: DEVICE_FEATURE_UNITS.MEGABYTE,
    min: 0,
    max: 100_000_000,
  });

export function deviceExternalId(gladys, service) {
  return gladys.externalIds(DEVICE_TYPE, service.id).device;
}

export function featureExternalId(gladys, service, key) {
  return gladys.externalIds(DEVICE_TYPE, service.id).feature(key);
}

export function buildDevice(gladys, service) {
  const ids = gladys.externalIds(DEVICE_TYPE, service.id);
  return {
    name: `Aussie Broadband ${service.name}`,
    external_id: ids.device,
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      megabytes(ids, FEATURE.USED, 'Data used'),
      megabytes(ids, FEATURE.DOWNLOADED, 'Data downloaded'),
      megabytes(ids, FEATURE.UPLOADED, 'Data uploaded'),
      megabytes(ids, FEATURE.REMAINING, 'Data remaining'),
      sensor(ids, FEATURE.USED_PERCENT, 'Quota used', {
        category: DEVICE_FEATURE_CATEGORIES.DATA,
        type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
        unit: DEVICE_FEATURE_UNITS.PERCENT,
        min: 0,
        max: 100,
      }),
      sensor(ids, FEATURE.DAYS_REMAINING, 'Days until reset', {
        category: DEVICE_FEATURE_CATEGORIES.DATA,
        type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
        unit: DEVICE_FEATURE_UNITS.DAYS,
        min: 0,
        max: 366,
      }),
    ],
  };
}

/** Publish the usage; a value the plan does not have (unlimited) is skipped. */
export async function publishUsage(gladys, service, usage) {
  const values = {
    [FEATURE.USED]: usage.usedMb,
    [FEATURE.DOWNLOADED]: usage.downloadedMb,
    [FEATURE.UPLOADED]: usage.uploadedMb,
    [FEATURE.REMAINING]: usage.remainingMb,
    [FEATURE.USED_PERCENT]: usage.usedPercent,
    [FEATURE.DAYS_REMAINING]: usage.daysRemaining,
  };
  const states = Object.entries(values)
    .filter(([, state]) => state !== null && state !== undefined)
    .map(([key, state]) => ({
      device_feature_external_id: featureExternalId(gladys, service, key),
      state,
    }));
  if (states.length > 0) {
    await gladys.publishStates(states);
  }
}

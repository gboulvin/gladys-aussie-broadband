// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js. Scene TRIGGERS are fired by the tracker (src/devices/index.js).
// Throwing fails this action only; never fire a scene event from here.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

const gigabytes = (mb) => (mb === null ? 0 : Math.round((mb / 1000) * 100) / 100);

export const SCENE_ACTIONS = {
  // Read the usage now instead of waiting for the next poll.
  async refresh_usage(gladys, { fields, tracker }) {
    logger.info(`Scene action refresh_usage <- ${fields.device}`);
    const service = tracker.findService(gladys, fields.device);
    if (!service) {
      throw new Error(`Unknown service ${fields.device}`);
    }
    const usage = await tracker.refreshUsage(gladys, service);
    return {
      used_gb: gigabytes(usage.usedMb),
      remaining_gb: gigabytes(usage.remainingMb),
      used_percent: usage.usedPercent ?? 0,
    };
  },
};

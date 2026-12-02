// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. The SDK fetches it (`gladys.getConfig()`) and notifies every
// change (`gladys.onConfigUpdated()`); this module only normalizes it.
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest.
export const DEFAULT_CONFIG = {
  // Seconds between two reads of the usage. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see createPoller).
  // The portal refreshes the usage slowly, 15 minutes is plenty.
  poll_frequency: 900,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    username: String(raw.username ?? '').trim(),
    password: String(raw.password ?? ''),
    poll_frequency: Number.isFinite(frequency) ? frequency : DEFAULT_CONFIG.poll_frequency,
  };
}

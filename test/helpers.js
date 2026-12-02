// Shared fakes: a scripted Aussie Broadband client, no network.
export const SERVICES = [{ id: '12345', name: 'Home NBN', type: 'NBN', plan: 'NBN 100' }];

export function usage(overrides = {}) {
  return {
    usedMb: 200_000,
    downloadedMb: 180_000,
    uploadedMb: 20_000,
    remainingMb: 800_000,
    daysRemaining: 12,
    daysTotal: 30,
    usedPercent: 20,
    ...overrides,
  };
}

/** A client factory whose usage answers are taken from `queue`, in order. */
export function fakeClientFactory(queue = [usage()]) {
  const calls = { services: 0, usage: 0 };
  const factory = () => ({
    async getServices() {
      calls.services += 1;
      return SERVICES;
    },
    async getUsage() {
      calls.usage += 1;
      return queue.length > 1 ? queue.shift() : queue[0];
    },
  });
  factory.calls = calls;
  return factory;
}

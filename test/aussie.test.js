import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AussieError, createClient, parseUsage } from '../src/aussie.js';

const json = (body, init = {}) => ({
  ok: true,
  status: 200,
  headers: { getSetCookie: () => ['myaussie_cookie=abc; Path=/; HttpOnly'] },
  json: async () => body,
  ...init,
});

test('parseUsage computes the percentage, and tolerates an unlimited plan', () => {
  const limited = parseUsage({ usedMb: 250, remainingMb: 750, daysRemaining: 5 });
  assert.equal(limited.usedPercent, 25);
  const unlimited = parseUsage({ usedMb: 250, remainingMb: null });
  assert.equal(unlimited.usedPercent, null);
  assert.equal(unlimited.remainingMb, null);
});

test('the client logs in once, then reuses the session cookie', async () => {
  const seen = [];
  const fetchImpl = async (url, options) => {
    seen.push({ url, cookie: options.headers?.Cookie });
    if (url.includes('/login')) return json({});
    if (url.endsWith('/services')) {
      return json([
        { service_id: 1, type: 'NBN', description: 'Home' },
        { service_id: 2, type: 'PhoneMobile', description: 'Phone' },
      ]);
    }
    return json({ usedMb: 1, remainingMb: 9 });
  };
  const client = createClient({ username: 'u', password: 'p', fetchImpl });
  const services = await client.getServices();
  assert.deepEqual(
    services.map((s) => s.id),
    ['1'],
    'mobile lines are left out',
  );
  await client.getUsage('1');
  assert.equal(seen.filter((c) => c.url.includes('/login')).length, 1);
  assert.equal(seen.at(-1).cookie, 'myaussie_cookie=abc');
});

test('the client logs in again when the session expired', async () => {
  let logins = 0;
  let first = true;
  const fetchImpl = async (url) => {
    if (url.includes('/login')) {
      logins += 1;
      return json({});
    }
    if (first) {
      first = false;
      return json({}, { ok: false, status: 401 });
    }
    return json({ usedMb: 1, remainingMb: 1 });
  };
  const client = createClient({ username: 'u', password: 'p', fetchImpl });
  assert.equal((await client.getUsage('1')).usedPercent, 50);
  assert.equal(logins, 2);
});

test('a refused login is a credentials error, an unreachable host a network one', async () => {
  const refused = createClient({
    username: 'u',
    password: 'bad',
    fetchImpl: async () => json({}, { ok: false, status: 401 }),
  });
  await assert.rejects(
    refused.login(),
    (err) => err instanceof AussieError && err.code === 'credentials',
  );

  const down = createClient({
    username: 'u',
    password: 'p',
    fetchImpl: async () => {
      throw new Error('ECONNREFUSED');
    },
  });
  await assert.rejects(down.login(), (err) => err.code === 'network');

  const empty = createClient({ fetchImpl: async () => json({}) });
  await assert.rejects(empty.login(), (err) => err.code === 'credentials');
});

test('the password never appears in an error message', async () => {
  const client = createClient({
    username: 'u',
    password: 'S3cret!',
    fetchImpl: async () => json({}, { ok: false, status: 401 }),
  });
  await assert.rejects(client.login(), (err) => !err.message.includes('S3cret!'));
});

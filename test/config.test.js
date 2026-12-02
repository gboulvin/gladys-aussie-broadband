import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults and empty credentials with no argument', () => {
  assert.deepEqual(normalizeConfig(), { username: '', password: '', ...DEFAULT_CONFIG });
});

test('normalizeConfig trims the username and keeps the password as typed', () => {
  const config = normalizeConfig({ username: ' me@example.com ', password: ' p w ' });
  assert.equal(config.username, 'me@example.com');
  assert.equal(config.password, ' p w ');
});

test('normalizeConfig coerces the refresh interval from a form string', () => {
  assert.equal(normalizeConfig({ poll_frequency: '600' }).poll_frequency, 600);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 900);
});

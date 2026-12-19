import assert from 'node:assert/strict';
import test from 'node:test';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';

const offlineDb = 'postgresql://user@127.0.0.1:1/timero';
const origin = 'http://localhost:5173';
const publishableKey = `pk_test_${Buffer.from('example.clerk.accounts.dev$').toString('base64')}`;

test('process health, database failure, and closed access without Clerk', async t => {
  const config = loadConfig({ DATABASE_URL: offlineDb });
  const app = await buildApp(config, { logger: false, runWorker: false });
  t.after(() => app.close());
  assert.deepEqual((await app.inject('/health')).json(), { status: 'ok' });
  const ready = await app.inject('/ready');
  assert.equal(ready.statusCode, 503);
  assert.equal(ready.json().error.code, 'database_unavailable');
  const me = await app.inject('/api/me');
  assert.equal(me.statusCode, 503);
  assert.equal(me.json().error.code, 'clerk_unconfigured');
});

test('official Clerk verification rejects missing or malformed sessions and forbidden origins', async t => {
  const config = loadConfig({ DATABASE_URL: offlineDb, TRUSTED_ORIGINS: origin,
    CLERK_PUBLISHABLE_KEY: publishableKey, CLERK_SECRET_KEY: 'sk_test_fixture' });
  const app = await buildApp(config, { logger: false, runWorker: false });
  t.after(() => app.close());
  assert.equal((await app.inject('/api/me')).statusCode, 401);
  const invalid = await app.inject({ url: '/api/me', headers: { authorization: 'Bearer invalid', origin } });
  assert.equal(invalid.statusCode, 401);
  assert.equal(invalid.json().error.code, 'unauthenticated');
  assert.equal(invalid.headers['access-control-allow-origin'], origin);
  const otherOrigin = await app.inject({ url: '/api/me', headers: { origin: 'https://other.example' } });
  assert.equal(otherOrigin.statusCode, 403);
  assert.equal(otherOrigin.headers['access-control-allow-origin'], undefined);
});

test('an authenticated request requires a configured membership directory', async t => {
  const config = loadConfig({ DATABASE_URL: offlineDb, TRUSTED_ORIGINS: origin });
  const app = await buildApp(config, { logger: false, runWorker: false,
    clerk: { verify: async () => ({ userId: 'fixture', expiresAt: Date.now() + 60000 }) } });
  t.after(() => app.close());
  const result = await app.inject('/api/me');
  assert.equal(result.statusCode, 503);
  assert.equal(result.json().error.code, 'membership_unconfigured');
});

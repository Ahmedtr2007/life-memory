import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const dir = await mkdtemp(join(tmpdir(), 'lm-trust-proxy-'));
process.env.STORE_FILE = join(dir, 'db.json');
process.env.JWT_SECRET = 'life-memory-trust-proxy-test-secret-2026';
process.env.TRUST_PROXY = '1';
process.env.RATE_LIMIT_MAX = '1';

const { parseTrustProxy } = await import('../src/lib/trust-proxy.js');
const { default: app } = await import('../src/app.js');

const server = app.listen(0, '127.0.0.1');
await new Promise((resolve) => server.once('listening', resolve));
const base = `http://127.0.0.1:${server.address().port}/api`;

test('parseTrustProxy accepts disabled, hop counts and explicit addresses only', () => {
  assert.equal(parseTrustProxy(undefined), false);
  assert.equal(parseTrustProxy(''), false);
  assert.equal(parseTrustProxy('false'), false);
  assert.equal(parseTrustProxy('1'), 1);
  assert.equal(parseTrustProxy(' 3 '), 3);
  assert.deepEqual(parseTrustProxy('127.0.0.1, 10.0.0.0/8,::1'), [
    '127.0.0.1',
    '10.0.0.0/8',
    '::1',
  ]);

  for (const value of [
    'true',
    '*',
    '0',
    '11',
    '-1',
    '1.5',
    'loopback',
    '10.0.0.0/33',
    '2001:db8::/129',
    'not-an-ip',
    '127.0.0.1,*',
  ]) {
    assert.throws(() => parseTrustProxy(value), /TRUST_PROXY/, `expected "${value}" to be rejected`);
  }
});

test('TRUST_PROXY=1 keys rate limits on the forwarded client IP', async () => {
  const health = (forwardedFor) =>
    fetch(`${base}/health`, {
      headers: forwardedFor ? { 'X-Forwarded-For': forwardedFor } : {},
    });

  assert.equal((await health('203.0.113.10')).status, 200);
  assert.equal((await health('203.0.113.11')).status, 200);
  assert.equal((await health('203.0.113.10')).status, 429);
  assert.equal((await health(null)).status, 200);
});

test('trust proxy false ignores X-Forwarded-For', async () => {
  const express = (await import('express')).default;
  const check = express();
  check.set('trust proxy', parseTrustProxy('false'));
  check.get('/', (req, res) => res.json({ ip: req.ip }));

  const checkServer = check.listen(0, '127.0.0.1');
  await new Promise((resolve) => checkServer.once('listening', resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${checkServer.address().port}/`, {
      headers: { 'X-Forwarded-For': '203.0.113.10' },
    });
    const { ip } = await response.json();
    assert.match(ip, /127\.0\.0\.1$/);
  } finally {
    await new Promise((resolve) => checkServer.close(resolve));
  }
});

test('environment validation rejects an unsafe TRUST_PROXY at startup', () => {
  const envUrl = new URL('../src/config/env.js', import.meta.url).href;
  const result = spawnSync(
    process.execPath,
    ['--input-type=module', '-e', `await import(${JSON.stringify(envUrl)})`],
    {
      env: {
        ...process.env,
        NODE_ENV: 'test',
        JWT_SECRET: 'life-memory-trust-proxy-test-secret-2026',
        TRUST_PROXY: '*',
      },
      encoding: 'utf8',
    },
  );
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /TRUST_PROXY/);
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await rm(dir, { recursive: true, force: true });
});

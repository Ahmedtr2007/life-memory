import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

// LM-287: static invariants for the production HTTPS reverse-proxy config and
// the loopback-only backend binding. Neither caddy nor nginx is installed in CI.
const repoRoot = new URL('../../', import.meta.url);
const caddyfile = await readFile(new URL('deploy/Caddyfile', repoRoot), 'utf8');
const envTemplate = await readFile(new URL('backend/.env.production.example', repoRoot), 'utf8');
const server = await readFile(new URL('backend/src/server.js', repoRoot), 'utf8');

test('Caddyfile terminates TLS with automatic HTTPS and HSTS', () => {
  // Site block is a bare hostname (no http://), so Caddy enables automatic HTTPS
  // and the HTTP->HTTPS redirect; no self-signed "tls internal" shortcut.
  assert.match(caddyfile, /^app\.example\.com \{/m);
  assert.doesNotMatch(caddyfile, /^\s*http:\/\//m);
  assert.doesNotMatch(caddyfile, /\btls\s+internal\b/);
  assert.match(caddyfile, /Strict-Transport-Security "max-age=\d+; includeSubDomains"/);
  assert.match(caddyfile, /-Server/);
});

test('Caddyfile proxies /api to loopback backend and serves the SPA', () => {
  const apiHandle = caddyfile.match(/handle \/api\/\* \{([\s\S]*?)\n\t\}/);
  assert.ok(apiHandle, 'expected /api/* handle block');
  assert.match(apiHandle[1], /reverse_proxy 127\.0\.0\.1:4000/);
  // Never trust client-supplied forwarding headers: no trusted_proxies override.
  assert.doesNotMatch(apiHandle[1], /trusted_proxies/);
  assert.match(caddyfile, /try_files \{path\} \/index\.html/);
  assert.match(caddyfile, /header \/assets\/\* Cache-Control "public, max-age=\d+, immutable"/);
});

test('backend binds to loopback by default and production template keeps it there', () => {
  assert.match(server, /app\.listen\(env\.PORT, env\.HOST,/);
  assert.match(envTemplate, /^HOST=127\.0\.0\.1$/m);
  assert.match(envTemplate, /^TRUST_PROXY=1$/m);
});

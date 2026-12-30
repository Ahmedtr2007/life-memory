import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const envModuleUrl = pathToFileURL(path.join(repoRoot, 'backend/src/config/env.js')).href;

function git(args, { allowFailure = false } = {}) {
  const result = spawnSync('git', args, { cwd: repoRoot, encoding: 'utf8' });
  if (result.error || result.status !== 0) {
    if (allowFailure) return null;
    throw new Error(`git ${args.join(' ')} failed: ${result.error?.message ?? result.stderr}`);
  }
  return result.stdout;
}

const hasGit = git(['rev-parse', '--is-inside-work-tree'], { allowFailure: true }) !== null;

test('no real .env file is tracked by git (only .example templates)', { skip: !hasGit && 'git not available' }, () => {
  const tracked = git(['ls-files'])
    .split('\n')
    .filter(Boolean)
    .filter((file) => /(^|\/)\.env(\.|$)/.test(file));

  // Any template ending in .example is allowed (e.g. .env.example,
  // .env.production.example from LM-285); real env files are not.
  assert.deepEqual(
    tracked.filter((file) => !file.endsWith('.example')),
    [],
    `Tracked env files found: ${tracked.join(', ')}`,
  );
});

test('.gitignore ignores env files in every workspace', { skip: !hasGit && 'git not available' }, () => {
  const samples = ['.env', 'backend/.env', 'backend/.env.production', 'frontend/.env.local'];
  for (const file of samples) {
    const result = spawnSync('git', ['check-ignore', '--no-index', '-q', file], { cwd: repoRoot });
    assert.equal(result.status, 0, `${file} is no longer ignored by .gitignore`);
  }
  for (const file of ['.env.example', 'backend/.env.example', 'frontend/.env.example']) {
    const result = spawnSync('git', ['check-ignore', '--no-index', '-q', file], { cwd: repoRoot });
    assert.equal(result.status, 1, `${file} must stay tracked (not ignored)`);
  }
});

function loadEnvInProduction(overrides) {
  // cwd is the repo root (no .env there) so a developer's backend/.env cannot
  // satisfy or break production validation.
  return spawnSync(
    process.execPath,
    ['--input-type=module', '-e', `await import(${JSON.stringify(envModuleUrl)});`],
    {
      cwd: repoRoot,
      encoding: 'utf8',
      env: {
        PATH: process.env.PATH,
        NODE_ENV: 'production',
        JWT_SECRET: 'a'.repeat(32),
        ...overrides,
      },
    },
  );
}

test('production rejects the console mail transport (logs one-time links)', () => {
  const result = loadEnvInProduction({ MAIL_TRANSPORT: 'console' });
  assert.notEqual(result.status, 0, 'production with MAIL_TRANSPORT=console must fail validation');
  assert.match(result.stderr, /MAIL_TRANSPORT must be webhook in production/);
});

test('production accepts the webhook mail transport with a URL', () => {
  const result = loadEnvInProduction({
    MAIL_TRANSPORT: 'webhook',
    MAIL_WEBHOOK_URL: 'https://mail.example.com/send',
  });
  assert.equal(result.status, 0, result.stderr);
});

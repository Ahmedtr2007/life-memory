import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const dir = await mkdtemp(join(tmpdir(), 'lm-categories-'));
process.env.STORE_FILE = join(dir, 'db.json');
process.env.JWT_SECRET = 'life-memory-categories-test-secret-2026';
process.env.MAIL_TRANSPORT = 'console';
process.env.DEV_MAIL_LINKS = 'false';
process.env.DATABASE_URL = '';
process.env.AI_RETRIEVAL_MODE = 'lexical';
delete process.env.OPENAI_API_KEY;

const { db } = await import('../src/db/store.js');
const { signAccessToken } = await import('../src/lib/tokens.js');
const { default: app } = await import('../src/app.js');

const server = app.listen(0, '127.0.0.1');
await new Promise((resolve) => server.once('listening', resolve));
const base = `http://127.0.0.1:${server.address().port}/api`;

async function makeUser(label) {
  const timestamp = new Date().toISOString();
  return db.createUser({
    id: randomUUID(),
    email: `${label}-${randomUUID().slice(0, 8)}@example.com`,
    passwordHash: 'test-hash',
    displayName: label,
    emailVerified: true,
    aiTrainingConsent: false,
    aiTrainingConsentAt: null,
    tokenVersion: 0,
    createdAt: timestamp,
    updatedAt: timestamp,
  });
}

async function call(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${base}${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : undefined };
}

test('PATCH category with color: null clears the stored color; invalid colors are still rejected', async () => {
  const user = await makeUser('category-color');
  const token = signAccessToken(user);

  const created = await call('/categories', {
    method: 'POST',
    token,
    body: { name: 'Travel', color: '#3b82f6' },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.category.color, '#3b82f6');
  const id = created.body.category.id;

  const cleared = await call(`/categories/${id}`, {
    method: 'PATCH',
    token,
    body: { color: null },
  });
  assert.equal(cleared.status, 200);
  assert.equal(cleared.body.category.name, 'Travel');
  assert.equal(cleared.body.category.color, null);

  const listed = await call('/categories', { token });
  assert.equal(listed.status, 200);
  assert.equal(listed.body.categories[0].color, null);
  assert.equal((await db.findCategoryForUser(id, user.id)).color, null);

  // A name-only update leaves the cleared color untouched and can set it again.
  const recolored = await call(`/categories/${id}`, {
    method: 'PATCH',
    token,
    body: { color: '#10b981' },
  });
  assert.equal(recolored.status, 200);
  assert.equal(recolored.body.category.color, '#10b981');

  const renamed = await call(`/categories/${id}`, {
    method: 'PATCH',
    token,
    body: { name: 'Adventure' },
  });
  assert.equal(renamed.status, 200);
  assert.equal(renamed.body.category.name, 'Adventure');
  assert.equal(renamed.body.category.color, '#10b981');

  for (const color of ['blue', '#12345', '', 123]) {
    const badUpdate = await call(`/categories/${id}`, {
      method: 'PATCH',
      token,
      body: { color },
    });
    assert.equal(badUpdate.status, 400, `PATCH color=${JSON.stringify(color)}`);
  }

  // The create schema still rejects null: omitting color is the way to create without one.
  const nullCreate = await call('/categories', {
    method: 'POST',
    token,
    body: { name: 'NoColor', color: null },
  });
  assert.equal(nullCreate.status, 400);
  const plainCreate = await call('/categories', {
    method: 'POST',
    token,
    body: { name: 'NoColor' },
  });
  assert.equal(plainCreate.status, 201);
  assert.equal(plainCreate.body.category.color, null);

  // Tags still reject color entirely.
  const tag = await call('/tags', { method: 'POST', token, body: { name: 'work' } });
  assert.equal(tag.status, 201);
  const tagWithColor = await call(`/tags/${tag.body.tag.id}`, {
    method: 'PATCH',
    token,
    body: { color: null },
  });
  assert.equal(tagWithColor.status, 400);
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await rm(dir, { recursive: true, force: true });
});

import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

// Isolate this suite's store and force the offline lexical default before
// importing modules that read env at load time.
const dir = await mkdtemp(join(tmpdir(), 'lm-search-'));
process.env.STORE_FILE = join(dir, 'db.json');
process.env.JWT_SECRET = 'life-memory-search-test-secret-2026';
process.env.MAIL_TRANSPORT = 'console';
process.env.DEV_MAIL_LINKS = 'false';
process.env.AI_RETRIEVAL_MODE = 'lexical';
process.env.AI_RETRIEVAL_MIN_SIMILARITY = '0.15';
delete process.env.OPENAI_API_KEY;
// Empty (not deleted) so dotenv does not load a real DATABASE_URL from backend/.env.
process.env.DATABASE_URL = '';

const { db } = await import('../src/db/store.js');
const { signAccessToken } = await import('../src/lib/tokens.js');
const { HttpError } = await import('../src/lib/http-error.js');
const { default: app } = await import('../src/app.js');
const { createPgvectorRetriever } = await import('../src/services/memory-retrieval.service.js');
const { createLocalAiProvider } = await import('../src/services/ai-provider.service.js');
const { searchMemories } = await import('../src/services/search.service.js');
const { searchQuerySchema } = await import('@life-memory/shared');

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
    tokenVersion: 0,
    createdAt: timestamp,
    updatedAt: timestamp,
  });
}

async function addMemory(user, fields = {}) {
  const timestamp = new Date().toISOString();
  return db.createMemory({
    id: randomUUID(),
    userId: user.id,
    title: fields.title ?? 'Untitled',
    description: fields.description ?? '',
    date: fields.date ?? null,
    location: fields.location ?? null,
    categoryId: fields.categoryId ?? null,
    tagIds: fields.tagIds ?? [],
    isFavorite: fields.isFavorite ?? false,
    createdAt: fields.createdAt ?? timestamp,
    updatedAt: timestamp,
  });
}

async function addCategory(user, name) {
  const timestamp = new Date().toISOString();
  return db.createCategory({
    id: randomUUID(),
    userId: user.id,
    name,
    color: null,
    createdAt: timestamp,
    updatedAt: timestamp,
  });
}

async function addTag(user, name) {
  const timestamp = new Date().toISOString();
  return db.createTag({
    id: randomUUID(),
    userId: user.id,
    name,
    createdAt: timestamp,
    updatedAt: timestamp,
  });
}

test('lexical search ranks owner memories and never returns another account rows', async () => {
  const alice = await makeUser('lex-alice');
  const bob = await makeUser('lex-bob');
  const strong = await addMemory(alice, {
    title: 'Trip to Lisbon',
    description: 'Walked by the river in Lisbon',
    location: 'Lisbon',
  });
  await addMemory(alice, { title: 'Dinner in Porto', description: 'Ate seafood' });
  await addMemory(bob, { title: 'Private Lisbon secret', description: 'Bob only' });

  const result = await searchMemories(alice, { q: 'Lisbon', mode: 'lexical' });

  assert.equal(result.total, 1);
  assert.equal(result.results.length, 1);
  assert.equal(result.results[0].id, strong.id);
  assert.equal(result.results[0].source, 'lexical');
  assert.ok(result.results[0].score > 0 && result.results[0].score <= 1);
  assert.equal(result.query, 'Lisbon');
  assert.equal(result.mode, 'lexical');
  assert.equal(result.sort, 'relevance');
  assert.equal(result.page, 1);
  assert.equal(result.limit, 10);
  assert.deepEqual(Object.keys(result.results[0]).sort(), [
    'categoryId',
    'createdAt',
    'date',
    'description',
    'id',
    'isFavorite',
    'location',
    'score',
    'source',
    'tagIds',
    'title',
    'updatedAt',
    'userId',
  ]);
  assert.equal(JSON.stringify(result).includes('Private Lisbon secret'), false);

  await assert.rejects(
    () => searchMemories({}, { q: 'Lisbon' }),
    (error) => error instanceof HttpError && error.status === 401,
  );
});

test('category, tag and date filters work and foreign filters return no results', async () => {
  const alice = await makeUser('filter-alice');
  const bob = await makeUser('filter-bob');
  const travel = await addCategory(alice, 'Travel');
  const work = await addCategory(alice, 'Work');
  const bobCategory = await addCategory(bob, 'Travel');
  const family = await addTag(alice, 'Family');
  const summer = await addTag(alice, 'Summer');
  const bobTag = await addTag(bob, 'Family');

  const beach = await addMemory(alice, {
    title: 'Beach holiday',
    date: '2024-07-14T00:00:00.000Z',
    categoryId: travel.id,
    tagIds: [family.id, summer.id],
  });
  const office = await addMemory(alice, {
    title: 'Office day',
    date: '2024-08-02T00:00:00.000Z',
    categoryId: work.id,
    tagIds: [family.id],
  });
  await addMemory(alice, { title: 'Undated note', date: null });

  const byCategory = await searchMemories(alice, { categoryId: travel.id });
  assert.deepEqual(byCategory.results.map((memory) => memory.id), [beach.id]);

  const byAllTags = await searchMemories(alice, { tagIds: [family.id, summer.id] });
  assert.deepEqual(byAllTags.results.map((memory) => memory.id), [beach.id]);

  const byOneTag = await searchMemories(alice, { tagIds: [family.id], sort: 'newest' });
  assert.deepEqual(byOneTag.results.map((memory) => memory.id), [office.id, beach.id]);

  const inJuly = await searchMemories(alice, {
    dateFrom: '2024-07-01',
    dateTo: '2024-07-31',
  });
  assert.deepEqual(inJuly.results.map((memory) => memory.id), [beach.id]);

  const fromAugust = await searchMemories(alice, { dateFrom: '2024-08-01' });
  assert.deepEqual(fromAugust.results.map((memory) => memory.id), [office.id]);

  const foreignCategory = await searchMemories(alice, { categoryId: bobCategory.id });
  assert.deepEqual(foreignCategory.results, []);
  assert.equal(foreignCategory.total, 0);

  const foreignTag = await searchMemories(alice, { tagIds: [bobTag.id] });
  assert.deepEqual(foreignTag.results, []);
  assert.equal(foreignTag.total, 0);

  const mixed = await searchMemories(alice, {
    categoryId: travel.id,
    tagIds: [bobTag.id],
  });
  assert.deepEqual(mixed.results, []);
});

test('sorting newest, oldest, title and pagination slice the ranked hits', async () => {
  const user = await makeUser('sort-user');
  const older = await addMemory(user, {
    title: 'beta trip',
    date: '2024-01-15T00:00:00.000Z',
    createdAt: '2024-01-15T10:00:00.000Z',
  });
  const newer = await addMemory(user, {
    title: 'Alpha trip',
    date: '2024-03-02T00:00:00.000Z',
    createdAt: '2024-03-02T10:00:00.000Z',
  });
  const undatedA = await addMemory(user, {
    title: 'Gamma note',
    date: null,
    createdAt: '2024-04-02T10:00:00.000Z',
  });
  const undatedB = await addMemory(user, {
    title: 'delta note',
    date: null,
    createdAt: '2024-05-02T10:00:00.000Z',
  });

  const newest = await searchMemories(user, { sort: 'newest' });
  assert.deepEqual(
    newest.results.map((memory) => memory.id),
    [newer.id, older.id, undatedB.id, undatedA.id],
  );
  assert.equal(newest.results.every((memory) => memory.score === null), true);
  assert.equal(newest.results.every((memory) => memory.source === null), true);

  const defaultBrowse = await searchMemories(user, {});
  assert.deepEqual(
    defaultBrowse.results.map((memory) => memory.id),
    [newer.id, older.id, undatedB.id, undatedA.id],
  );

  const oldest = await searchMemories(user, { sort: 'oldest' });
  assert.deepEqual(
    oldest.results.map((memory) => memory.id),
    [older.id, newer.id, undatedA.id, undatedB.id],
  );

  const byTitle = await searchMemories(user, { sort: 'title' });
  assert.deepEqual(
    byTitle.results.map((memory) => memory.id),
    [newer.id, older.id, undatedB.id, undatedA.id],
  );

  const firstPage = await searchMemories(user, { sort: 'newest', page: 1, limit: 2 });
  assert.equal(firstPage.total, 4);
  assert.equal(firstPage.results.length, 2);
  assert.deepEqual(firstPage.results.map((memory) => memory.id), [newer.id, older.id]);

  const secondPage = await searchMemories(user, { sort: 'newest', page: 2, limit: 2 });
  assert.equal(secondPage.total, 4);
  assert.equal(secondPage.page, 2);
  assert.equal(secondPage.limit, 2);
  assert.deepEqual(secondPage.results.map((memory) => memory.id), [undatedB.id, undatedA.id]);
});

test('semantic search embeds the question once and drops foreign candidates', async () => {
  const alice = await makeUser('semantic-alice');
  const bob = await makeUser('semantic-bob');
  const owned = await addMemory(alice, { title: 'Lisbon trip', description: 'River walk' });
  const weak = await addMemory(alice, { title: 'Weak match', description: 'Nothing related' });
  await addMemory(bob, { title: 'Foreign Lisbon memory', description: 'Must never appear' });

  const provider = {
    name: 'test-provider',
    inputs: [],
    async embed(text) {
      this.inputs.push(text);
      return [0.1, 0.2, 0.3];
    },
  };
  let sql = '';
  let params = [];
  const prisma = {
    $queryRaw(strings, ...values) {
      sql = strings.join('?');
      params = values;
      return Promise.resolve([
        { memoryId: owned.id, score: 0.914 },
        { memoryId: weak.id, score: 0.05 },
        { memoryId: randomUUID(), score: 0.99 },
      ]);
    },
  };
  const retriever = createPgvectorRetriever(prisma);

  const result = await searchMemories(alice, {
    q: 'Lisbon memories',
    mode: 'semantic',
    provider,
    retriever,
  });

  assert.deepEqual(provider.inputs, ['Lisbon memories']);
  assert.match(sql, /memory_embeddings/);
  assert.match(sql, /m\.user_id = \?::uuid/);
  assert.match(sql, /<=> \?::vector/);
  assert.equal(params[1], alice.id);
  assert.equal(params[params.length - 1], 50);
  assert.equal(result.results.length, 1);
  assert.equal(result.results[0].id, owned.id);
  assert.equal(result.results[0].score, 0.91);
  assert.equal(result.results[0].source, 'semantic');
  assert.equal(result.mode, 'semantic');
  assert.equal(JSON.stringify(result).includes('Foreign Lisbon memory'), false);
});

test('semantic search fails closed without a retriever or with the local provider', async () => {
  const user = await makeUser('semantic-closed');
  await addMemory(user, { title: 'Lisbon trip' });
  const retriever = { findCandidates: async () => [] };
  const isUnavailable = (error) =>
    error instanceof HttpError &&
    error.status === 503 &&
    error.details?.code === 'AI_RETRIEVAL_UNAVAILABLE';

  await assert.rejects(
    () =>
      searchMemories(user, {
        q: 'Lisbon',
        mode: 'semantic',
        provider: { name: 'test-provider', embed: async () => [1, 2, 3] },
      }),
    isUnavailable,
  );

  await assert.rejects(
    () =>
      searchMemories(user, {
        q: 'Lisbon',
        mode: 'semantic',
        provider: createLocalAiProvider(),
        retriever,
      }),
    isUnavailable,
  );

  await assert.rejects(
    () =>
      searchMemories(user, {
        q: 'Lisbon',
        mode: 'semantic',
        provider: { name: 'no-embed' },
        retriever,
      }),
    isUnavailable,
  );
});

test('searchQuerySchema applies defaults, dedupes tagIds and rejects bad filters', () => {
  const defaults = searchQuerySchema.parse({});
  assert.equal(defaults.q, '');
  assert.deepEqual(defaults.tagIds, []);
  assert.equal(defaults.sort, 'relevance');
  assert.equal(defaults.page, 1);
  assert.equal(defaults.limit, 10);

  const tagId = randomUUID();
  const parsed = searchQuerySchema.parse({
    q: '  Lisbon  ',
    tagIds: `${tagId},${tagId}`,
    page: '2',
    limit: '5',
  });
  assert.equal(parsed.q, 'Lisbon');
  assert.deepEqual(parsed.tagIds, [tagId]);
  assert.equal(parsed.page, 2);
  assert.equal(parsed.limit, 5);

  assert.equal(searchQuerySchema.safeParse({ tagIds: 'not-a-uuid' }).success, false);
  assert.equal(
    searchQuerySchema.safeParse({ tagIds: Array.from({ length: 21 }, () => randomUUID()).join(',') })
      .success,
    false,
  );
  const badRange = searchQuerySchema.safeParse({ dateFrom: '2024-05-10', dateTo: '2024-05-01' });
  assert.equal(badRange.success, false);
  assert.equal(badRange.error.issues[0].path.join('.'), 'dateTo');
  assert.equal(searchQuerySchema.safeParse({ sort: 'random' }).success, false);
  assert.equal(searchQuerySchema.safeParse({ q: 'x'.repeat(2001) }).success, false);
  assert.equal(searchQuerySchema.safeParse({ dateFrom: '10/05/2024' }).success, false);
});

test('HTTP: GET /api/search enforces auth and validation, then returns results', async () => {
  const alice = await makeUser('http-search-alice');
  const bob = await makeUser('http-search-bob');
  const travel = await addCategory(alice, 'Travel');
  const family = await addTag(alice, 'Family');
  const bobCategory = await addCategory(bob, 'Private');
  const memory = await addMemory(alice, {
    title: 'Trip to Lisbon',
    description: 'Walked by the river',
    date: '2024-07-14T00:00:00.000Z',
    categoryId: travel.id,
    tagIds: [family.id],
  });
  await addMemory(alice, {
    title: 'Dinner in Porto',
    date: '2024-08-14T00:00:00.000Z',
  });
  await addMemory(bob, { title: 'Bob Lisbon secret' });
  const headers = { Authorization: `Bearer ${signAccessToken(alice)}` };

  const unauthorized = await fetch(`${base}/search`);
  assert.equal(unauthorized.status, 401);

  for (const query of [
    'sort=random',
    'categoryId=not-a-uuid',
    'tagIds=not-a-uuid',
    `tagIds=${Array.from({ length: 21 }, () => randomUUID()).join(',')}`,
    'dateFrom=2024-05-10&dateTo=2024-05-01',
    'dateFrom=10/05/2024',
    `q=${'x'.repeat(2001)}`,
  ]) {
    const response = await fetch(`${base}/search?${query}`, { headers });
    assert.equal(response.status, 400, query);
    const body = await response.json();
    assert.equal(body.error, 'Validation failed');
  }

  const badRange = await fetch(
    `${base}/search?dateFrom=2024-05-10&dateTo=2024-05-01`,
    { headers },
  );
  const badRangeBody = await badRange.json();
  assert.equal(badRangeBody.issues[0].field, 'dateTo');

  const searched = await fetch(
    `${base}/search?q=Lisbon&sort=newest&page=1&limit=5`,
    { headers },
  );
  assert.equal(searched.status, 200);
  const searchedBody = await searched.json();
  assert.equal(searchedBody.query, 'Lisbon');
  assert.equal(searchedBody.mode, 'lexical');
  assert.equal(searchedBody.sort, 'newest');
  assert.equal(searchedBody.total, 1);
  assert.equal(searchedBody.results[0].id, memory.id);
  assert.equal(searchedBody.results[0].source, 'lexical');
  assert.equal(JSON.stringify(searchedBody).includes('Bob Lisbon secret'), false);

  const browse = await fetch(
    `${base}/search?limit=1&categoryId=${travel.id}&tagIds=${family.id}&dateFrom=2024-07-01&dateTo=2024-07-31`,
    { headers },
  );
  assert.equal(browse.status, 200);
  const browseBody = await browse.json();
  assert.equal(browseBody.total, 1);
  assert.equal(browseBody.results.length, 1);
  assert.equal(browseBody.results[0].score, null);
  assert.equal(browseBody.results[0].source, null);

  const foreignFilter = await fetch(`${base}/search?categoryId=${bobCategory.id}`, { headers });
  assert.equal(foreignFilter.status, 200);
  const foreignBody = await foreignFilter.json();
  assert.equal(foreignBody.total, 0);
  assert.deepEqual(foreignBody.results, []);
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await rm(dir, { recursive: true, force: true });
});

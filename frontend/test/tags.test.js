import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  canAddTag,
  fetchAllPages,
  MAX_TAGS_PER_MEMORY,
  memoryTagIds,
  pageCount,
  tagIdsEqual,
  tagUsageCounts,
  toggleTagId,
  validateTagName,
} from '../src/lib/tags.js';

test('validateTagName enforces required, length and case-insensitive uniqueness', () => {
  const existing = [{ id: 'tag-1', name: 'Weekend' }];
  assert.deepEqual(validateTagName('  Family  ', existing), { status: 'valid', value: 'Family' });
  assert.equal(validateTagName('   ', existing).status, 'invalid');
  assert.equal(validateTagName('a'.repeat(81), existing).status, 'invalid');
  assert.equal(validateTagName('weekend', existing).error, 'A tag with that name already exists');
  // Renaming the item itself keeps its current name valid.
  assert.deepEqual(validateTagName('WEEKEND', existing, { ignoreId: 'tag-1' }), {
    status: 'valid',
    value: 'WEEKEND',
  });
});

test('toggleTagId respects the 20-tag schema limit', () => {
  assert.deepEqual(toggleTagId([], 't1'), ['t1']);
  assert.deepEqual(toggleTagId(['t1', 't2'], 't1'), ['t2']);
  assert.deepEqual(toggleTagId(['t1'], 't2'), ['t1', 't2']);

  const full = Array.from({ length: MAX_TAGS_PER_MEMORY }, (_, i) => `t${i}`);
  assert.equal(canAddTag(full), false);
  assert.deepEqual(toggleTagId(full, 'extra'), full);
  assert.equal(canAddTag(full.slice(0, 19)), true);
  // Removing an existing tag stays allowed at the limit.
  const removed = toggleTagId(full, 't0');
  assert.equal(removed.length, MAX_TAGS_PER_MEMORY - 1);
  assert.equal(removed.includes('t0'), false);
});

test('memoryTagIds and tagIdsEqual handle many-to-many tag editing', () => {
  assert.deepEqual(memoryTagIds({ tagIds: ['t1'] }), ['t1']);
  assert.deepEqual(memoryTagIds({}), []);
  assert.deepEqual(memoryTagIds(null), []);
  assert.equal(tagIdsEqual(['t1', 't2'], ['t2', 't1']), true);
  assert.equal(tagIdsEqual(['t1'], ['t1', 't2']), false);
});

test('tagUsageCounts counts how many memories use each tag', () => {
  const counts = tagUsageCounts(
    [{ id: 't1' }, { id: 't2' }],
    [{ tagIds: ['t1', 't2'] }, { tagIds: ['t1'] }, {}],
  );
  assert.deepEqual(counts.byTag, { t1: 2, t2: 1 });
  assert.deepEqual(counts.forTags, [2, 1]);
});

test('tagUsageCounts counts a duplicate tagId in one memory once', () => {
  const counts = tagUsageCounts([{ id: 't1' }], [{ tagIds: ['t1', 't1', 't1'] }]);
  assert.deepEqual(counts.byTag, { t1: 1 });
  assert.deepEqual(counts.forTags, [1]);
});

test('pageCount and fetchAllPages read beyond the first 100 items', async () => {
  assert.equal(pageCount(0), 1);
  assert.equal(pageCount(100), 1);
  assert.equal(pageCount(101), 2);
  assert.equal(pageCount(250), 3);

  const calls = [];
  const get = async (path, config) => {
    calls.push({ path, ...config.params });
    const page = config.params.page;
    const items = page === 1 ? Array.from({ length: 100 }, (_, i) => ({ id: `t${i}` })) : [{ id: 't100' }];
    return { data: { tags: items, total: 101 } };
  };

  const tags = await fetchAllPages(get, '/api/tags', 'tags');
  assert.equal(tags.length, 101);
  assert.deepEqual(calls, [
    { path: '/api/tags', page: 1, limit: 100 },
    { path: '/api/tags', page: 2, limit: 100 },
  ]);
});

test('fetchAllPages stops after one request when total is zero', async () => {
  const calls = [];
  const get = async (path, config) => {
    calls.push({ path, ...config.params });
    return { data: { tags: [], total: 0 } };
  };

  assert.deepEqual(await fetchAllPages(get, '/api/tags', 'tags'), []);
  assert.deepEqual(calls, [{ path: '/api/tags', page: 1, limit: 100 }]);
});

test('fetchAllPages propagates a failing page request', async () => {
  const get = async (path, config) => {
    if (config.params.page === 2) throw new Error('boom');
    return {
      data: { tags: Array.from({ length: 100 }, (_, i) => ({ id: `t${i}` })), total: 150 },
    };
  };

  await assert.rejects(() => fetchAllPages(get, '/api/tags', 'tags'), /boom/);
});

test('fetchAllPages keeps the first-page page count when total changes mid-walk', async () => {
  const calls = [];
  const get = async (path, config) => {
    const page = config.params.page;
    calls.push({ path, page, limit: config.params.limit });
    if (page === 1) {
      return {
        data: { tags: Array.from({ length: 100 }, (_, i) => ({ id: `t${i}` })), total: 250 },
      };
    }
    // Another client deleted items mid-walk: total shrinks but the loop stays fixed.
    return { data: { tags: [{ id: `p${page}` }], total: 50 } };
  };

  const tags = await fetchAllPages(get, '/api/tags', 'tags');
  assert.equal(tags.length, 102);
  assert.deepEqual(calls, [
    { path: '/api/tags', page: 1, limit: 100 },
    { path: '/api/tags', page: 2, limit: 100 },
    { path: '/api/tags', page: 3, limit: 100 },
  ]);
});

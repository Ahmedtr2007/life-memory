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

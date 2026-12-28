import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  categoryUsageCounts,
  fetchAllPages,
  memoryCategoryAssignment,
  pageCount,
  validateCategoryColor,
  validateCategoryName,
} from '../src/lib/categories.js';

test('validateCategoryName enforces required, length and case-insensitive uniqueness', () => {
  const existing = [{ id: 'cat-1', name: 'Travel' }];
  assert.deepEqual(validateCategoryName('  Family  ', existing), { status: 'valid', value: 'Family' });
  assert.equal(validateCategoryName('   ', existing).status, 'invalid');
  assert.equal(validateCategoryName('a'.repeat(81), existing).status, 'invalid');
  assert.equal(validateCategoryName('travel', existing).error, 'A category with that name already exists');
  // Renaming the item itself keeps its current name valid.
  assert.deepEqual(validateCategoryName('TRAVEL', existing, { ignoreId: 'cat-1' }), {
    status: 'valid',
    value: 'TRAVEL',
  });
});

test('validateCategoryColor accepts optional hex values only', () => {
  assert.deepEqual(validateCategoryColor(''), { status: 'valid', value: undefined });
  assert.deepEqual(validateCategoryColor('#3B82F6'), { status: 'valid', value: '#3B82F6' });
  assert.equal(validateCategoryColor('blue').status, 'invalid');
  assert.equal(validateCategoryColor('#12345').status, 'invalid');
});

test('memoryCategoryAssignment normalizes missing categoryId', () => {
  assert.equal(memoryCategoryAssignment({ categoryId: 'c1' }), 'c1');
  assert.equal(memoryCategoryAssignment({}), '');
  assert.equal(memoryCategoryAssignment(null), '');
});

test('categoryUsageCounts counts categories and uncategorized memories', () => {
  const counts = categoryUsageCounts(
    [{ id: 'c1' }, { id: 'c2' }],
    [{ categoryId: 'c1' }, { categoryId: null }, { categoryId: 'c1' }],
  );
  assert.deepEqual(counts.byCategory, { c1: 2 });
  assert.equal(counts.uncategorized, 1);
  assert.deepEqual(counts.forCategories, [2, 0]);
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
    const items = page === 1 ? Array.from({ length: 100 }, (_, i) => ({ id: `c${i}` })) : [{ id: 'c100' }];
    return { data: { categories: items, total: 101 } };
  };

  const categories = await fetchAllPages(get, '/api/categories', 'categories');
  assert.equal(categories.length, 101);
  assert.deepEqual(calls, [
    { path: '/api/categories', page: 1, limit: 100 },
    { path: '/api/categories', page: 2, limit: 100 },
  ]);
});

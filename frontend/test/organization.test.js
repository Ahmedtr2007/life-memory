import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  assignmentsEqual,
  memoryAssignments,
  organizationCounts,
  toggleTagId,
  validateCategoryColor,
  validateNamedResource,
} from '../src/lib/organization.js';

test('validateNamedResource enforces required, length and case-insensitive uniqueness', () => {
  const existing = [{ id: 'cat-1', name: 'Travel' }];
  assert.deepEqual(validateNamedResource('  Family  ', existing, { label: 'Category' }), {
    status: 'valid',
    value: 'Family',
  });
  assert.equal(validateNamedResource('   ', existing, { label: 'Category' }).status, 'invalid');
  assert.equal(validateNamedResource('a'.repeat(81), existing, { label: 'Category' }).status, 'invalid');
  assert.equal(
    validateNamedResource('travel', existing, { label: 'Category' }).error,
    'A category with that name already exists',
  );
  // Renaming the item itself keeps its current name valid.
  assert.deepEqual(
    validateNamedResource('TRAVEL', existing, { ignoreId: 'cat-1', label: 'Category' }),
    { status: 'valid', value: 'TRAVEL' },
  );
});

test('validateCategoryColor accepts optional hex values only', () => {
  assert.deepEqual(validateCategoryColor(''), { status: 'valid', value: undefined });
  assert.deepEqual(validateCategoryColor('#3B82F6'), { status: 'valid', value: '#3B82F6' });
  assert.equal(validateCategoryColor('blue').status, 'invalid');
  assert.equal(validateCategoryColor('#12345').status, 'invalid');
});

test('toggleTagId and memoryAssignments handle many-to-many tag editing', () => {
  assert.deepEqual(toggleTagId([], 't1'), ['t1']);
  assert.deepEqual(toggleTagId(['t1', 't2'], 't1'), ['t2']);
  assert.deepEqual(toggleTagId(['t1'], 't2'), ['t1', 't2']);

  assert.deepEqual(memoryAssignments({ categoryId: 'c1', tagIds: ['t1'] }), {
    categoryId: 'c1',
    tagIds: ['t1'],
  });
  assert.deepEqual(memoryAssignments({}), { categoryId: '', tagIds: [] });
});

test('assignmentsEqual ignores tag order and detects changes', () => {
  assert.equal(
    assignmentsEqual({ categoryId: 'c1', tagIds: ['t1', 't2'] }, { categoryId: 'c1', tagIds: ['t2', 't1'] }),
    true,
  );
  assert.equal(
    assignmentsEqual({ categoryId: '', tagIds: ['t1'] }, { categoryId: 'c1', tagIds: ['t1'] }),
    false,
  );
  assert.equal(
    assignmentsEqual({ categoryId: '', tagIds: ['t1'] }, { categoryId: '', tagIds: ['t1', 't2'] }),
    false,
  );
});

test('organizationCounts counts categories, tags and uncategorized memories', () => {
  const counts = organizationCounts(
    [{ id: 'c1' }, { id: 'c2' }],
    [{ id: 't1' }, { id: 't2' }],
    [
      { categoryId: 'c1', tagIds: ['t1', 't2'] },
      { categoryId: null, tagIds: ['t1'] },
      { categoryId: 'c1', tagIds: [] },
    ],
  );
  assert.deepEqual(counts.byCategory, { c1: 2 });
  assert.equal(counts.uncategorized, 1);
  assert.deepEqual(counts.forCategories, [2, 0]);
  assert.deepEqual(counts.forTags, [2, 1]);
});

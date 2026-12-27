const MAX_NAME_LENGTH = 80;
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

/**
 * Validate a category or tag name before calling the API. Names are unique per
 * user case-insensitively (LM-248 / LM-249), so checking locally gives a clear
 * inline error instead of waiting for a 409.
 */
export function validateNamedResource(name, existing = [], { ignoreId = null, label = 'Name' } = {}) {
  const trimmed = (name ?? '').trim();
  if (!trimmed) return { status: 'invalid', error: `${label} is required` };
  if (trimmed.length > MAX_NAME_LENGTH) {
    return { status: 'invalid', error: `${label} must be ${MAX_NAME_LENGTH} characters or fewer` };
  }

  const needle = trimmed.toLowerCase();
  const duplicate = existing.some(
    (item) =>
      item.id !== ignoreId &&
      (item.name ?? '').trim().toLowerCase() === needle,
  );
  if (duplicate) {
    return { status: 'invalid', error: `A ${label.toLowerCase()} with that name already exists` };
  }

  return { status: 'valid', value: trimmed };
}

/** Category colors are optional hex values like #3b82f6 (shared namedResourceSchema). */
export function validateCategoryColor(color) {
  const trimmed = (color ?? '').trim();
  if (!trimmed) return { status: 'valid', value: undefined };
  if (!HEX_COLOR.test(trimmed)) {
    return { status: 'invalid', error: 'Color must be a hex value like #3b82f6' };
  }
  return { status: 'valid', value: trimmed };
}

export function toggleTagId(tagIds, tagId) {
  return tagIds.includes(tagId)
    ? tagIds.filter((id) => id !== tagId)
    : [...tagIds, tagId];
}

/** Normalize a stored memory into the editable form state. */
export function memoryAssignments(memory) {
  return {
    categoryId: memory?.categoryId ?? '',
    tagIds: Array.isArray(memory?.tagIds) ? [...memory.tagIds] : [],
  };
}

/** Compare two assignment drafts without depending on tag order. */
export function assignmentsEqual(a, b) {
  if ((a.categoryId ?? '') !== (b.categoryId ?? '')) return false;
  const left = [...(a.tagIds ?? [])].sort();
  const right = [...(b.tagIds ?? [])].sort();
  return left.length === right.length && left.every((id, index) => id === right[index]);
}

/** Count how many of the user's memories use each category or tag. */
export function organizationCounts(categories = [], tags = [], memories = []) {
  const byCategory = {};
  const byTag = {};
  let uncategorized = 0;

  for (const memory of memories) {
    if (memory.categoryId) {
      byCategory[memory.categoryId] = (byCategory[memory.categoryId] ?? 0) + 1;
    } else {
      uncategorized += 1;
    }
    for (const tagId of Array.isArray(memory.tagIds) ? memory.tagIds : []) {
      byTag[tagId] = (byTag[tagId] ?? 0) + 1;
    }
  }

  return {
    byCategory,
    byTag,
    uncategorized,
    // Keep the keys aligned with the current lists even when nothing uses them.
    forCategories: categories.map((category) => byCategory[category.id] ?? 0),
    forTags: tags.map((tag) => byTag[tag.id] ?? 0),
  };
}

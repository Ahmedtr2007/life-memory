const MAX_NAME_LENGTH = 80;
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
/** Backend paginationSchema caps limit at 100. */
export const PAGE_LIMIT = 100;

/**
 * Validate a category name before calling the API. Names are unique per user
 * case-insensitively (LM-248), so checking locally gives a clear inline error
 * instead of waiting for a 409.
 */
export function validateCategoryName(name, existing = [], { ignoreId = null } = {}) {
  const trimmed = (name ?? '').trim();
  if (!trimmed) return { status: 'invalid', error: 'Name is required' };
  if (trimmed.length > MAX_NAME_LENGTH) {
    return { status: 'invalid', error: `Name must be ${MAX_NAME_LENGTH} characters or fewer` };
  }

  const needle = trimmed.toLowerCase();
  const duplicate = existing.some(
    (item) => item.id !== ignoreId && (item.name ?? '').trim().toLowerCase() === needle,
  );
  if (duplicate) {
    return { status: 'invalid', error: 'A category with that name already exists' };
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

/**
 * Request body for creating or updating a category. Create omits an unset
 * color (the create schema rejects null); update sends null so clearing a
 * saved color is persisted.
 */
export function categoryPayload(name, color, { update = false } = {}) {
  const value = (color ?? '').trim();
  if (update) return { name, color: value || null };
  return value ? { name, color: value } : { name };
}

/** Normalize a stored memory into the editable category assignment. */
export function memoryCategoryAssignment(memory) {
  return memory?.categoryId ?? '';
}

/** Count how many of the user's memories use each category. */
export function categoryUsageCounts(categories = [], memories = []) {
  const byCategory = {};
  let uncategorized = 0;

  for (const memory of memories) {
    if (memory.categoryId) {
      byCategory[memory.categoryId] = (byCategory[memory.categoryId] ?? 0) + 1;
    } else {
      uncategorized += 1;
    }
  }

  return {
    byCategory,
    uncategorized,
    // Keep aligned with the current list even when nothing uses a category.
    forCategories: categories.map((category) => byCategory[category.id] ?? 0),
  };
}

/** Number of pages needed to read a list of `total` items at PAGE_LIMIT. */
export function pageCount(total, limit = PAGE_LIMIT) {
  return Math.max(1, Math.ceil((Number(total) || 0) / limit));
}

/** Walk every page of a list endpoint so large accounts are never truncated. */
export async function fetchAllPages(get, path, key) {
  const first = await get(path, { params: { page: 1, limit: PAGE_LIMIT } });
  const items = Array.isArray(first.data?.[key]) ? [...first.data[key]] : [];
  const total = Number(first.data?.total ?? items.length);
  const pages = pageCount(total);

  for (let page = 2; page <= pages; page += 1) {
    const response = await get(path, { params: { page, limit: PAGE_LIMIT } });
    const batch = response.data?.[key];
    if (Array.isArray(batch)) items.push(...batch);
  }

  return items;
}

const MAX_NAME_LENGTH = 80;
/** Shared updateMemorySchema limits tagIds to max(20). */
export const MAX_TAGS_PER_MEMORY = 20;
/** Backend paginationSchema caps limit at 100. */
export const PAGE_LIMIT = 100;

/**
 * Validate a tag name before calling the API. Names are unique per user
 * case-insensitively (LM-249), so checking locally gives a clear inline error
 * instead of waiting for a 409.
 */
export function validateTagName(name, existing = [], { ignoreId = null } = {}) {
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
    return { status: 'invalid', error: 'A tag with that name already exists' };
  }

  return { status: 'valid', value: trimmed };
}

/** Toggle one tag without ever exceeding the shared schema's 20-tag limit. */
export function toggleTagId(tagIds, tagId, max = MAX_TAGS_PER_MEMORY) {
  if (tagIds.includes(tagId)) return tagIds.filter((id) => id !== tagId);
  if (tagIds.length >= max) return [...tagIds];
  return [...tagIds, tagId];
}

export function canAddTag(tagIds, max = MAX_TAGS_PER_MEMORY) {
  return tagIds.length < max;
}

/** Normalize a stored memory into the editable tag list. */
export function memoryTagIds(memory) {
  return Array.isArray(memory?.tagIds) ? [...memory.tagIds] : [];
}

/** Compare two tag drafts without depending on order. */
export function tagIdsEqual(a = [], b = []) {
  const left = [...a].sort();
  const right = [...b].sort();
  return left.length === right.length && left.every((id, index) => id === right[index]);
}

/** Count how many of the user's memories use each tag. */
export function tagUsageCounts(tags = [], memories = []) {
  const byTag = {};

  for (const memory of memories) {
    for (const tagId of new Set(memoryTagIds(memory))) {
      byTag[tagId] = (byTag[tagId] ?? 0) + 1;
    }
  }

  return {
    byTag,
    // Keep aligned with the current list even when nothing uses a tag.
    forTags: tags.map((tag) => byTag[tag.id] ?? 0),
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

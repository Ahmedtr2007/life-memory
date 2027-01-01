/**
 * Favorite marking (LM-246) uses the dedicated /api/favorites endpoints, which
 * stay owner-scoped server-side and return the updated memory.
 */
export function favoriteRequest(memoryId, isFavorite) {
  return {
    method: isFavorite ? 'delete' : 'put',
    url: `/api/favorites/${encodeURIComponent(memoryId)}`,
  };
}

/** Optimistic local state used while the API call is in flight. */
export function toggleFavoriteLocal(memory) {
  return { ...memory, isFavorite: !memory.isFavorite };
}

/** Merge the API's response into the local memory so callers stay in sync. */
export function applyFavoriteResponse(memory, responseMemory) {
  return {
    ...memory,
    isFavorite: Boolean(responseMemory?.isFavorite ?? !memory.isFavorite),
    ...(responseMemory?.updatedAt ? { updatedAt: responseMemory.updatedAt } : {}),
  };
}

export function favoriteCounts(memories = []) {
  const favorites = memories.filter((memory) => memory.isFavorite).length;
  return { favorites, total: memories.length };
}

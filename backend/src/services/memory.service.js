import { randomUUID } from 'node:crypto';
import { db } from '../db/store.js';

function toMemory(user, input) {
  const timestamp = new Date().toISOString();
  return {
    id: randomUUID(),
    userId: user.id,
    title: input.title,
    description: input.description ?? '',
    date: input.date ? new Date(input.date).toISOString() : null,
    location: input.location ?? null,
    categoryId: input.categoryId ?? null,
    tagIds: input.tagIds ?? [],
    isFavorite: input.isFavorite ?? false,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export async function createMemory(user, input) {
  const memory = toMemory(user, input);
  return db.createMemory(memory);
}

export async function listMemories(user) {
  return db.listMemoriesByUser(user.id);
}

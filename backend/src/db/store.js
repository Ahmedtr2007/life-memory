import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Tiny file-backed store used until Epic 02 (PostgreSQL + pgvector) lands.
 * It exposes the same async shape a real repository will have, so services do
 * not need to change when the database is introduced.
 *
 * Override the location with STORE_FILE=/absolute/path/db.json.
 */
const here = dirname(fileURLToPath(import.meta.url));
const storeFile = process.env.STORE_FILE
  ? resolve(process.env.STORE_FILE)
  : resolve(here, '../../data/db.json');

let cache = null;
let writeQueue = Promise.resolve();

const emptyState = () => ({ users: [], memories: [], authTokens: [] });

async function load() {
  if (cache) return cache;

  try {
    cache = JSON.parse(await readFile(storeFile, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    cache = emptyState();
  }

  cache.users ??= [];
  cache.memories ??= [];
  cache.authTokens ??= [];
  return cache;
}

async function persist() {
  await mkdir(dirname(storeFile), { recursive: true });
  const tmp = `${storeFile}.tmp`;
  await writeFile(tmp, JSON.stringify(cache, null, 2), 'utf8');
  await rename(tmp, storeFile);
}

/** Serialize writes so concurrent requests cannot clobber each other. */
function mutate(change) {
  writeQueue = writeQueue
    .catch(() => {})
    .then(async () => {
      await load();
      const result = change(cache);
      await persist();
      return result;
    });
  return writeQueue;
}

async function read(select) {
  await load();
  return select(cache);
}

function insertUser(state, user) {
  state.users.push(user);
  return user;
}

export const db = {
  findUserByEmail(email) {
    return read((state) => state.users.find((user) => user.email === email) ?? null);
  },

  findUserById(id) {
    return read((state) => state.users.find((user) => user.id === id) ?? null);
  },

  createUser(user) {
    return mutate((state) => insertUser(state, user));
  },

  updateUser(id, patch) {
    return mutate((state) => {
      const user = state.users.find((item) => item.id === id);
      if (!user) return null;
      Object.assign(user, patch);
      return user;
    });
  },

  deleteUser(id) {
    return mutate((state) => {
      const index = state.users.findIndex((user) => user.id === id);
      if (index === -1) return false;
      state.users.splice(index, 1);
      state.memories = state.memories.filter((memory) => memory.userId !== id);
      state.authTokens = state.authTokens.filter((token) => token.userId !== id);
      return true;
    });
  },

  /* One-time tokens for email verification / password reset (LM-227). */
  createAuthToken(token) {
    return mutate((state) => {
      // Drop expired rows opportunistically so the file cannot grow forever.
      const now = new Date().toISOString();
      state.authTokens = state.authTokens.filter((item) => item.expiresAt > now);
      state.authTokens.push(token);
      return token;
    });
  },

  findAuthTokenByHash(tokenHash) {
    return read(
      (state) => state.authTokens.find((token) => token.tokenHash === tokenHash) ?? null,
    );
  },

  findLatestAuthTokenForUser(userId, type) {
    return read((state) => {
      const matches = state.authTokens
        .filter((token) => token.userId === userId && token.type === type)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return matches[0] ?? null;
    });
  },

  deleteAuthToken(id) {
    return mutate((state) => {
      const index = state.authTokens.findIndex((token) => token.id === id);
      if (index === -1) return false;
      state.authTokens.splice(index, 1);
      return true;
    });
  },

  deleteAuthTokensForUser(userId, type) {
    return mutate((state) => {
      const before = state.authTokens.length;
      state.authTokens = state.authTokens.filter(
        (token) => token.userId !== userId || (type && token.type !== type),
      );
      return before - state.authTokens.length;
    });
  },

  createMemory(memory) {
    return mutate((state) => {
      state.memories.push(memory);
      return memory;
    });
  },

  listMemoriesByUser(userId) {
    return read((state) =>
      state.memories
        .filter((memory) => memory.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
  },

  countMemoriesByUser(userId) {
    return read((state) => state.memories.filter((memory) => memory.userId === userId).length);
  },
};

/** Shape a user record for responses, never exposing the password hash. */
export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    emailVerified: Boolean(user.emailVerified),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

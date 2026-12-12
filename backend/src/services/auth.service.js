import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { db, publicUser } from '../db/store.js';
import { HttpError } from '../lib/http-error.js';
import { issueTokens, verifyToken } from '../lib/tokens.js';

const SALT_ROUNDS = 10;
const now = () => new Date().toISOString();

async function sessionFor(user) {
  return {
    user: publicUser(user),
    tokens: issueTokens(user),
  };
}

export async function register({ email, password, displayName }) {
  const existing = await db.findUserByEmail(email);
  if (existing) {
    throw new HttpError(409, 'An account with this email already exists');
  }

  const timestamp = now();
  const user = await db.createUser({
    id: randomUUID(),
    email,
    passwordHash: await bcrypt.hash(password, SALT_ROUNDS),
    displayName: displayName || email.split('@')[0],
    tokenVersion: 0,
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  return sessionFor(user);
}

export async function login({ email, password }) {
  const user = await db.findUserByEmail(email);
  const valid = user ? await bcrypt.compare(password, user.passwordHash) : false;

  // Same message for unknown email and wrong password to avoid account probing.
  if (!valid) {
    throw new HttpError(401, 'Invalid email or password');
  }

  return sessionFor(user);
}

export async function refresh(refreshToken) {
  if (!refreshToken) {
    throw new HttpError(400, 'Refresh token is required');
  }

  let payload;
  try {
    payload = verifyToken(refreshToken, 'refresh');
  } catch {
    throw new HttpError(401, 'Invalid or expired refresh token');
  }

  const user = await db.findUserById(payload.sub);
  if (!user || (user.tokenVersion ?? 0) !== payload.ver) {
    throw new HttpError(401, 'Session is no longer valid');
  }

  return sessionFor(user);
}

export function getProfile(user) {
  return publicUser(user);
}

export async function updateProfile(user, patch) {
  if (patch.email && patch.email !== user.email) {
    const taken = await db.findUserByEmail(patch.email);
    if (taken) {
      throw new HttpError(409, 'That email is already in use');
    }
  }

  const updated = await db.updateUser(user.id, {
    ...patch,
    updatedAt: now(),
  });

  return publicUser(updated);
}

export async function changePassword(user, { currentPassword, newPassword }) {
  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    throw new HttpError(400, 'Current password is incorrect');
  }

  const updated = await db.updateUser(user.id, {
    passwordHash: await bcrypt.hash(newPassword, SALT_ROUNDS),
    tokenVersion: (user.tokenVersion ?? 0) + 1,
    updatedAt: now(),
  });

  // Old access/refresh tokens are now invalid; hand back a fresh session.
  return sessionFor(updated);
}

export async function deleteAccount(user, { password }) {
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new HttpError(400, 'Password is incorrect');
  }

  await db.deleteUser(user.id);
  return { deleted: true };
}

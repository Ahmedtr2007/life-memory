import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

/**
 * In development we fall back to a local-only secret so the API can run without
 * a backend/.env. Production refuses to boot without JWT_SECRET (see config/env.js).
 */
const secret = env.JWT_SECRET ?? 'life-memory-development-only-secret-change-me';

export const ACCESS_TOKEN_TTL = '15m';
export const REFRESH_TOKEN_TTL = '7d';

const basePayload = (user, type) => ({
  sub: user.id,
  email: user.email,
  ver: user.tokenVersion ?? 0,
  type,
});

export function signAccessToken(user) {
  return jwt.sign(basePayload(user, 'access'), secret, { expiresIn: ACCESS_TOKEN_TTL });
}

export function signRefreshToken(user) {
  return jwt.sign(basePayload(user, 'refresh'), secret, { expiresIn: REFRESH_TOKEN_TTL });
}

/** Verify a token and make sure it is of the expected kind. */
export function verifyToken(token, type) {
  const payload = jwt.verify(token, secret);
  if (payload.type !== type) {
    throw new Error(`Expected a ${type} token`);
  }
  return payload;
}

export function issueTokens(user) {
  return {
    accessToken: signAccessToken(user),
    refreshToken: signRefreshToken(user),
    tokenType: 'Bearer',
    expiresIn: 15 * 60,
  };
}

import { createHash, randomBytes } from 'node:crypto';
import { env } from '../config/env.js';

/**
 * Email verification / password reset links (LM-227).
 *
 * The raw token only ever travels through the email link. What we store is a
 * SHA-256 hash, so a leaked database cannot be used to reset anyone's password.
 * Tokens are single-use and expire; see the TTLs below.
 */
export const TOKEN_TYPES = {
  VERIFY_EMAIL: 'verify_email',
  RESET_PASSWORD: 'reset_password',
};

export const TOKEN_TTL_MS = {
  [TOKEN_TYPES.VERIFY_EMAIL]: 24 * 60 * 60 * 1000, // 24 hours
  [TOKEN_TYPES.RESET_PASSWORD]: 60 * 60 * 1000, // 1 hour
};

/** Wait at least this long before issuing another link for the same action. */
export const RESEND_COOLDOWN_MS = 60 * 1000;

export function generateToken() {
  return randomBytes(32).toString('base64url');
}

export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

export function expiresAt(type, from = Date.now()) {
  return new Date(from + TOKEN_TTL_MS[type]).toISOString();
}

export function buildLink(path, token) {
  return `${env.FRONTEND_URL}${path}?token=${encodeURIComponent(token)}`;
}

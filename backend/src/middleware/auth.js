import { db } from '../db/store.js';
import { HttpError } from '../lib/http-error.js';
import { verifyToken } from '../lib/tokens.js';

/** Require a valid Bearer access token and attach the current user to req. */
export async function requireAuth(req, _res, next) {
  try {
    const header = req.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw new HttpError(401, 'Authentication required');
    }

    let payload;
    try {
      payload = verifyToken(token, 'access');
    } catch {
      throw new HttpError(401, 'Invalid or expired access token');
    }

    const user = await db.findUserById(payload.sub);
    if (!user || (user.tokenVersion ?? 0) !== payload.ver) {
      throw new HttpError(401, 'Session is no longer valid');
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

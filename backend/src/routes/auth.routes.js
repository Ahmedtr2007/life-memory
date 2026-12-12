import { Router } from 'express';
import {
  changePassword,
  deleteAccount,
  login,
  me,
  refresh,
  register,
  updateProfile,
} from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  changePasswordSchema,
  deleteAccountSchema,
  loginSchema,
  refreshSchema,
  registerSchema,
  updateProfileSchema,
} from '@life-memory/shared';

const router = Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/refresh', validate(refreshSchema), refresh);

router.get('/me', requireAuth, me);
router.patch('/me', requireAuth, validate(updateProfileSchema), updateProfile);
router.put('/me/password', requireAuth, validate(changePasswordSchema), changePassword);
router.delete('/me', requireAuth, validate(deleteAccountSchema), deleteAccount);

export default router;

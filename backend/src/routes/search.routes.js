import { Router } from 'express';
import { search } from '../controllers/search.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { searchQuerySchema } from '@life-memory/shared';

const router = Router();

router.use(requireAuth);

router.get('/', validate(searchQuerySchema, 'query'), search);

export default router;

import { Router } from 'express';
import { createMemory, listMemories } from '../controllers/memory.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createMemorySchema } from '@life-memory/shared';

const router = Router();

router.use(requireAuth);

router.get('/', listMemories);
router.post('/', validate(createMemorySchema), createMemory);

export default router;

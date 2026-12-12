import { Router } from 'express';
import { health } from '../controllers/health.controller.js';
import authRoutes from './auth.routes.js';
import memoryRoutes from './memory.routes.js';

const router = Router();

router.get('/health', health);
router.use('/auth', authRoutes);
router.use('/memories', memoryRoutes);

export default router;

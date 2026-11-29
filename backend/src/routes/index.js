import { Router } from 'express';
import { health } from '../controllers/health.controller.js';

const router = Router();

// Feature routes will be mounted here as epics are implemented:
// router.use('/auth', authRoutes);      // Epic 03
// router.use('/memories', memoryRoutes); // Epic 05

router.get('/health', health);

export default router;

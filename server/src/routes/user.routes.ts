import { Router } from 'express';
import patientRoutes from './patient.routes.js';

const router = Router();

// Mirror all patient routes under /api/user/* for backward compatibility
router.use('/', patientRoutes);

export default router;

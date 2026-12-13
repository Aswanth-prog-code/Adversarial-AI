import { Router } from 'express';
import {
  connectionTest,
  getDashboardStats,
  getScan,
  getScanHistory,
  startScan
} from '../controllers/scanController.js';

const router = Router();
router.post('/scan/connection-test', connectionTest);
router.post('/scan/start', startScan);
router.get('/scan/history', getScanHistory);
router.get('/scan/:id', getScan);
router.get('/dashboard/stats', getDashboardStats);

export default router;

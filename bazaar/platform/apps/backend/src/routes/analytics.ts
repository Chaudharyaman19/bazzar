import { Router } from 'express';
import { getSellerAnalytics, getAdminAnalytics, getSuperAdminStats, getSystemHealth } from '../controllers/analyticsController';
import { protect, authorize } from '../middleware/auth';

const router = Router();
router.get('/seller', protect, authorize('SELLER', 'ADMIN', 'SUPER_ADMIN'), getSellerAnalytics);
router.get('/dashboard', protect, authorize('SELLER', 'ADMIN', 'SUPER_ADMIN'), getSellerAnalytics);
router.get('/sales', protect, authorize('SELLER', 'ADMIN', 'SUPER_ADMIN'), getSellerAnalytics);
router.get('/admin', protect, authorize('ADMIN', 'SUPER_ADMIN'), getAdminAnalytics);
router.get('/super-admin', protect, authorize('SUPER_ADMIN'), getSuperAdminStats);
router.get('/health', getSystemHealth);
export default router;

import { Router } from 'express';
import {
  getAdminStats, getUsers, getUserById, suspendUser, activateUser,
  updateUser, deleteUser, getActivityLogs, getCoupons, createCoupon,
  updateCoupon, deleteCoupon, getPlatformConfig, updatePlatformConfig,
} from '../controllers/adminController';
import { protect, authorize } from '../middleware/auth';

const router = Router();
const isAdmin = [protect, authorize('ADMIN', 'SUPER_ADMIN')];

router.get('/stats', ...isAdmin, getAdminStats);
router.get('/dashboard', ...isAdmin, getAdminStats);
router.get('/users', ...isAdmin, getUsers);
router.get('/users/:id', ...isAdmin, getUserById);
router.put('/users/:id', ...isAdmin, updateUser);
router.post('/users/:id/suspend', ...isAdmin, suspendUser);
router.post('/users/:id/activate', ...isAdmin, activateUser);
router.delete('/users/:id', protect, authorize('SUPER_ADMIN'), deleteUser);
router.get('/activity-logs', ...isAdmin, getActivityLogs);
router.get('/activity', ...isAdmin, getActivityLogs);
router.get('/coupons', ...isAdmin, getCoupons);
router.post('/coupons', ...isAdmin, createCoupon);
router.put('/coupons/:id', ...isAdmin, updateCoupon);
router.delete('/coupons/:id', ...isAdmin, deleteCoupon);
router.get('/config', ...isAdmin, getPlatformConfig);
router.put('/config', protect, authorize('SUPER_ADMIN'), updatePlatformConfig);

export default router;

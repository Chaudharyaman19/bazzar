import { Router } from 'express';
import { getSuperAdminStats, getSystemHealth } from '../controllers/analyticsController';
import { User, Store, PlatformConfig, Wallet, Order } from '../models/index';
import { protect, authorize } from '../middleware/auth';
import { sendSuccess, sendError, logActivity } from '../utils/helpers';

const router = Router();
const sa = [protect, authorize('SUPER_ADMIN')];

router.get('/stats', ...sa, getSuperAdminStats);
router.get('/system-health', ...sa, getSystemHealth);

router.get('/tenants', ...sa, async (_req: any, res) => {
  try {
    const stores = await Store.find().sort({ createdAt: -1 }).populate('owner', 'name email');
    sendSuccess(res, { tenants: stores });
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.post('/admins', ...sa, async (req: any, res) => {
  try {
    const { name, email, password, role = 'ADMIN' } = req.body;
    if (!['ADMIN', 'SUPER_ADMIN'].includes(role)) { sendError(res, 'Invalid role'); return; }
    if (!name || !email || !password) { sendError(res, 'name, email, password are required'); return; }
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) { sendError(res, 'Email already registered'); return; }
    const user = await User.create({ name, email, password, role, isEmailVerified: true });
    await Wallet.create({ user: user._id });
    await logActivity(req.user._id.toString(), 'ADMIN_CREATE', `Admin ${email} created`, 'success', 'User', user._id.toString());
    sendSuccess(res, { user: { _id: user._id, name, email, role } }, 'Admin created', 201);
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.get('/revenue', ...sa, async (_req: any, res) => {
  try {
    const data = await Order.aggregate([
      { $match: { status: { $ne: 'CANCELLED' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          revenue: { $sum: '$billing.total' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);
    sendSuccess(res, { revenue: data });
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.put('/settings', ...sa, async (req: any, res) => {
  try {
    let config = await PlatformConfig.findOne();
    if (!config) config = await PlatformConfig.create(req.body);
    else { Object.assign(config, req.body); await config.save(); }
    await logActivity(req.user._id.toString(), 'PLATFORM_SETTINGS_UPDATE', 'Super admin updated platform settings', 'warning', 'PlatformConfig');
    sendSuccess(res, config, 'Platform settings updated');
  } catch (e: any) { sendError(res, e.message, 500); }
});

export default router;

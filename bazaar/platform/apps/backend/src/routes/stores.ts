import { Router } from 'express';
import { Store } from '../models/index';
import { protect, authorize } from '../middleware/auth';
import { sendSuccess, sendError, generateSlug, getPagination, paginationMeta, createNotification, logActivity } from '../utils/helpers';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { status } = req.query;
    const query: any = status ? { status } : { status: 'APPROVED' };
    const [stores, total] = await Promise.all([
      Store.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('owner', 'name email'),
      Store.countDocuments(query),
    ]);
    sendSuccess(res, { stores, total }, 'OK', 200, paginationMeta(total, page, limit));
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.get('/admin/pending', protect, authorize('ADMIN', 'SUPER_ADMIN'), async (req, res) => {
  try {
    const stores = await Store.find({ status: 'PENDING' }).populate('owner', 'name email phone');
    sendSuccess(res, { stores });
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.get('/my', protect, authorize('SELLER', 'ADMIN', 'SUPER_ADMIN'), async (req: any, res) => {
  try {
    const store = await Store.findOne({ owner: req.user._id });
    if (!store) { sendError(res, 'Store not found', 404); return; }
    sendSuccess(res, store);
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.get('/:slug', async (req, res) => {
  try {
    const store = await Store.findOne({ slug: req.params.slug }).populate('owner', 'name email');
    if (!store) { sendError(res, 'Store not found', 404); return; }
    sendSuccess(res, store);
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.post('/', protect, authorize('SELLER', 'ADMIN', 'SUPER_ADMIN'), async (req: any, res) => {
  try {
    const existing = await Store.findOne({ owner: req.user._id });
    if (existing) { sendError(res, 'You already have a store'); return; }
    const slug = generateSlug(req.body.name);
    const store = await Store.create({ ...req.body, slug, owner: req.user._id });
    sendSuccess(res, store, 'Store created', 201);
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.put('/my', protect, authorize('SELLER', 'ADMIN', 'SUPER_ADMIN'), async (req: any, res) => {
  try {
    const store = await Store.findOneAndUpdate({ owner: req.user._id }, req.body, { new: true });
    if (!store) { sendError(res, 'Store not found', 404); return; }
    sendSuccess(res, store, 'Store updated');
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.put('/:id/status', protect, authorize('ADMIN', 'SUPER_ADMIN'), async (req: any, res) => {
  try {
    const { status } = req.body;
    const store = await Store.findByIdAndUpdate(req.params.id, { status }, { new: true }).populate('owner', 'name email');
    if (!store) { sendError(res, 'Store not found', 404); return; }
    const ownerId = (store.owner as any)._id?.toString() || store.owner.toString();
    await createNotification(ownerId, `Store ${status}`, `Your store "${store.name}" has been ${status.toLowerCase()}`, 'system');
    await logActivity(req.user._id.toString(), 'STORE_STATUS_UPDATE', `Store "${store.name}" ${status.toLowerCase()}`, status === 'APPROVED' ? 'success' : 'warning', 'Store', store._id.toString());
    sendSuccess(res, store, `Store ${status.toLowerCase()}`);
  } catch (e: any) { sendError(res, e.message, 500); }
});

export default router;
// Already has a working status endpoint at /:id/status
// These are convenience aliases used by adminApi

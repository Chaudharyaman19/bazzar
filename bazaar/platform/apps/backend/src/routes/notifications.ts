import { Router } from 'express';
import { Notification } from '../models/index';
import { protect } from '../middleware/auth';
import { sendSuccess, sendError, getPagination, paginationMeta } from '../utils/helpers';

const router = Router();

router.get('/unread-count', protect, async (req: any, res) => {
  try {
    const count = await Notification.countDocuments({ user: req.user._id, isRead: false });
    sendSuccess(res, { count });
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.get('/', protect, async (req: any, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Notification.countDocuments({ user: req.user._id }),
      Notification.countDocuments({ user: req.user._id, isRead: false }),
    ]);
    sendSuccess(res, { notifications, total, unreadCount }, 'OK', 200, paginationMeta(total, page, limit));
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.put('/mark-all-read', protect, async (req: any, res) => {
  try {
    await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
    sendSuccess(res, null, 'All marked as read');
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.put('/read-all', protect, async (req: any, res) => {
  try {
    await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
    sendSuccess(res, null, 'All marked as read');
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.put('/:id/read', protect, async (req: any, res) => {
  try {
    await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { isRead: true });
    sendSuccess(res, null, 'Marked as read');
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.delete('/:id', protect, async (req: any, res) => {
  try {
    await Notification.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    sendSuccess(res, null, 'Deleted');
  } catch (e: any) { sendError(res, e.message, 500); }
});

export default router;

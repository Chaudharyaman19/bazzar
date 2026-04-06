import { Router } from 'express';
import { Review, Product, Order } from '../models/index';
import { protect, optionalAuth } from '../middleware/auth';
import { sendSuccess, sendError, getPagination, paginationMeta } from '../utils/helpers';

const router = Router();

router.get('/product/:productId', optionalAuth, async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const [reviews, total] = await Promise.all([
      Review.find({ product: req.params.productId, status: 'APPROVED' })
        .sort({ createdAt: -1 }).skip(skip).limit(limit)
        .populate('user', 'name avatar'),
      Review.countDocuments({ product: req.params.productId, status: 'APPROVED' }),
    ]);
    sendSuccess(res, { reviews, total }, 'OK', 200, paginationMeta(total, page, limit));
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.post('/', protect, async (req: any, res) => {
  try {
    const { product, rating, title, content, store } = req.body;
    if (!product || !rating || !title || !content) {
      sendError(res, 'product, rating, title and content are required'); return;
    }
    const existing = await Review.findOne({ product, user: req.user._id });
    if (existing) { sendError(res, 'You already reviewed this product'); return; }
    const isVerified = await Order.findOne({ user: req.user._id, 'items.product': product, status: 'DELIVERED' });
    const review = await Review.create({ product, user: req.user._id, store, rating, title, content, isVerifiedPurchase: !!isVerified });
    const allReviews = await Review.find({ product, status: 'APPROVED' });
    const avg = allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length;
    await Product.findByIdAndUpdate(product, { rating: Math.round(avg * 10) / 10, totalReviews: allReviews.length });
    const populated = await review.populate('user', 'name avatar');
    sendSuccess(res, populated, 'Review submitted', 201);
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.post('/:id/helpful', protect, async (req: any, res) => {
  try {
    await Review.findByIdAndUpdate(req.params.id, { $inc: { helpfulCount: 1 } });
    sendSuccess(res, null, 'Marked helpful');
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.delete('/:id', protect, async (req: any, res) => {
  try {
    await Review.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    sendSuccess(res, null, 'Review deleted');
  } catch (e: any) { sendError(res, e.message, 500); }
});

export default router;

import { Router } from 'express';
import { Wishlist } from '../models/index';
import { protect } from '../middleware/auth';
import { sendSuccess, sendError } from '../utils/helpers';

const router = Router();

router.get('/', protect, async (req: any, res) => {
  try {
    const w = await Wishlist.findOne({ user: req.user._id })
      .populate('products', 'name images price comparePrice rating totalReviews slug');
    sendSuccess(res, w || { products: [] });
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.post('/', protect, async (req: any, res) => {
  try {
    const { productId } = req.body;
    if (!productId) { sendError(res, 'productId is required'); return; }
    await Wishlist.findOneAndUpdate(
      { user: req.user._id },
      { $addToSet: { products: productId } },
      { upsert: true, new: true }
    );
    sendSuccess(res, null, 'Added to wishlist');
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.get('/check/:productId', protect, async (req: any, res) => {
  try {
    const w = await Wishlist.findOne({ user: req.user._id, products: req.params.productId });
    sendSuccess(res, { isWishlisted: !!w });
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.delete('/:productId', protect, async (req: any, res) => {
  try {
    await Wishlist.findOneAndUpdate(
      { user: req.user._id },
      { $pull: { products: req.params.productId } }
    );
    sendSuccess(res, null, 'Removed from wishlist');
  } catch (e: any) { sendError(res, e.message, 500); }
});

export default router;

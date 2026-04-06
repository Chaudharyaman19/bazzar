import { Router } from 'express';
import {
  getProducts, getFeaturedProducts, getProductBySlug,
  getSellerProducts, createProduct, updateProduct, deleteProduct,
} from '../controllers/productController';
import { protect, authorize } from '../middleware/auth';

const router = Router();
router.get('/', getProducts);
router.get('/featured', getFeaturedProducts);
router.get('/best-sellers', async (_req, res) => {
  const { Product } = require('../models/index');
  const { sendSuccess, sendError } = require('../utils/helpers');
  try {
    const products = await Product.find({ isBestSeller: true, status: 'ACTIVE' })
      .sort({ soldCount: -1 }).limit(20)
      .populate('category', 'name slug')
      .populate('store', 'name slug logo');
    sendSuccess(res, { products });
  } catch (e: any) { sendError(res, e.message, 500); }
});
router.get('/seller/my', protect, authorize('SELLER', 'ADMIN', 'SUPER_ADMIN'), getSellerProducts);
router.get('/:slug', getProductBySlug);
router.post('/', protect, authorize('SELLER', 'ADMIN', 'SUPER_ADMIN'), createProduct);
router.put('/:id', protect, authorize('SELLER', 'ADMIN', 'SUPER_ADMIN'), updateProduct);
router.delete('/:id', protect, authorize('SELLER', 'ADMIN', 'SUPER_ADMIN'), deleteProduct);
export default router;

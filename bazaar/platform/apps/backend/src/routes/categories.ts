import { Router } from 'express';
import { Category, Product } from '../models/index';
import { protect, authorize } from '../middleware/auth';
import { sendSuccess, sendError, generateSlug, getPagination, paginationMeta } from '../utils/helpers';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const cats = await Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
    sendSuccess(res, cats);
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.get('/:slug/products', async (req, res) => {
  try {
    const cat = await Category.findOne({ slug: req.params.slug });
    if (!cat) { sendError(res, 'Category not found', 404); return; }
    const { page, limit, skip } = getPagination(req.query);
    const { sort = '-createdAt' } = req.query;
    const query: any = { category: cat._id, status: 'ACTIVE' };
    let sortObj: any = { createdAt: -1 };
    if (sort === 'price_asc') sortObj = { price: 1 };
    else if (sort === 'price_desc') sortObj = { price: -1 };
    else if (sort === 'rating') sortObj = { rating: -1 };
    else if (sort === 'popular') sortObj = { soldCount: -1 };
    const [products, total] = await Promise.all([
      Product.find(query).sort(sortObj).skip(skip).limit(limit)
        .populate('store', 'name slug logo')
        .populate('category', 'name slug'),
      Product.countDocuments(query),
    ]);
    sendSuccess(res, { products, total }, 'OK', 200, paginationMeta(total, page, limit));
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.get('/:slug', async (req, res) => {
  try {
    const cat = await Category.findOne({ slug: req.params.slug });
    if (!cat) { sendError(res, 'Category not found', 404); return; }
    sendSuccess(res, cat);
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.post('/', protect, authorize('ADMIN', 'SUPER_ADMIN'), async (req, res) => {
  try {
    const slug = generateSlug(req.body.name);
    const cat = await Category.create({ ...req.body, slug });
    sendSuccess(res, cat, 'Category created', 201);
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.put('/:id', protect, authorize('ADMIN', 'SUPER_ADMIN'), async (req, res) => {
  try {
    const cat = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!cat) { sendError(res, 'Category not found', 404); return; }
    sendSuccess(res, cat, 'Updated');
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.delete('/:id', protect, authorize('ADMIN', 'SUPER_ADMIN'), async (req, res) => {
  try {
    await Category.findByIdAndDelete(req.params.id);
    sendSuccess(res, null, 'Deleted');
  } catch (e: any) { sendError(res, e.message, 500); }
});

export default router;

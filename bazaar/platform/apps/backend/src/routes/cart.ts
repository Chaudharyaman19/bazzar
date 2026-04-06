import { Router } from 'express';
import { Cart, Product, Coupon, ActivityLog } from '../models/index';
import { protect } from '../middleware/auth';
import { sendSuccess, sendError, logActivity } from '../utils/helpers';

const router = Router();

// Helper: fetch & populate cart for response
async function getPopulatedCart(userId: string) {
  const cart = await Cart.findOne({ user: userId })
    .populate('items.product', 'name slug images price comparePrice stock status brand');
  return cart;
}

// Helper: compute cart totals
function calcTotals(items: any[], discount = 0) {
  const subtotal = items.reduce((sum, item) => {
    const price = item.price ?? item.product?.price ?? 0;
    return sum + price * item.quantity;
  }, 0);
  const shipping = subtotal > 499 ? 0 : 49;
  const tax = Math.round(subtotal * 0.05);
  const total = subtotal - discount + shipping + tax;
  return { subtotal, shipping, tax, discount, total, itemCount: items.reduce((s, i) => s + i.quantity, 0) };
}

// GET /cart
router.get('/', protect, async (req: any, res) => {
  try {
    const cart = await getPopulatedCart(req.user._id);
    if (!cart) {
      return sendSuccess(res, { items: [], subtotal: 0, shipping: 49, tax: 0, discount: 0, total: 49, itemCount: 0 });
    }
    const totals = calcTotals(cart.items as any[], cart.discount || 0);
    sendSuccess(res, { ...cart.toObject(), ...totals });
  } catch (e: any) { sendError(res, e.message, 500); }
});

// POST /cart/items — add item with quantity, validate stock
router.post('/items', protect, async (req: any, res) => {
  try {
    const { product: productId, quantity = 1, selectedVariant } = req.body;
    const qty = Math.max(1, Number(quantity));

    const product = await Product.findById(productId);
    if (!product || product.status !== 'ACTIVE') {
      sendError(res, 'Product is not available'); return;
    }
    if (product.stock < qty) {
      sendError(res, `Only ${product.stock} unit(s) in stock`); return;
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) cart = await Cart.create({ user: req.user._id, items: [] });

    // Check existing item (same product + same variant)
    const existing = (cart.items as any[]).find(
      (i: any) => i.product.toString() === productId && i.selectedVariant === selectedVariant
    );

    if (existing) {
      const newQty = existing.quantity + qty;
      if (product.stock < newQty) {
        sendError(res, `Cannot add ${qty} more. Only ${product.stock - existing.quantity} unit(s) remaining`); return;
      }
      existing.quantity = newQty;
    } else {
      (cart.items as any[]).push({
        product: productId,
        store: product.store,
        quantity: qty,
        price: product.price,
        selectedVariant: selectedVariant || undefined,
      });
    }

    await cart.save();

    // Return populated cart
    const populated = await getPopulatedCart(req.user._id);
    const totals = calcTotals(populated!.items as any[], populated!.discount || 0);
    sendSuccess(res, { ...(populated!.toObject()), ...totals }, 'Added to cart');
  } catch (e: any) { sendError(res, e.message, 500); }
});

// PUT /cart/items/:itemId — update quantity
router.put('/items/:itemId', protect, async (req: any, res) => {
  try {
    const { quantity } = req.body;
    const qty = Math.max(1, Number(quantity));

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) { sendError(res, 'Cart not found', 404); return; }

    const item = (cart.items as any[]).find((i: any) => i._id.toString() === req.params.itemId);
    if (!item) { sendError(res, 'Item not found', 404); return; }

    // Validate stock
    const product = await Product.findById(item.product);
    if (product && product.stock < qty) {
      sendError(res, `Only ${product.stock} unit(s) available`); return;
    }

    item.quantity = qty;
    await cart.save();

    const populated = await getPopulatedCart(req.user._id);
    const totals = calcTotals(populated!.items as any[], populated!.discount || 0);
    sendSuccess(res, { ...(populated!.toObject()), ...totals });
  } catch (e: any) { sendError(res, e.message, 500); }
});

// DELETE /cart/items/:itemId
router.delete('/items/:itemId', protect, async (req: any, res) => {
  try {
    await Cart.findOneAndUpdate(
      { user: req.user._id },
      { $pull: { items: { _id: req.params.itemId } } }
    );
    const populated = await getPopulatedCart(req.user._id);
    const totals = calcTotals(populated?.items as any[] || [], populated?.discount || 0);
    sendSuccess(res, { ...(populated?.toObject() || { items: [] }), ...totals }, 'Item removed');
  } catch (e: any) { sendError(res, e.message, 500); }
});

// POST /cart/coupon — apply coupon code
router.post('/coupon', protect, async (req: any, res) => {
  try {
    const { code } = req.body;
    if (!code) { sendError(res, 'Coupon code required'); return; }

    const coupon = await Coupon.findOne({
      code: code.toUpperCase(),
      isActive: true,
      startDate: { $lte: new Date() },
      endDate: { $gte: new Date() },
    });

    if (!coupon) { sendError(res, 'Invalid or expired coupon'); return; }

    // Check usage limit
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      sendError(res, 'Coupon usage limit reached'); return;
    }

    // Check per-user limit
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) { sendError(res, 'Cart is empty'); return; }

    const items = cart.items as any[];
    const subtotal = items.reduce((sum, item) => sum + (item.price || 0) * item.quantity, 0);

    if (subtotal < coupon.minOrderValue) {
      sendError(res, `Minimum order value ₹${coupon.minOrderValue} required`); return;
    }

    // Calculate discount
    let discount = 0;
    if (coupon.discountType === 'PERCENTAGE') {
      discount = Math.round((subtotal * coupon.discountValue) / 100);
      if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
    } else if (coupon.discountType === 'FIXED') {
      discount = Math.min(coupon.discountValue, subtotal);
    } else if (coupon.discountType === 'FREE_SHIPPING') {
      discount = subtotal > 499 ? 0 : 49; // waive shipping
    }

    cart.coupon = code.toUpperCase();
    cart.discount = discount;
    await cart.save();

    const populated = await getPopulatedCart(req.user._id);
    const totals = calcTotals(populated!.items as any[], discount);
    sendSuccess(res, { ...(populated!.toObject()), ...totals, couponApplied: code.toUpperCase(), discount }, 'Coupon applied!');
  } catch (e: any) { sendError(res, e.message, 500); }
});

// DELETE /cart/coupon — remove coupon
router.delete('/coupon', protect, async (req: any, res) => {
  try {
    await Cart.findOneAndUpdate({ user: req.user._id }, { coupon: undefined, discount: 0 });
    const populated = await getPopulatedCart(req.user._id);
    const totals = calcTotals(populated!.items as any[], 0);
    sendSuccess(res, { ...(populated!.toObject()), ...totals }, 'Coupon removed');
  } catch (e: any) { sendError(res, e.message, 500); }
});

// DELETE /cart — clear cart
router.delete('/', protect, async (req: any, res) => {
  try {
    await Cart.findOneAndUpdate({ user: req.user._id }, { items: [], coupon: undefined, discount: 0 });
    sendSuccess(res, { items: [], subtotal: 0, total: 0, itemCount: 0 }, 'Cart cleared');
  } catch (e: any) { sendError(res, e.message, 500); }
});

export default router;

import { Router } from 'express';
import crypto from 'crypto';
import { protect } from '../middleware/auth';
import { sendSuccess, sendError, logActivity, createNotification } from '../utils/helpers';
import { Order, Wallet } from '../models/index';

const router = Router();

// ─── Razorpay singleton ─────────────────────────────────────────────────────
let _razorpay: any = null;

function getRazorpay() {
  const keyId     = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret || keyId.includes('XXXXXXX')) {
    throw new Error('RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be set in .env');
  }

  if (!_razorpay) {
    try {
      const Razorpay = require('razorpay');
      _razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    } catch {
      throw new Error('razorpay package not installed. Run: npm install razorpay');
    }
  }

  return _razorpay;
}

// ─── GET /api/payment/key ───────────────────────────────────────────────────
// Returns public key to frontend (no auth required so it works on page load)
router.get('/key', (_req, res) => {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const configured = !!keyId && !keyId.includes('XXXXXXX');
  sendSuccess(res, { keyId, configured });
});

// ─── POST /api/payment/create-order ─────────────────────────────────────────
// Step 1: Create a Razorpay order object (server-side)
router.post('/create-order', protect, async (req: any, res) => {
  try {
    const { amount, currency = 'INR', orderId, orderNumber } = req.body;

    if (!amount || Number(amount) < 1) {
      sendError(res, 'Amount must be at least ₹1'); return;
    }

    const razorpay = getRazorpay();

    const rzpOrder = await razorpay.orders.create({
      amount:   Math.round(Number(amount) * 100), // paise
      currency,
      receipt:  orderNumber || orderId || `rcpt_${Date.now()}`,
      notes: {
        userId:      req.user._id.toString(),
        userName:    req.user.name,
        internalId:  orderId || '',
      },
    });

    await logActivity(
      req.user._id.toString(), 'PAYMENT_INITIATED',
      `Razorpay order created for ₹${amount} (${rzpOrder.id})`,
      'info', 'Payment', rzpOrder.id
    );

    sendSuccess(res, {
      razorpayOrderId: rzpOrder.id,
      amount:          rzpOrder.amount,         // paise
      amountInRupees:  rzpOrder.amount / 100,
      currency:        rzpOrder.currency,
      keyId:           process.env.RAZORPAY_KEY_ID,
    }, 'Razorpay order created');

  } catch (e: any) {
    console.error('[Payment] create-order error:', e.message);
    sendError(res, e.message || 'Failed to create Razorpay order', 500);
  }
});

// ─── POST /api/payment/verify ────────────────────────────────────────────────
// Step 2: Verify HMAC signature after successful payment
router.post('/verify', protect, async (req: any, res) => {
  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature, orderId } = req.body;

    // Validate all fields present
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      sendError(res, 'razorpayOrderId, razorpayPaymentId, and razorpaySignature are all required');
      return;
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      sendError(res, 'RAZORPAY_KEY_SECRET not configured', 500); return;
    }

    // Compute expected signature
    const expectedSig = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    if (expectedSig !== razorpaySignature) {
      await logActivity(
        req.user._id.toString(), 'PAYMENT_SIGNATURE_MISMATCH',
        `Signature mismatch for Razorpay order ${razorpayOrderId}`,
        'error', 'Payment'
      );
      sendError(res, 'Payment signature verification failed. Do not proceed.', 400);
      return;
    }

    // Update internal order if provided
    if (orderId) {
      const order = await Order.findByIdAndUpdate(
        orderId,
        {
          paymentStatus:                    'PAID',
          status:                           'CONFIRMED',
          'paymentDetails.transactionId':   razorpayPaymentId,
          'paymentDetails.paidAt':          new Date(),
        },
        { new: true }
      );

      if (order) {
        await Promise.all([
          createNotification(
            req.user._id.toString(),
            '✅ Payment Successful',
            `₹${order.total?.toLocaleString()} confirmed for Order #${order.orderNumber}`,
            'payment',
            { orderId: order._id }
          ),
          logActivity(
            req.user._id.toString(), 'PAYMENT_SUCCESS',
            `Payment ₹${order.total} verified — Order #${order.orderNumber}`,
            'success', 'Order', order._id.toString(),
            { razorpayPaymentId, razorpayOrderId }
          ),
        ]);
      }
    }

    sendSuccess(res, {
      verified:          true,
      razorpayPaymentId,
      razorpayOrderId,
    }, 'Payment verified');

  } catch (e: any) {
    console.error('[Payment] verify error:', e.message);
    sendError(res, e.message || 'Payment verification failed', 500);
  }
});

// ─── POST /api/payment/wallet-pay ────────────────────────────────────────────
// Pay entirely from Bazaar wallet balance
router.post('/wallet-pay', protect, async (req: any, res) => {
  try {
    const { orderId, amount } = req.body;
    const numAmount = Number(amount);

    if (!orderId)        { sendError(res, 'orderId is required'); return; }
    if (numAmount < 1)   { sendError(res, 'Invalid amount'); return; }

    const wallet = await Wallet.findOne({ user: req.user._id });
    if (!wallet)           { sendError(res, 'Wallet not found', 404); return; }
    if (wallet.balance < numAmount) {
      sendError(res, `Insufficient wallet balance. Have ₹${wallet.balance}, need ₹${numAmount}`);
      return;
    }

    // Atomic deduction
    wallet.balance       -= numAmount;
    wallet.totalWithdrawn += numAmount;
    (wallet.transactions as any[]).push({
      type:        'DEBIT',
      amount:      numAmount,
      description: `Order payment — ID: ${orderId}`,
      reference:   orderId,
      status:      'COMPLETED',
      createdAt:   new Date(),
    });
    await wallet.save();

    // Confirm the order
    const order = await Order.findByIdAndUpdate(
      orderId,
      {
        paymentStatus:                    'PAID',
        status:                           'CONFIRMED',
        'paymentDetails.transactionId':   `WALLET_${Date.now()}`,
        'paymentDetails.paidAt':          new Date(),
      },
      { new: true }
    );

    if (!order) { sendError(res, 'Order not found', 404); return; }

    await Promise.all([
      createNotification(
        req.user._id.toString(),
        '💳 Wallet Payment Successful',
        `₹${numAmount} deducted from wallet for Order #${order.orderNumber}`,
        'payment'
      ),
      logActivity(
        req.user._id.toString(), 'WALLET_PAYMENT',
        `Wallet payment ₹${numAmount} for Order #${order.orderNumber}`,
        'success', 'Order', orderId
      ),
    ]);

    sendSuccess(res, {
      verified:   true,
      newBalance: wallet.balance,
      orderId:    order._id,
      orderNumber: order.orderNumber,
    }, 'Wallet payment successful');

  } catch (e: any) {
    console.error('[Payment] wallet-pay error:', e.message);
    sendError(res, e.message || 'Wallet payment failed', 500);
  }
});

// ─── POST /api/payment/cod-confirm ───────────────────────────────────────────
// Confirm a COD order (no payment needed, just log and confirm)
router.post('/cod-confirm', protect, async (req: any, res) => {
  try {
    const { orderId } = req.body;
    if (!orderId) { sendError(res, 'orderId required'); return; }

    const order = await Order.findByIdAndUpdate(
      orderId,
      { status: 'CONFIRMED', paymentStatus: 'PENDING' },
      { new: true }
    );
    if (!order) { sendError(res, 'Order not found', 404); return; }

    await Promise.all([
      createNotification(req.user._id.toString(), '📦 Order Confirmed', `Your COD Order #${order.orderNumber} is confirmed!`, 'order'),
      logActivity(req.user._id.toString(), 'COD_ORDER_PLACED', `COD Order #${order.orderNumber} placed`, 'success', 'Order', orderId),
    ]);

    sendSuccess(res, { orderId: order._id, orderNumber: order.orderNumber }, 'COD order confirmed');
  } catch (e: any) {
    sendError(res, e.message || 'Failed to confirm COD order', 500);
  }
});

export default router;

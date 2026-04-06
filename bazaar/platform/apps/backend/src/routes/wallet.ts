import { Router } from 'express';
import { Wallet } from '../models/index';
import { protect } from '../middleware/auth';
import { sendSuccess, sendError, getPagination } from '../utils/helpers';

const router = Router();

router.get('/', protect, async (req: any, res) => {
  try {
    let wallet = await Wallet.findOne({ user: req.user._id });
    if (!wallet) wallet = await Wallet.create({ user: req.user._id });
    sendSuccess(res, wallet);
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.get('/transactions', protect, async (req: any, res) => {
  try {
    const wallet = await Wallet.findOne({ user: req.user._id });
    const transactions = ([...(wallet?.transactions || [])]).sort((a: any, b: any) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    sendSuccess(res, { transactions });
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.post('/add', protect, async (req: any, res) => {
  try {
    const { amount, method } = req.body;
    if (!amount || Number(amount) < 1) { sendError(res, 'Invalid amount'); return; }
    const wallet = await Wallet.findOneAndUpdate(
      { user: req.user._id },
      {
        $inc: { balance: Number(amount), totalEarned: Number(amount) },
        $push: { transactions: { type: 'CREDIT', amount: Number(amount), description: `Money added via ${method || 'UPI'}`, status: 'COMPLETED', createdAt: new Date() } },
      },
      { new: true, upsert: true }
    );
    sendSuccess(res, wallet, 'Money added successfully');
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.post('/withdraw', protect, async (req: any, res) => {
  try {
    const { amount } = req.body;
    const numAmount = Number(amount);
    const wallet = await Wallet.findOne({ user: req.user._id });
    if (!wallet) { sendError(res, 'Wallet not found', 404); return; }
    if (wallet.balance < numAmount) { sendError(res, 'Insufficient balance'); return; }
    if (numAmount < 500) { sendError(res, 'Minimum withdrawal is ₹500'); return; }
    wallet.balance -= numAmount;
    wallet.totalWithdrawn += numAmount;
    (wallet.transactions as any[]).push({ type: 'DEBIT', amount: numAmount, description: 'Withdrawal request', status: 'PENDING', createdAt: new Date() });
    await wallet.save();
    sendSuccess(res, wallet, 'Withdrawal initiated');
  } catch (e: any) { sendError(res, e.message, 500); }
});

export default router;

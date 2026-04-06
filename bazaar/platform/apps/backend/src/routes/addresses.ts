import { Router } from 'express';
import mongoose from 'mongoose';
import { User } from '../models/index';
import { protect } from '../middleware/auth';
import { sendSuccess, sendError } from '../utils/helpers';

const router = Router();

router.get('/', protect, async (req: any, res) => {
  try {
    const user = await User.findById(req.user._id);
    sendSuccess(res, user?.addresses || []);
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.post('/', protect, async (req: any, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) { sendError(res, 'User not found', 404); return; }
    if (req.body.isDefault) {
      (user.addresses as any[]).forEach((a: any) => { a.isDefault = false; });
    }
    (user.addresses as any[]).push({ _id: new mongoose.Types.ObjectId(), ...req.body });
    await user.save();
    sendSuccess(res, user.addresses, 'Address added', 201);
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.put('/:id', protect, async (req: any, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) { sendError(res, 'User not found', 404); return; }
    const addr = (user.addresses as any[]).find((a: any) => a._id?.toString() === req.params.id);
    if (!addr) { sendError(res, 'Address not found', 404); return; }
    if (req.body.isDefault) {
      (user.addresses as any[]).forEach((a: any) => { a.isDefault = false; });
    }
    Object.assign(addr, req.body);
    await user.save();
    sendSuccess(res, user.addresses, 'Address updated');
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.delete('/:id', protect, async (req: any, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $pull: { addresses: { _id: req.params.id } } },
      { new: true }
    );
    sendSuccess(res, user?.addresses || [], 'Address deleted');
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.put('/:id/default', protect, async (req: any, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) { sendError(res, 'Not found', 404); return; }
    (user.addresses as any[]).forEach((a: any) => {
      a.isDefault = a._id?.toString() === req.params.id;
    });
    await user.save();
    sendSuccess(res, user.addresses, 'Default address set');
  } catch (e: any) { sendError(res, e.message, 500); }
});

export default router;

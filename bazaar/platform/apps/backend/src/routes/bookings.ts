import { Router } from 'express';
import { Booking, Store } from '../models/index';
import { protect, authorize } from '../middleware/auth';
import { sendSuccess, sendError, generateBookingNumber, createNotification, getPagination } from '../utils/helpers';

const router = Router();

router.get('/my', protect, async (req: any, res) => {
  try {
    const { skip, limit } = getPagination(req.query);
    const bookings = await Booking.find({ user: req.user._id }).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('store', 'name logo');
    sendSuccess(res, { bookings });
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.get('/seller', protect, authorize('SELLER', 'ADMIN', 'SUPER_ADMIN'), async (req: any, res) => {
  try {
    const store = await Store.findOne({ owner: req.user._id });
    if (!store) { sendError(res, 'Store not found', 404); return; }
    const { skip, limit } = getPagination(req.query);
    const { status } = req.query;
    const query: any = { store: store._id };
    if (status) query.status = status;
    const bookings = await Booking.find(query).sort({ scheduledDate: 1 }).skip(skip).limit(limit).populate('user', 'name phone email');
    sendSuccess(res, { bookings });
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.get('/:id', protect, async (req: any, res) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('user', 'name email phone').populate('store', 'name logo');
    if (!booking) { sendError(res, 'Booking not found', 404); return; }
    sendSuccess(res, booking);
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.post('/', protect, async (req: any, res) => {
  try {
    const booking = await Booking.create({
      ...req.body,
      user: req.user._id,
      bookingNumber: generateBookingNumber(),
      statusHistory: [{ status: 'PENDING', timestamp: new Date() }],
    });
    sendSuccess(res, booking, 'Booking created', 201);
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.put('/:id/status', protect, async (req: any, res) => {
  try {
    const { status, message } = req.body;
    const booking = await Booking.findByIdAndUpdate(req.params.id,
      { status, $push: { statusHistory: { status, timestamp: new Date(), message } } },
      { new: true }
    );
    if (!booking) { sendError(res, 'Not found', 404); return; }
    await createNotification(booking.user.toString(), `Booking ${status}`, `Your booking #${booking.bookingNumber} is ${status.toLowerCase()}`, 'order');
    sendSuccess(res, booking, 'Updated');
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.post('/:id/cancel', protect, async (req: any, res) => {
  try {
    const { reason } = req.body;
    const booking = await Booking.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { status: 'CANCELLED', $push: { statusHistory: { status: 'CANCELLED', timestamp: new Date(), message: reason } } },
      { new: true }
    );
    if (!booking) { sendError(res, 'Not found', 404); return; }
    sendSuccess(res, booking, 'Cancelled');
  } catch (e: any) { sendError(res, e.message, 500); }
});

export default router;

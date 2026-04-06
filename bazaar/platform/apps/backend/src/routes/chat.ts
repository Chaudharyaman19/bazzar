import { Router } from 'express';
import { Conversation, Message } from '../models/index';
import { protect } from '../middleware/auth';
import { sendSuccess, sendError } from '../utils/helpers';

const router = Router();

router.get('/conversations', protect, async (req: any, res) => {
  try {
    const convs = await Conversation.find({ participants: req.user._id })
      .sort({ updatedAt: -1 })
      .populate('participants', 'name avatar email')
      .populate({ path: 'lastMessage', select: 'content createdAt sender' });
    sendSuccess(res, { conversations: convs });
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.post('/conversations', protect, async (req: any, res) => {
  try {
    const { participantId, productId } = req.body;
    if (!participantId) { sendError(res, 'participantId is required'); return; }
    const existing = await Conversation.findOne({
      participants: { $all: [req.user._id, participantId], $size: 2 },
    });
    if (existing) { sendSuccess(res, existing); return; }
    const conv = await Conversation.create({
      participants: [req.user._id, participantId],
      product: productId,
    });
    const populated = await conv.populate('participants', 'name avatar email');
    sendSuccess(res, populated, 'Conversation created', 201);
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.get('/conversations/:id/messages', protect, async (req: any, res) => {
  try {
    const msgs = await Message.find({ conversation: req.params.id })
      .sort({ createdAt: 1 })
      .populate('sender', 'name avatar');
    await Message.updateMany(
      { conversation: req.params.id, readBy: { $ne: req.user._id } },
      { $addToSet: { readBy: req.user._id } }
    );
    sendSuccess(res, { messages: msgs });
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.post('/conversations/:id/messages', protect, async (req: any, res) => {
  try {
    const { content, type = 'text' } = req.body;
    if (!content) { sendError(res, 'content is required'); return; }
    const msg = await Message.create({
      conversation: req.params.id,
      sender: req.user._id,
      content, type,
      readBy: [req.user._id],
    });
    await Conversation.findByIdAndUpdate(req.params.id, {
      lastMessage: msg._id, updatedAt: new Date(),
    });
    const populated = await msg.populate('sender', 'name avatar');
    // emit via socket if available
    const io = req.app.get('io');
    if (io) io.to(req.params.id).emit('new_message', populated);
    sendSuccess(res, populated, 'Message sent', 201);
  } catch (e: any) { sendError(res, e.message, 500); }
});

router.put('/conversations/:id/read', protect, async (req: any, res) => {
  try {
    await Message.updateMany(
      { conversation: req.params.id, readBy: { $ne: req.user._id } },
      { $addToSet: { readBy: req.user._id } }
    );
    sendSuccess(res, null, 'Marked as read');
  } catch (e: any) { sendError(res, e.message, 500); }
});

export default router;

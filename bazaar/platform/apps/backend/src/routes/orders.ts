import { Router } from 'express';
import {
  createOrder, getMyOrders, getOrderById,
  getSellerOrders, getAllOrders, updateOrderStatus, cancelOrder,
} from '../controllers/orderController';
import { protect, authorize } from '../middleware/auth';

const router = Router();
router.post('/', protect, createOrder);
router.get('/my', protect, getMyOrders);
router.get('/seller', protect, authorize('SELLER', 'ADMIN', 'SUPER_ADMIN'), getSellerOrders);
router.get('/admin/all', protect, authorize('ADMIN', 'SUPER_ADMIN'), getAllOrders);
router.get('/:id', protect, getOrderById);
router.put('/:id/status', protect, authorize('SELLER', 'ADMIN', 'SUPER_ADMIN'), updateOrderStatus);
router.post('/:id/cancel', protect, cancelOrder);
export default router;

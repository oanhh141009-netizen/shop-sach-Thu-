const express = require('express');
const router = express.Router();

const {
  createOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus
} = require('../controllers/orderController');

const {
  verifyToken,
  requireAdmin
} = require('../middleware/authMiddleware');

// Khách đặt hàng
router.post('/', verifyToken, createOrder);

// Khách xem đơn của mình
router.get('/mine', verifyToken, getMyOrders);

// Admin xem tất cả đơn hàng
router.get('/admin/all', verifyToken, requireAdmin, getAllOrders);

// Admin cập nhật trạng thái đơn
router.put('/:id/status', verifyToken, requireAdmin, updateOrderStatus);

module.exports = router;
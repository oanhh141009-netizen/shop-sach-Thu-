
const express = require('express');
const router = express.Router();

const {
  getBooks,
  getBookById,
  createNewBook,
  updateBook,
  deleteBook,
  getFavorites,
  updateFavorites
} = require('../controllers/bookController');

const {
  verifyToken,
  requireAdmin
} = require('../middleware/authMiddleware');

// Khách hàng được xem danh sách sách
router.get('/', getBooks);

// API sách yêu thích
// Đặt trước /:id để tránh Express nhận nhầm user là ID sách
router.get('/user/:userId/favorites', verifyToken, getFavorites);
router.put('/user/:userId/favorites', verifyToken, updateFavorites);

// Xem chi tiết sách
router.get('/:id', getBookById);

// Chỉ ADMIN được thêm, sửa, xóa sách
router.post('/', verifyToken, requireAdmin, createNewBook);
router.put('/:id', verifyToken, requireAdmin, updateBook);
router.delete('/:id', verifyToken, requireAdmin, deleteBook);

module.exports = router;

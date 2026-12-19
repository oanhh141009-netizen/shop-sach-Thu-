
const express = require('express');
const router = express.Router();

const {
  getReviews,
  canReview,
  addReview,
  updateReview,
  deleteReview
} = require('../controllers/reviewController');

// Lấy danh sách đánh giá của một sách
router.get('/book/:bookId', getReviews);

// Kiểm tra người dùng có đủ điều kiện đánh giá không
router.get('/book/:bookId/can-review', canReview);

// Thêm đánh giá
router.post('/book/:bookId', addReview);

// Sửa đánh giá
router.put('/:reviewId', updateReview);

// Xóa đánh giá
router.delete('/:reviewId', deleteReview);

module.exports = router;

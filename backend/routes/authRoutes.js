const express = require('express');
const router = express.Router();

const {
  register,
  login,
  getMe,
  updateProfile
} = require('../controllers/authController');

const {
  verifyToken
} = require('../middleware/authMiddleware');

// Đăng ký
router.post('/register', register);

// Đăng nhập
router.post('/login', login);

// Lấy thông tin tài khoản hiện tại
router.get('/me', verifyToken, getMe);

// Cập nhật hồ sơ và ảnh đại diện
router.put('/profile', verifyToken, updateProfile);

module.exports = router;
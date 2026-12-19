
const express = require('express');
const router = express.Router();
const { getDB } = require('../config/database');
const { verifyToken } = require('../middleware/authMiddleware');

// Lấy hồ sơ tài khoản
router.get('/me', verifyToken, async (req, res) => {
  try {
    const db = getDB();

    const user = await db.collection('users').findOne(
      { _id: req.user._id },
      { projection: { passwordHash: 0 } }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy tài khoản!'
      });
    }

    res.json({
      success: true,
      data: {
        id: String(user._id),
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        role: user.role || 'customer',
        avatar: user.avatar || ''
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Lưu ảnh đại diện vào MongoDB
router.put('/me/avatar', verifyToken, async (req, res) => {
  try {
    const avatar = String(req.body.avatar || '');

    if (
      !avatar.startsWith('data:image/') ||
      avatar.length > 8 * 1024 * 1024
    ) {
      return res.status(400).json({
        success: false,
        message: 'Ảnh không hợp lệ hoặc quá lớn!'
      });
    }

    const db = getDB();

    const result = await db.collection('users').updateOne(
      { _id: req.user._id },
      {
        $set: {
          avatar,
          updatedAt: new Date()
        }
      }
    );

    if (!result.matchedCount) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy tài khoản!'
      });
    }

    res.json({
      success: true,
      message: 'Đã cập nhật ảnh đại diện!',
      data: { avatar }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;

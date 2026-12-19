
const jwt = require('jsonwebtoken');
const { ObjectId } = require('mongodb');
const { getDB } = require('../config/database');

// KIỂM TRA ĐÃ ĐĂNG NHẬP
async function verifyToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';

    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Vui lòng đăng nhập!'
      });
    }

    const token = authHeader.slice(7);

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    if (!ObjectId.isValid(decoded.userId)) {
      return res.status(401).json({
        success: false,
        message: 'Token không hợp lệ!'
      });
    }

    const db = getDB();

    const user = await db.collection('users').findOne({
      _id: new ObjectId(decoded.userId)
    });

    if (!user || user.status !== 'active') {
      return res.status(401).json({
        success: false,
        message: 'Tài khoản không tồn tại hoặc đã bị khóa!'
      });
    }

    req.user = user;

    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn!'
    });
  }
}

// CHỈ CHO ADMIN
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Bạn không có quyền thực hiện chức năng này!'
    });
  }

  next();
}

module.exports = {
  verifyToken,
  requireAdmin
};

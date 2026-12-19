const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const { getDB } = require('../config/database');
const { createUser, publicUser } = require('../models/User');

function createToken(user) {
  if (!process.env.JWT_SECRET) {
    throw new Error('Chua cau hinh JWT_SECRET trong .env');
  }

  return jwt.sign(
    {
      userId: String(user._id)
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d'
    }
  );
}

// ĐĂNG KÝ
async function register(req, res) {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const phone = String(req.body.phone || '').trim();
    const password = String(req.body.password || '');

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập họ tên, email và mật khẩu!'
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Email không hợp lệ!'
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu phải có ít nhất 8 ký tự!'
      });
    }

    const db = getDB();
    const users = db.collection('users');

    const existingUser = await users.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Email này đã được đăng ký!'
      });
    }

  
  const passwordHash = await bcrypt.hash(password, 12);
const user = createUser(
  { name, email, phone },
  passwordHash
);


    const result = await users.insertOne(user);
    user._id = result.insertedId;

    const token = createToken(user);

    return res.status(201).json({
      success: true,
      message: 'Đăng ký tài khoản thành công!',
      token,
      user: publicUser(user)
    });

  } catch (error) {
    console.error('Lỗi đăng ký:', error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Email này đã được đăng ký!'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Không thể đăng ký tài khoản!'
    });
  }
}

// ĐĂNG NHẬP
async function login(req, res) {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập email và mật khẩu!'
      });
    }

    const db = getDB();
    const user = await db.collection('users').findOne({ email });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Email hoặc mật khẩu không chính xác!'
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.passwordHash || ''
    );

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Email hoặc mật khẩu không chính xác!'
      });
    }

    if (user.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Tài khoản hiện không hoạt động!'
      });
    }

    const token = createToken(user);

    return res.json({
      success: true,
      message: 'Đăng nhập thành công!',
      token,
      user: publicUser(user)
    });

  } catch (error) {
    console.error('Lỗi đăng nhập:', error);

    return res.status(500).json({
      success: false,
      message: 'Không thể đăng nhập!'
    });
  }
}

// LẤY THÔNG TIN TÀI KHOẢN ĐANG ĐĂNG NHẬP
async function getMe(req, res) {
  try {
    const db = getDB();

    const user = await db.collection('users').findOne({
      _id: req.user._id
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy tài khoản!'
      });
    }

    return res.json({
      success: true,
      user: publicUser(user),
      data: publicUser(user)
    });

  } catch (error) {
    console.error('Lỗi lấy tài khoản:', error);

    return res.status(500).json({
      success: false,
      message: 'Không thể lấy thông tin tài khoản!'
    });
  }
}

// CẬP NHẬT THÔNG TIN VÀ ẢNH ĐẠI DIỆN
async function updateProfile(req, res) {
  try {
    const db = getDB();
    const users = db.collection('users');
    const update = {};

    if (req.body.name !== undefined) {
      const name = String(req.body.name || '').trim();
      if (!name) return res.status(400).json({ success: false, message: 'Họ tên không được để trống!' });
      update.name = name;
    }

    if (req.body.phone !== undefined) {
      const phone = String(req.body.phone || '').trim();
      if (!/^[0-9]{10,11}$/.test(phone)) return res.status(400).json({ success: false, message: 'Số điện thoại phải có 10 hoặc 11 chữ số!' });
      update.phone = phone;
    }

    if (req.body.email !== undefined) {
      const email = String(req.body.email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ success: false, message: 'Email không hợp lệ!' });
      const existing = await users.findOne({ email, _id: { $ne: req.user._id } });
      if (existing) return res.status(409).json({ success: false, message: 'Email này đã được tài khoản khác sử dụng!' });
      update.email = email;
    }

    if (req.body.avatar !== undefined) {
      const avatar = String(req.body.avatar || '');
      if (avatar && !avatar.startsWith('data:image/')) return res.status(400).json({ success: false, message: 'Ảnh đại diện không hợp lệ!' });
      if (avatar.length > 8 * 1024 * 1024) return res.status(413).json({ success: false, message: 'Ảnh quá lớn, hãy chọn ảnh khác (tối đa khoảng 6 MB)!' });
      update.avatar = avatar;
    }

    if (Object.keys(update).length === 0) return res.status(400).json({ success: false, message: 'Không có thông tin cần cập nhật!' });
    update.updatedAt = new Date();

    await users.updateOne({ _id: req.user._id }, { $set: update });
    const user = await users.findOne({ _id: req.user._id });
    if (!user) return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản!' });

    return res.json({ success: true, message: 'Cập nhật tài khoản thành công!', user: publicUser(user), data: publicUser(user) });
  } catch (error) {
    console.error('Lỗi cập nhật tài khoản:', error);
    if (error.code === 11000) return res.status(409).json({ success: false, message: 'Email này đã được sử dụng!' });
    return res.status(500).json({ success: false, message: 'Không thể cập nhật tài khoản!' });
  }
}

module.exports = {
  register,
  login,
  getMe,
  updateProfile
};
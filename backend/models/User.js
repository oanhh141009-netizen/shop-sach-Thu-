function createUser(data, passwordHash) {
  return {
    name: String(data.name || '').trim(),
    email: String(data.email || '').trim().toLowerCase(),
    phone: String(data.phone || '').trim(),

    // Chỉ lưu mật khẩu đã mã hóa
    passwordHash,

    // Người đăng ký luôn là khách hàng
    role: 'customer',
    status: 'active',

    createdAt: new Date(),
    updatedAt: new Date()
  };
}

function publicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    avatar: user.avatar || '',
    role: user.role,
    status: user.status
  };
}

module.exports = {
  createUser,
  publicUser
};

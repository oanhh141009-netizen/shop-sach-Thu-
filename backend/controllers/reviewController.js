
const { ObjectId } = require('mongodb');
const { getDB } = require('../config/database');

// Lấy danh sách đánh giá và thống kê sao
async function getReviews(req, res) {
  try {
    const db = getDB();
    const bookId = String(req.params.bookId);

    const reviews = await db.collection('reviews')
      .find({ bookId })
      .sort({ updatedAt: -1 })
      .toArray();

    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

    reviews.forEach(item => {
      const star = Number(item.rating);
      if (counts[star] !== undefined) counts[star]++;
    });

    const average = reviews.length
      ? reviews.reduce((sum, item) => sum + Number(item.rating), 0) / reviews.length
      : 0;

    res.json({
      success: true,
      reviews,
      average: Number(average.toFixed(1)),
      counts
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
}

// Kiểm tra khách có đơn hàng đã giao chứa sách này không
async function canReview(req, res) {
  try {
    const db = getDB();
    const { bookId } = req.params;
    const userId = String(req.query.userId || '');

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'Thiếu thông tin tài khoản.'
      });
    }

    const order = await db.collection('orders').findOne({
      userId,
      status: { $in: ['Đã giao', 'Đã giao thành công', 'delivered'] },
      'products.id': { $in: [bookId, ObjectId.isValid(bookId) ? new ObjectId(bookId) : null] }
    });

    const review = await db.collection('reviews').findOne({
      bookId,
      userId
    });

    res.json({
      success: true,
      canReview: !!order,
      review: review || null
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
}

// Thêm đánh giá
async function addReview(req, res) {
  try {
    const db = getDB();
    const bookId = String(req.params.bookId);
    const { userId, userName, rating, comment, images = [] } = req.body;

    if (!userId) {
      return res.status(400).json({ success: false, error: 'Vui lòng đăng nhập.' });
    }

    const star = Number(rating);

    if (!Number.isInteger(star) || star < 1 || star > 5) {
      return res.status(400).json({ success: false, error: 'Số sao phải từ 1 đến 5.' });
    }

    if (!String(comment || '').trim() && images.length === 0) {
      return res.status(400).json({ success: false, error: 'Vui lòng nhập nhận xét hoặc thêm ảnh.' });
    }

    if (!Array.isArray(images) || images.length > 5) {
      return res.status(400).json({ success: false, error: 'Chỉ được đăng tối đa 5 ảnh.' });
    }

    const order = await db.collection('orders').findOne({
      userId: String(userId),
      status: { $in: ['Đã giao', 'Đã giao thành công', 'delivered'] },
      'products.id': bookId
    });

    if (!order) {
      return res.status(403).json({
        success: false,
        error: 'Bạn chỉ được đánh giá sách đã mua và đã giao thành công.'
      });
    }

    const existing = await db.collection('reviews').findOne({
      bookId,
      userId: String(userId)
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        error: 'Bạn đã đánh giá sách này. Hãy chỉnh sửa đánh giá cũ.'
      });
    }

    const now = new Date();

    const review = {
      bookId,
      userId: String(userId),
      userName: String(userName || 'Khách hàng'),
      rating: star,
      comment: String(comment || '').trim(),
      images,
      createdAt: now,
      updatedAt: now
    };

    const result = await db.collection('reviews').insertOne(review);

    res.status(201).json({
      success: true,
      message: 'Đánh giá đã được lưu.',
      review: { ...review, _id: result.insertedId }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
}

// Sửa đánh giá của chính khách hàng
async function updateReview(req, res) {
  try {
    const db = getDB();
    const { reviewId } = req.params;
    const { userId, rating, comment, images = [] } = req.body;

    if (!ObjectId.isValid(reviewId)) {
      return res.status(400).json({ success: false, error: 'ID đánh giá không hợp lệ.' });
    }

    const star = Number(rating);

    if (!Number.isInteger(star) || star < 1 || star > 5) {
      return res.status(400).json({ success: false, error: 'Số sao phải từ 1 đến 5.' });
    }

    if (!Array.isArray(images) || images.length > 5) {
      return res.status(400).json({ success: false, error: 'Chỉ được đăng tối đa 5 ảnh.' });
    }

    const result = await db.collection('reviews').updateOne(
      { _id: new ObjectId(reviewId), userId: String(userId) },
      {
        $set: {
          rating: star,
          comment: String(comment || '').trim(),
          images,
          updatedAt: new Date()
        }
      }
    );

    if (!result.matchedCount) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy đánh giá của bạn.'
      });
    }

    res.json({ success: true, message: 'Đã cập nhật đánh giá.' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
}

// Xóa đánh giá của chính khách hàng
async function deleteReview(req, res) {
  try {
    const db = getDB();
    const { reviewId } = req.params;
    const userId = String(req.query.userId || '');

    if (!ObjectId.isValid(reviewId) || !userId) {
      return res.status(400).json({ success: false, error: 'Thông tin không hợp lệ.' });
    }

    const result = await db.collection('reviews').deleteOne({
      _id: new ObjectId(reviewId),
      userId
    });

    if (!result.deletedCount) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy đánh giá của bạn.'
      });
    }

    res.json({ success: true, message: 'Đã xóa đánh giá.' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
}

module.exports = {
  getReviews,
  canReview,
  addReview,
  updateReview,
  deleteReview
};

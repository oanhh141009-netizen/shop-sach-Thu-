
const { ObjectId } = require('mongodb');
const { getDB } = require('../config/database');
const { createBook } = require('../models/Book');

// Lấy danh sách sách
async function getBooks(req, res) {
  try {
    const db = getDB();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const keyword = String(req.query.keyword || '').trim();
    const categoryId = String(req.query.categoryId || '').trim();

    const filter = { isActive: true };

    if (keyword) {
      filter.$or = [
        { title: { $regex: escapeRegex(keyword), $options: 'i' } },
        { author: { $regex: escapeRegex(keyword), $options: 'i' } }
      ];
    }

    if (categoryId) filter.categoryId = categoryId;

    const total = await db.collection('books').countDocuments(filter);

    const books = await db.collection('books')
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();

    res.json({
      success: true,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      data: books
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

// Xem chi tiết sách
async function getBookById(req, res) {
  try {
    if (!ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'ID sách không hợp lệ!'
      });
    }

    const db = getDB();

    const book = await db.collection('books').findOne({
      _id: new ObjectId(req.params.id),
      isActive: true
    });

    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy sách!'
      });
    }

    res.json({
      success: true,
      data: book
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

// Thêm sách
async function createNewBook(req, res) {
  try {
    const db = getDB();
    const data = req.body;

    if (
      !data.title ||
      !String(data.title).trim() ||
      !data.author ||
      !String(data.author).trim() ||
      data.price === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập tên sách, tác giả và giá sách!'
      });
    }

    const price = Number(data.price);
    const salePrice = Number(data.salePrice ?? data.price);
    const stock = Number(data.stock ?? 0);

    if (
      !Number.isFinite(price) ||
      price <= 0 ||
      !Number.isFinite(salePrice) ||
      salePrice < 0 ||
      salePrice > price ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Giá hoặc số lượng sách không hợp lệ!'
      });
    }

    const book = createBook({
      ...data,
      title: String(data.title).trim(),
      author: String(data.author).trim(),
      price,
      salePrice,
      stock
    });

    const result = await db.collection('books').insertOne(book);

    res.status(201).json({
      success: true,
      message: 'Thêm sách thành công!',
      data: {
        ...book,
        _id: result.insertedId
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

// Cập nhật sách
async function updateBook(req, res) {
  try {
    const db = getDB();
    const id = req.params.id;
    const data = req.body;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID sách không hợp lệ!'
      });
    }

    const updates = {};

    const allowedFields = [
      'title',
      'author',
      'publisher',
      'isbn',
      'description',
      'categoryId',
      'images',
      'isFeatured',
      'isActive'
    ];

    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        updates[field] = data[field];
      }
    }

    if (data.price !== undefined) {
      updates.price = Number(data.price);
    }

    if (data.salePrice !== undefined) {
      updates.salePrice = Number(data.salePrice);
    }

    if (data.stock !== undefined) {
      updates.stock = Number(data.stock);
    }

    if (
      (updates.price !== undefined &&
        (!Number.isFinite(updates.price) || updates.price <= 0)) ||
      (updates.salePrice !== undefined &&
        (!Number.isFinite(updates.salePrice) || updates.salePrice < 0)) ||
      (updates.stock !== undefined &&
        (!Number.isInteger(updates.stock) || updates.stock < 0))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Thông tin giá hoặc số lượng không hợp lệ!'
      });
    }

    if (updates.title !== undefined) {
      updates.title = String(updates.title).trim();

      if (!updates.title) {
        return res.status(400).json({
          success: false,
          message: 'Tên sách không được để trống!'
        });
      }
    }

    if (updates.author !== undefined) {
      updates.author = String(updates.author).trim();

      if (!updates.author) {
        return res.status(400).json({
          success: false,
          message: 'Tên tác giả không được để trống!'
        });
      }
    }

    updates.updatedAt = new Date();

    const result = await db.collection('books').updateOne(
      { _id: new ObjectId(id) },
      { $set: updates }
    );

    if (!result.matchedCount) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy sách!'
      });
    }

    res.json({
      success: true,
      message: 'Cập nhật sách thành công!'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

// Xóa mềm sách
async function deleteBook(req, res) {
  try {
    const id = req.params.id;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID sách không hợp lệ!'
      });
    }

    const db = getDB();

    const result = await db.collection('books').updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          isActive: false,
          updatedAt: new Date()
        }
      }
    );

    if (!result.matchedCount) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy sách!'
      });
    }

    res.json({
      success: true,
      message: 'Xóa sách thành công!'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

// Tránh lỗi biểu thức tìm kiếm
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Kiểm tra tài khoản đang đăng nhập
function checkFavoriteUser(req, res) {
  const userId = String(req.params.userId || '').trim();

  if (!userId) {
    res.status(400).json({
      success: false,
      message: 'Thiếu userId!'
    });
    return null;
  }

  if (!req.user || String(req.user._id) !== userId) {
    res.status(403).json({
      success: false,
      message: 'Bạn không có quyền thao tác danh sách yêu thích của tài khoản này!'
    });
    return null;
  }

  return userId;
}

// Lấy danh sách sách yêu thích
async function getFavorites(req, res) {
  try {
    const userId = checkFavoriteUser(req, res);

    if (!userId) return;

    const db = getDB();

    const doc = await db.collection('favorites').findOne({
      userId
    });

    return res.status(200).json({
      success: true,
      data: doc?.bookIds || []
    });
  } catch (error) {
    console.error('Lỗi getFavorites:', error);

    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

// Lưu danh sách sách yêu thích
async function updateFavorites(req, res) {
  try {
    const userId = checkFavoriteUser(req, res);

    if (!userId) return;

    const bookIds = Array.isArray(req.body.bookIds)
      ? [...new Set(req.body.bookIds.map(String))]
      : null;

    if (!bookIds) {
      return res.status(400).json({
        success: false,
        message: 'Dữ liệu yêu thích không hợp lệ!'
      });
    }

    const db = getDB();

    await db.collection('favorites').updateOne(
      { userId },
      {
        $set: {
          userId,
          bookIds,
          updatedAt: new Date()
        },
        $setOnInsert: {
          createdAt: new Date()
        }
      },
      { upsert: true }
    );

    return res.status(200).json({
      success: true,
      message: 'Đã lưu sách yêu thích!',
      data: bookIds
    });
  } catch (error) {
    console.error('Lỗi updateFavorites:', error);

    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

// Lấy đánh giá sách
async function getReviews(req, res) {
  try {
    const db = getDB();
    const bookId = String(req.params.id);

    const data = await db.collection('reviews')
      .find({
        bookId,
        isActive: { $ne: false }
      })
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();

    res.json({
      success: true,
      data
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

// Thêm đánh giá sách
async function addReview(req, res) {
  try {
    const db = getDB();
    const bookId = String(req.params.id);
    const userId = String(req.body.userId || '').trim();
    const userName = String(req.body.userName || 'Khách hàng').trim();
    const content = String(req.body.content || '').trim();
    const rating = Number(req.body.rating || 5);

    if (
      !content ||
      content.length > 2000 ||
      !userId ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập nhận xét, đăng nhập và chọn số sao từ 1 đến 5!'
      });
    }

    const book = await db.collection('books').findOne({
      $or: [
        { seedId: bookId },
        {
          _id: ObjectId.isValid(bookId)
            ? new ObjectId(bookId)
            : null
        }
      ],
      isActive: true
    });

    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy sách!'
      });
    }

    const review = {
      bookId,
      userId,
      userName,
      content,
      rating,
      createdAt: new Date(),
      isActive: true
    };

    const result = await db.collection('reviews').insertOne(review);

    const stats = await db.collection('reviews').aggregate([
      {
        $match: {
          bookId,
          isActive: { $ne: false }
        }
      },
      {
        $group: {
          _id: null,
          average: { $avg: '$rating' },
          count: { $sum: 1 }
        }
      }
    ]).toArray();

    await db.collection('books').updateOne(
      { _id: book._id },
      {
        $set: {
          rating: Number((stats[0]?.average || 0).toFixed(1)),
          reviewCount: stats[0]?.count || 0,
          updatedAt: new Date()
        }
      }
    );

    res.status(201).json({
      success: true,
      message: 'Đã gửi đánh giá!',
      data: {
        ...review,
        _id: result.insertedId
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

// Lấy câu hỏi về sách
async function getQuestions(req, res) {
  try {
    const db = getDB();

    const data = await db.collection('questions')
      .find({
        bookId: String(req.params.id),
        isActive: { $ne: false }
      })
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();

    res.json({
      success: true,
      data
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

// Thêm câu hỏi về sách
async function addQuestion(req, res) {
  try {
    const db = getDB();
    const bookId = String(req.params.id);
    const userId = String(req.body.userId || '').trim();
    const userName = String(req.body.userName || 'Khách hàng').trim();
    const content = String(req.body.content || '').trim();

    if (!content || content.length > 1500 || !userId) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng đăng nhập và nhập câu hỏi hợp lệ!'
      });
    }

    const question = {
      bookId,
      userId,
      userName,
      content,
      answer: '',
      createdAt: new Date(),
      isActive: true
    };

    const result = await db.collection('questions').insertOne(question);

    res.status(201).json({
      success: true,
      message: 'Đã gửi câu hỏi!',
      data: {
        ...question,
        _id: result.insertedId
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

module.exports = {
  getBooks,
  getBookById,
  createNewBook,
  updateBook,
  deleteBook,
  getFavorites,
  updateFavorites,
  getReviews,
  addReview,
  getQuestions,
  addQuestion
};

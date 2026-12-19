
const { getDB } = require('../config/database');
const { ObjectId } = require('mongodb');

// LẤY DANH SÁCH CÂU HỎI THEO SÁCH
async function getQuestions(req, res) {
  try {
    const db = getDB();
    const bookId = String(req.params.bookId);

    const questions = await db.collection('questions')
      .find({ bookId })
      .sort({ createdAt: -1 })
      .toArray();

    return res.json({
      success: true,
      questions
    });
  } catch (error) {
    console.error('Lỗi lấy câu hỏi:', error);

    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

// THÊM CÂU HỎI
async function addQuestion(req, res) {
  try {
    const db = getDB();
    const bookId = String(req.params.bookId);

    const { userId, userName, content } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'Vui lòng đăng nhập.'
      });
    }

    if (!String(content || '').trim()) {
      return res.status(400).json({
        success: false,
        error: 'Vui lòng nhập nội dung câu hỏi.'
      });
    }

    const question = {
      bookId,
      userId: String(userId),
      userName: userName || 'Khách hàng',
      content: String(content).trim(),
      answer: '',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const result = await db.collection('questions').insertOne(question);

    return res.status(201).json({
      success: true,
      message: 'Đã gửi câu hỏi thành công.',
      question: {
        ...question,
        _id: result.insertedId
      }
    });

  } catch (error) {
    console.error('Lỗi thêm câu hỏi:', error);

    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

// ADMIN TRẢ LỜI CÂU HỎI
async function answerQuestion(req, res) {
  try {
    const db = getDB();
    const { questionId } = req.params;
    const { answer } = req.body;

    if (!ObjectId.isValid(questionId)) {
      return res.status(400).json({
        success: false,
        error: 'Mã câu hỏi không hợp lệ.'
      });
    }

    if (!String(answer || '').trim()) {
      return res.status(400).json({
        success: false,
        error: 'Vui lòng nhập nội dung trả lời.'
      });
    }

    const result = await db.collection('questions').updateOne(
      { _id: new ObjectId(questionId) },
      {
        $set: {
          answer: String(answer).trim(),
          updatedAt: new Date()
        }
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy câu hỏi.'
      });
    }

    return res.json({
      success: true,
      message: 'Đã trả lời câu hỏi.'
    });

  } catch (error) {
    console.error('Lỗi trả lời câu hỏi:', error);

    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

module.exports = {
  getQuestions,
  addQuestion,
  answerQuestion
};

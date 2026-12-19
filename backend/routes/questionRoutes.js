
const express = require('express');
const router = express.Router();

const {
  getQuestions,
  addQuestion,
  answerQuestion
} = require('../controllers/questionController');

const {
  verifyToken,
  requireAdmin
} = require('../middleware/authMiddleware');

// Lấy câu hỏi của một cuốn sách
router.get('/book/:bookId', getQuestions);

// Gửi câu hỏi
router.post('/book/:bookId', addQuestion);

// Admin trả lời câu hỏi
router.put(
  '/:questionId/answer',
  verifyToken,
  requireAdmin,
  answerQuestion
);

module.exports = router;

const express = require('express');
const router = express.Router();

const { verifyToken } = require('../middleware/authMiddleware');
const cartController = require('../controllers/cartController');

router.get('/', verifyToken, cartController.getCart);
router.put('/', verifyToken, cartController.saveCart);

module.exports = router;
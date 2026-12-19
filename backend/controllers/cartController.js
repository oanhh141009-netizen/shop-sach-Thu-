const { getDB } = require('../config/database');

async function getCart(req, res) {
  try {
    const db = getDB();
    const cart = await db.collection('carts').findOne({
      userId: String(req.user._id)
    });

    res.json({
      success: true,
      data: cart?.items || []
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function saveCart(req, res) {
  try {
    const db = getDB();
    const items = Array.isArray(req.body.items) ? req.body.items : [];

    await db.collection('carts').updateOne(
      { userId: String(req.user._id) },
      {
        $set: {
          items,
          updatedAt: new Date()
        },
        $setOnInsert: {
          createdAt: new Date()
        }
      },
      { upsert: true }
    );

    res.json({
      success: true,
      message: 'Đã lưu giỏ hàng!',
      data: items
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = { getCart, saveCart };

const { ObjectId } = require('mongodb');
const { getDB } = require('../config/database');

// HOÀN LẠI KHO NẾU TẠO ĐƠN THẤT BẠI
async function restoreStock(db, reserved) {
  if (!reserved.length) return;

  for (const item of reserved) {
    try {
      await db.collection('books').updateOne(
        { _id: item.bookId },
        { $inc: { stock: item.quantity } }
      );
    } catch (error) {
      console.error('Lỗi hoàn lại tồn kho:', error);
    }
  }

  reserved.length = 0;
}

// TẠO ĐƠN HÀNG
async function createOrder(req, res) {
  const db = getDB();
  const reserved = [];

  try {
    const userId = req.user._id;

    const {
      products,
      customerName,
      customerPhone,
      customerAddress,
      customerNote,
      paymentMethod
    } = req.body;

    if (!Array.isArray(products) || products.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Giỏ hàng đang trống!'
      });
    }

    if (
      !String(customerName || '').trim() ||
      !String(customerPhone || '').trim() ||
      !String(customerAddress || '').trim() ||
      !String(paymentMethod || '').trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ thông tin nhận hàng!'
      });
    }

    const groupedProducts = new Map();

    for (const item of products) {
      const productId = String(item.id || item._id || '').trim();
      const quantity = Number(item.quantity);

      if (
        !productId ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1
      ) {
        return res.status(400).json({
          success: false,
          message: 'Thông tin sản phẩm không hợp lệ!'
        });
      }

      const newQuantity =
        (groupedProducts.get(productId) || 0) + quantity;

      if (!Number.isSafeInteger(newQuantity)) {
        return res.status(400).json({
          success: false,
          message: 'Số lượng sản phẩm không hợp lệ!'
        });
      }

      groupedProducts.set(productId, newQuantity);
    }

    const orderProducts = [];
    let total = 0;

    for (const [productId, quantity] of groupedProducts) {
      const conditions = [{ seedId: productId }];

      if (ObjectId.isValid(productId)) {
        conditions.push({
          _id: new ObjectId(productId)
        });
      }

      const book = await db.collection('books').findOne({
        $or: conditions,
        isActive: true
      });

      if (!book) {
        await restoreStock(db, reserved);
        return res.status(404).json({
          success: false,
          message: `Không tìm thấy sách: ${productId}`
        });
      }

      const price = Number(book.salePrice ?? book.price);
      const stock = Number(book.stock);

      if (!Number.isFinite(price) || price < 0) {
        await restoreStock(db, reserved);
        return res.status(400).json({
          success: false,
          message: `Giá sách "${book.title}" không hợp lệ!`
        });
      }

      if (!Number.isInteger(stock) || stock < quantity) {
        await restoreStock(db, reserved);
        return res.status(400).json({
          success: false,
          message: `Sách "${book.title}" không đủ số lượng trong kho!`
        });
      }

      const stockResult = await db.collection('books').updateOne(
        {
          _id: book._id,
          isActive: true,
          stock: { $gte: quantity }
        },
        {
          $inc: { stock: -quantity },
          $set: { updatedAt: new Date() }
        }
      );

      if (!stockResult.modifiedCount) {
        await restoreStock(db, reserved);
        return res.status(400).json({
          success: false,
          message: `Sách "${book.title}" vừa hết hoặc không đủ hàng!`
        });
      }

      reserved.push({
        bookId: book._id,
        quantity
      });

      orderProducts.push({
        bookId: String(book._id),
        title: book.title,
        author: book.author,
        image: book.images?.[0] || '',
        price,
        quantity
      });

      total += price * quantity;
    }

    if (!Number.isFinite(total)) {
      await restoreStock(db, reserved);
      return res.status(400).json({
        success: false,
        message: 'Tổng tiền đơn hàng không hợp lệ!'
      });
    }

    const shippingFee = total >= 150000 ? 0 : 15000;

    const order = {
      userId,
      products: orderProducts,
      customerName: String(customerName).trim(),
      customerPhone: String(customerPhone).trim(),
      customerAddress: String(customerAddress).trim(),
      customerNote: String(customerNote || '').trim(),
      paymentMethod: String(paymentMethod).trim(),
      total: total + shippingFee,
      shippingFee,
      status: 'Chờ xác nhận',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const result = await db.collection('orders').insertOne(order);

    reserved.length = 0;

    return res.status(201).json({
      success: true,
      message: 'Đặt hàng thành công!',
      data: {
        ...order,
        _id: result.insertedId
      }
    });

  } catch (error) {
    console.error('Lỗi tạo đơn hàng:', error);
    await restoreStock(db, reserved);

    return res.status(500).json({
      success: false,
      message: 'Không thể tạo đơn hàng!'
    });
  }
}

// KHÁCH XEM ĐƠN HÀNG CỦA MÌNH
async function getMyOrders(req, res) {
  try {
    const db = getDB();

    const orders = await db.collection('orders')
      .find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .toArray();

    return res.json({
      success: true,
      data: orders
    });

  } catch (error) {
    console.error('Lỗi lấy đơn hàng:', error);

    return res.status(500).json({
      success: false,
      message: 'Không thể lấy danh sách đơn hàng!'
    });
  }
}

// ADMIN XEM TẤT CẢ ĐƠN HÀNG
async function getAllOrders(req, res) {
  try {
    const db = getDB();

    const orders = await db.collection('orders')
      .find({})
      .sort({ createdAt: -1 })
      .toArray();

    return res.json({
      success: true,
      data: orders
    });

  } catch (error) {
    console.error('Lỗi Admin lấy đơn hàng:', error);

    return res.status(500).json({
      success: false,
      message: 'Không thể lấy danh sách đơn hàng!'
    });
  }
}

// ADMIN CẬP NHẬT TRẠNG THÁI ĐƠN HÀNG
async function updateOrderStatus(req, res) {
  try {
    const db = getDB();
    const orderId = req.params.id;

    const allowedStatuses = [
      'Chờ xác nhận',
      'Đang xử lý',
      'Đang giao',
      'Đã giao',
      'Đã hủy'
    ];

    const status = String(req.body.status || '').trim();

    if (!ObjectId.isValid(orderId)) {
      return res.status(400).json({
        success: false,
        message: 'ID đơn hàng không hợp lệ!'
      });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Trạng thái đơn hàng không hợp lệ!'
      });
    }

    const orderCollection = db.collection('orders');
    const id = new ObjectId(orderId);

    const order = await orderCollection.findOne({ _id: id });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng!'
      });
    }

    if (order.status === 'Đã hủy') {
      return res.status(400).json({
        success: false,
        message: 'Đơn hàng đã hủy, không thể cập nhật!'
      });
    }

    if (order.status === 'Đã giao' && status === 'Đã hủy') {
      return res.status(400).json({
        success: false,
        message: 'Đơn hàng đã giao, không thể hủy!'
      });
    }

    const result = await orderCollection.updateOne(
      {
        _id: id,
        status: { $ne: 'Đã hủy' }
      },
      {
        $set: {
          status,
          updatedAt: new Date()
        }
      }
    );

    if (!result.modifiedCount) {
      return res.status(409).json({
        success: false,
        message: 'Đơn hàng vừa được thay đổi, vui lòng tải lại!'
      });
    }

    // HỦY ĐƠN THÌ HOÀN LẠI SỐ LƯỢNG SÁCH
    if (status === 'Đã hủy') {
      for (const item of order.products || []) {
        if (!ObjectId.isValid(String(item.bookId))) continue;

        await db.collection('books').updateOne(
          { _id: new ObjectId(item.bookId) },
          {
            $inc: {
              stock: Number(item.quantity) || 0
            },
            $set: {
              updatedAt: new Date()
            }
          }
        );
      }
    }

    return res.json({
      success: true,
      message: 'Cập nhật trạng thái đơn hàng thành công!'
    });

  } catch (error) {
    console.error('Lỗi cập nhật đơn hàng:', error);

    return res.status(500).json({
      success: false,
      message: 'Không thể cập nhật trạng thái đơn hàng!'
    });
  }
}

module.exports = {
  createOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus
};

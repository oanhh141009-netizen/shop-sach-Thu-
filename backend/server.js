
require('dotenv').config();

const express = require('express');
const cors = require('cors');

const { connectDB, getDB } = require('./config/database');
const initDatabase = require('./config/initDatabase');
const ensureBookFeatures = require('./config/ensureBookFeatures');
const orderRoutes = require('./routes/orderRoutes');
const bookRoutes = require('./routes/bookRoutes');
const authRoutes = require('./routes/authRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const questionRoutes = require('./routes/questionRoutes');

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/api/orders', orderRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/questions', questionRoutes);

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'THU UYEN API dang hoat dong!'
  });
});

app.get('/api/test-db', async (req, res) => {
  try {
    const db = getDB();
    const collections = await db.listCollections().toArray();

    res.json({
      success: true,
      database: 'SachShop',
      collections: collections.map(item => item.name)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    await connectDB();
    await initDatabase();
    await ensureBookFeatures();

    await getDB()
      .collection('users')
      .createIndex({ email: 1 }, { unique: true });

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server dang chay tai http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Khong the khoi dong server:', error);
    process.exit(1);
  }
}

startServer();

const { getDB } = require('./database');

// Tạo các collection cần thiết
async function ensureBookFeatures() {
  const db = getDB();

  const required = [
    'favorites',
    'reviews',
    'questions'
  ];

  const existing = await db
    .listCollections({}, { nameOnly: true })
    .toArray();

  const names = new Set(existing.map(item => item.name));

  for (const name of required) {
    if (!names.has(name)) {
      await db.createCollection(name);
    }
  }

  // Tạo index để tìm kiếm nhanh hơn
  await db.collection('favorites').createIndex(
    { userId: 1 },
    { unique: true }
  );

  await db.collection('reviews').createIndex({
    bookId: 1,
    createdAt: -1
  });

  await db.collection('questions').createIndex({
    bookId: 1,
    createdAt: -1
  });

  console.log('Da tao cac collection favorites, reviews, questions!');
}

module.exports = ensureBookFeatures;
const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const { MongoClient } = require('mongodb');

const client = new MongoClient(process.env.MONGO_URI);

let db;

async function connectDB() {
  try {
    await client.connect();

    db = client.db('SachShop');

    await db.command({ ping: 1 });

    console.log('Da ket noi MongoDB thanh cong!');

    return db;
  } catch (error) {
    console.error('Loi ket noi MongoDB:', error.message);
    throw error;
  }
}

function getDB() {
  if (!db) {
    throw new Error('Database chua duoc ket noi!');
  }

  return db;
}

module.exports = {
  connectDB,
  getDB
};


require('dotenv').config();

const { MongoClient } = require('mongodb');

async function testConnection() {
  const client = new MongoClient(process.env.MONGO_URI);

  try {
    await client.connect();

    await client.db('admin').command({ ping: 1 });

    console.log('KET NOI MONGODB THANH CONG!');
  } catch (error) {
    console.error('KET NOI THAT BAI:', error.message);
  } finally {
    await client.close();
  }
}

testConnection();

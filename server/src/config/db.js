const mongoose = require('mongoose');
const config = require('./index');

const connectDB = async () => {
  mongoose.set('strictQuery', true);
  // MONGO_URI must come from the environment (Atlas in production, local
  // mongod in development). No hardcoded connection string.
  const uri = process.env.MONGO_URI || (config.env === 'production' ? null : config.mongoUri);
  if (!uri) {
    throw new Error('MONGO_URI environment variable is required (e.g. mongodb+srv://user:pass@cluster.mongodb.net/eventsphere)');
  }
  const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log(`MongoDB connected: ${conn.connection.host}`);
  return conn;
};

module.exports = connectDB;

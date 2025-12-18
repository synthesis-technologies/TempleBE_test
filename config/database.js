const mongoose = require('mongoose');
const config = require('./index');

const connectDB = async () => {
  try {
    const mongoURI = config.NODE_ENV === 'test' ? config.MONGODB_TEST_URI : config.MONGODB_URI;
    
    const conn = await mongoose.connect(mongoURI);

    console.log(`MongoDB Connected: ${conn.connection.host}`);
    
    // Handle connection events
    mongoose.connection.on('error', (err) => {
      console.error('MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.log('MongoDB disconnected');
    });

    // Graceful shutdown
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      console.log('MongoDB connection closed through app termination');
      process.exit(0);
    });

  } catch (error) {
    console.error('Error connecting to MongoDB:', error.message);
    console.log('\nTroubleshooting:');
    console.log('1. Make sure MongoDB is running locally or check your MongoDB Atlas connection');
    console.log('2. Verify your MONGODB_URI in the .env file');
    console.log('3. For local MongoDB, use: mongodb://localhost:27017/temple_directory');
    console.log('4. For MongoDB Atlas, make sure your IP is whitelisted');
    process.exit(1);
  }
};

module.exports = connectDB;

// Script to clear all guides from the database
const mongoose = require('mongoose');
const Guide = require('./models/Guide');
const config = require('./config');

async function clearAllGuides() {
  try {
    // Connect to MongoDB
    await mongoose.connect(config.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Count existing guides
    const count = await Guide.countDocuments();
    console.log(`Found ${count} guides in database`);

    if (count > 0) {
      // Delete all guides
      const result = await Guide.deleteMany({});
      console.log(`Deleted ${result.deletedCount} guides`);
    } else {
      console.log('No guides to delete');
    }

    console.log('Database cleared successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error clearing guides:', error);
    process.exit(1);
  }
}

clearGuides();

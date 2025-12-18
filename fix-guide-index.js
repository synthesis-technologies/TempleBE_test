// Script to fix the Guide model unique index issue
const mongoose = require('mongoose');
const config = require('./config');

async function fixGuideIndex() {
  try {
    // Connect to MongoDB
    await mongoose.connect(config.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Get the Guide collection
    const db = mongoose.connection.db;
    const guidesCollection = db.collection('guides');

    // Drop the existing unique index on user_id
    try {
      await guidesCollection.dropIndex('user_id_1');
      console.log('Dropped user_id unique index successfully');
    } catch (error) {
      if (error.code === 27) {
        console.log('Index user_id_1 does not exist, continuing...');
      } else {
        console.error('Error dropping index:', error);
      }
    }

    // Create a new sparse index that allows multiple null values
    await guidesCollection.createIndex(
      { user_id: 1 }, 
      { 
        unique: true, 
        sparse: true,
        name: 'user_id_sparse_unique'
      }
    );
    console.log('Created new sparse unique index on user_id');

    console.log('Index fix completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error fixing index:', error);
    process.exit(1);
  }
}

fixGuideIndex();

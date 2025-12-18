// Script to check existing guides in the database
const mongoose = require('mongoose');
const Guide = require('./models/Guide');
const config = require('./config');

async function checkExistingGuides() {
  try {
    // Connect to MongoDB
    await mongoose.connect(config.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Get all guides
    const guides = await Guide.find({});
    console.log(`Found ${guides.length} guides in database:`);
    
    guides.forEach((guide, index) => {
      console.log(`${index + 1}. ID: ${guide._id}`);
      console.log(`   Email: ${guide.email}`);
      console.log(`   Phone: ${guide.phone}`);
      console.log(`   Name: ${guide.fullName}`);
      console.log(`   User ID: ${guide.user_id}`);
      console.log('   ---');
    });

    // Check for specific email/phone combinations
    const testEmail = 'rajesh@example.com';
    const testPhone = '9875362410';
    
    console.log(`\nChecking for guides with email: ${testEmail} and phone: ${testPhone}`);
    const existingGuide = await Guide.findOne({
      email: testEmail,
      phone: testPhone
    });
    
    if (existingGuide) {
      console.log('Found existing guide:', existingGuide._id);
    } else {
      console.log('No existing guide found with this combination');
    }

    process.exit(0);
  } catch (error) {
    console.error('Error checking guides:', error);
    process.exit(1);
  }
}

checkExistingGuides();

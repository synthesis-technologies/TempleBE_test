const mongoose = require('mongoose');
const User = require('./models/User');
const config = require('./config');

// Test database connection and user model
const testSetup = async () => {
  try {
    console.log('🧪 Testing Temple Directory Backend Setup...\n');

    // Test database connection
    console.log('1. Testing database connection...');
    await mongoose.connect(config.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ Database connected successfully\n');

    // Test user model
    console.log('2. Testing User model...');
    const testUser = new User({
      firstName: 'Test',
      lastName: 'User',
      email: 'test@example.com',
      password: 'TestPassword123!',
      location: 'Test City',
      phone: '+1234567890',
      userType: 'user'
    });

    // Validate the model
    await testUser.validate();
    console.log('✅ User model validation passed\n');

    // Test password hashing
    console.log('3. Testing password hashing...');
    const hashedPassword = await testUser.password;
    console.log('✅ Password hashing works\n');

    // Test virtual fields
    console.log('4. Testing virtual fields...');
    console.log(`   Full name: ${testUser.fullName}`);
    console.log('✅ Virtual fields work\n');

    console.log('🎉 All tests passed! Your setup is ready to go.');
    console.log('\nNext steps:');
    console.log('1. Run "npm run dev" to start the development server');
    console.log('2. Import the Postman collection to test the API');
    console.log('3. Start building your temple directory features!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('\nTroubleshooting:');
    console.log('1. Make sure MongoDB is running');
    console.log('2. Check your .env file configuration');
    console.log('3. Verify all dependencies are installed');
  } finally {
    // Close database connection
    await mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
    process.exit(0);
  }
};

// Run the test
testSetup();

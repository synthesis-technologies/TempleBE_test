const mongoose = require('mongoose');
const User = require('../models/User');
const config = require('../config');

// Sample users to seed the database
const sampleUsers = [
  {
    firstName: 'Admin',
    lastName: 'User',
    email: 'admin@templedirectory.com',
    password: 'AdminPassword123!',
    location: 'New York, USA',
    phone: '+1234567890',
    userType: 'admin',
    status: 'active'
  },
  {
    firstName: 'John',
    lastName: 'Doe',
    email: 'john.doe@example.com',
    password: 'UserPassword123!',
    location: 'California, USA',
    phone: '+1987654321',
    userType: 'user',
    status: 'active'
  },
  {
    firstName: 'Jane',
    lastName: 'Smith',
    email: 'jane.smith@example.com',
    password: 'UserPassword123!',
    location: 'Texas, USA',
    phone: '+1555123456',
    userType: 'user',
    status: 'active'
  },
  {
    firstName: 'Mike',
    lastName: 'Johnson',
    email: 'mike.johnson@example.com',
    password: 'ModeratorPassword123!',
    location: 'Florida, USA',
    phone: '+1444555666',
    userType: 'moderator',
    status: 'active'
  },
  {
    firstName: 'Sarah',
    lastName: 'Wilson',
    email: 'sarah.wilson@example.com',
    password: 'GuidePassword123!',
    location: 'Arizona, USA',
    phone: '+1777888999',
    userType: 'guide',
    status: 'active'
  }
];

const seedDatabase = async () => {
  try {
    console.log('🌱 Starting database seeding...\n');

    // Connect to database
    await mongoose.connect(config.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // Clear existing users (optional - remove this if you want to keep existing data)
    await User.deleteMany({});
    console.log('🗑️  Cleared existing users\n');

    // Create sample users
    console.log('👥 Creating sample users...');
    const createdUsers = [];
    
    for (const userData of sampleUsers) {
      try {
        const user = new User(userData);
        await user.save();
        createdUsers.push(user);
        console.log(`✅ Created user: ${user.email} (${user.userType})`);
      } catch (error) {
        console.log(`❌ Error creating user ${userData.email}:`, error.message);
      }
    }

    console.log(`\n🎉 Database seeding completed!`);
    console.log(`📊 Created ${createdUsers.length} users\n`);

    // Display login credentials
    console.log('🔑 Login Credentials:');
    console.log('====================');
    sampleUsers.forEach(user => {
      console.log(`Email: ${user.email}`);
      console.log(`Password: ${user.password}`);
      console.log(`Role: ${user.userType}`);
      console.log('---');
    });

    console.log('\n📝 You can now test the API with these credentials!');
    console.log('🚀 Start the server with: npm run dev');

  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
    console.log('\nTroubleshooting:');
    console.log('1. Make sure MongoDB is running');
    console.log('2. Check your .env file configuration');
    console.log('3. Verify the MONGODB_URI is correct');
  } finally {
    // Close database connection
    await mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
    process.exit(0);
  }
};

// Run the seeding
seedDatabase();

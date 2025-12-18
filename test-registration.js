// Test script to debug user registration
const axios = require('axios');

const testRegistration = async () => {
  try {
    console.log('Testing user registration...');
    
    const testData = {
      firstName: 'Test',
      lastName: 'User',
      email: 'test@example.com',
      password: 'password123',
      location: 'Delhi',
      phone: '9875362410',
      userType: 'user'
    };
    
    console.log('Sending data:', testData);
    
    const response = await axios.post('http://localhost:3000/api/auth/register', testData);
    console.log('Success:', response.data);
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
};

testRegistration();

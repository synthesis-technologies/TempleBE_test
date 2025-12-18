const express = require('express');
const User = require('../models/User');
const { sendTokenResponse, protect, authorize } = require('../middleware/auth');

const router = express.Router();

// @desc    Simple phone registration (for testing)
// @route   POST /api/auth/register-phone
// @access  Public
router.post('/register-phone', async (req, res) => {
  try {
    console.log('Phone registration request received:', req.body);
    const { phone } = req.body;
    
    if (!phone) {
      return res.status(400).json({
        success: false,
        message: 'Phone number is required'
      });
    }
    
    // Check if user already exists with this phone
    const existingUser = await User.findOne({ phone });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this phone number'
      });
    }
    
    // Create user with minimal data
    const user = await User.create({
      firstName: 'User',
      lastName: 'User',
      email: `${phone}@temp.com`, // Temporary email
      password: 'temp123', // Temporary password
      phone: phone,
      location: 'Not specified',
      userType: 'user',
      status: 'active'
    });
    
    res.status(201).json({
      success: true,
      message: 'User created successfully',
      user: {
        id: user._id,
        phone: user.phone,
        userType: user.userType
      }
    });
  } catch (error) {
    console.error('Phone registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating user account',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
router.post('/register', async (req, res) => {
  try {
    console.log('User registration request received:', req.body);
    const { firstName, lastName, email, password, location, phone, userType, language_preference, interests } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email address'
      });
    }

    // Create user
    const user = await User.create({
      firstName,
      lastName,
      email,
      password,
      location,
      phone,
      userType: userType || 'user',
      language_preference: language_preference || ['english'],
      interests: interests || [],
      status: 'active'
    });

    // Update last login
    await user.updateLastLogin();

    sendTokenResponse(user, 201, res);
  } catch (error) {
    console.error('Registration error:', error);
    
    // Handle specific validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errors
      });
    }
    
    // Handle duplicate key errors
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Error creating user account',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check for user (password is now visible by default)
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check if password matches (plain text comparison)
    const isMatch = password === user.password;

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check if user is active
    if (user.status !== 'active') {
      return res.status(401).json({
        success: false,
        message: 'Account is not active. Please contact administrator.'
      });
    }

    // Update last login
    await user.updateLastLogin();

    sendTokenResponse(user, 200, res);
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Error logging in'
    });
  }
});

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        password: user.password, // Password visible in response
        location: user.location,
        phone: user.phone,
        status: user.status,
        userType: user.userType,
        language_preference: user.language_preference,
        interests: user.interests,
        lastLogin: user.lastLogin,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving user information'
    });
  }
});

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
router.put('/profile', protect, async (req, res) => {
  try {
    const fieldsToUpdate = {
      firstName: req.body.firstName,
      lastName: req.body.lastName,
      location: req.body.location,
      phone: req.body.phone,
      language_preference: req.body.language_preference,
      interests: req.body.interests
    };

    // Remove undefined fields
    Object.keys(fieldsToUpdate).forEach(key => 
      fieldsToUpdate[key] === undefined && delete fieldsToUpdate[key]
    );

    const user = await User.findByIdAndUpdate(
      req.user.id,
      fieldsToUpdate,
      {
        new: true,
        runValidators: false
      }
    );

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        password: user.password, // Password visible in response
        location: user.location,
        phone: user.phone,
        status: user.status,
        userType: user.userType,
        language_preference: user.language_preference,
        interests: user.interests,
        lastLogin: user.lastLogin,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      }
    });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating profile'
    });
  }
});

// @desc    Change password
// @route   PUT /api/auth/password
// @access  Private
router.put('/password', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    // Check current password (plain text comparison)
    if (req.body.currentPassword !== user.password) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Update password (stored in plain text)
    user.password = req.body.newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password updated successfully',
      password: user.password // Return new password in response
    });
  } catch (error) {
    console.error('Password change error:', error);
    res.status(500).json({
      success: false,
      message: 'Error changing password'
    });
  }
});

// @desc    Logout user (no JWT - just confirmation)
// @route   POST /api/auth/logout
// @access  Public
router.post('/logout', async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully (JWT authentication is disabled)'
  });
});

// @desc    Refresh token (REMOVED - No JWT)
// @route   POST /api/auth/refresh
// @access  Public
router.post('/refresh', async (req, res) => {
  res.status(400).json({
    success: false,
    message: 'JWT authentication is disabled. Token refresh is not available.'
  });
});

module.exports = router;

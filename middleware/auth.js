// JWT removed - No authentication tokens
const User = require('../models/User');

// Send user response (no JWT tokens)
const sendTokenResponse = (user, statusCode, res) => {
  res.status(statusCode).json({
    success: true,
    message: 'Authentication successful',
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
      lastLogin: user.lastLogin,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      language_preference: user.language_preference,
      interests: user.interests
    }
  });
};

// Protect routes - No JWT, just check if user ID is provided
const protect = async (req, res, next) => {
  // Get user ID from query params or body (simple authentication without JWT)
  const userId = req.query.userId || req.body.userId || req.headers['user-id'];

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: 'User ID is required. Please provide userId in query, body, or header.'
    });
  }

  try {
    // Get user by ID
    const user = await User.findById(userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'No user found with this ID'
      });
    }

    // Check if user is active
    if (user.status !== 'active') {
      return res.status(401).json({
        success: false,
        message: 'User account is not active'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid user ID'
    });
  }
};

// Grant access to specific roles
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.userType)) {
      return res.status(403).json({
        success: false,
        message: `User role ${req.user.userType} is not authorized to access this route`
      });
    }
    next();
  };
};

// Refresh token middleware - REMOVED (no JWT)
const refreshToken = async (req, res, next) => {
  return res.status(400).json({
    success: false,
    message: 'JWT authentication is disabled. Token refresh is not available.'
  });
};

module.exports = {
  sendTokenResponse,
  protect,
  authorize,
  refreshToken
};

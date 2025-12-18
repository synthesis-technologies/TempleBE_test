const { body, validationResult } = require('express-validator');

// Validation middleware
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

// User registration validation
const validateUserRegistration = [
  body('firstName')
    .trim()
    .notEmpty()
    .withMessage('First name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('First name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('First name can only contain letters and spaces'),
  
  body('lastName')
    .trim()
    .notEmpty()
    .withMessage('Last name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Last name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Last name can only contain letters and spaces'),
  
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail()
    .bail()
    .custom(async (value, { req }) => {
      // Lazy require to avoid circular deps
      const User = require('../models/User');
      const existing = await User.findOne({ email: value });
      if (existing) {
        throw new Error('Email already in use');
      }
      return true;
    }),
  
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  
  body('location')
    .trim()
    .notEmpty()
    .withMessage('Location is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Location must be between 2 and 100 characters'),
  
  body('phone')
    .trim()
    .notEmpty() 
    .withMessage('Phone number is required')
    // Sanitize to keep only digits and leading plus
    .customSanitizer((value) => {
      if (typeof value !== 'string') return value;
      // Remove everything except digits and plus, and ensure a single leading plus if present
      const sanitized = value.replace(/[^\d+]/g, '');
      return sanitized.startsWith('++') ? sanitized.replace(/^\++/, '+') : sanitized;
    })
    // Accept international format with optional + and 7-15 digits
    .matches(/^\+?[0-9]{7,15}$/)
    .withMessage('Please provide a valid phone number'),
  
  body('userType')
    .optional()
    .isIn(['user', 'admin', 'moderator', 'guide'])
    .withMessage('Invalid user type'),
  
  body('language_preference')
    .optional()
    .isArray()
    .withMessage('Language preference must be an array')
    .custom((value) => {
      if (!value || value.length === 0) {
        throw new Error('At least one language preference is required');
      }
      const validLanguages = ['hindi', 'english', 'tamil'];
      const invalidLanguages = value.filter(lang => !validLanguages.includes(lang));
      if (invalidLanguages.length > 0) {
        throw new Error(`Invalid language preferences: ${invalidLanguages.join(', ')}. Valid options are: hindi, english, tamil`);
      }
      return true;
    }),
  
  body('interests')
    .optional()
    .isArray()
    .withMessage('Interests must be an array')
    .custom((value) => {
      if (value && value.length > 0) {
        const validInterests = ['architecture', 'festivals', 'spiritual_circuits'];
        const invalidInterests = value.filter(interest => !validInterests.includes(interest));
        if (invalidInterests.length > 0) {
          throw new Error(`Invalid interests: ${invalidInterests.join(', ')}. Valid options are: architecture, festivals, spiritual_circuits`);
        }
      }
      return true;
    }),
  
  handleValidationErrors
];

// User login validation
const validateUserLogin = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  
  handleValidationErrors
];

// Password change validation
const validatePasswordChange = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  
  body('newPassword')
    .notEmpty()
    .withMessage('New password is required')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters long'),
  
  body('confirmPassword')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('Password confirmation does not match new password');
      }
      return true;
    }),
  
  handleValidationErrors
];

// Profile update validation
const validateProfileUpdate = [
  body('firstName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('First name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('First name can only contain letters and spaces'),
  
  body('lastName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Last name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Last name can only contain letters and spaces'),
  
  body('location')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Location must be between 2 and 100 characters'),
  
  body('phone')
    .optional()
    .trim()
    .customSanitizer((value) => {
      if (typeof value !== 'string') return value;
      const sanitized = value.replace(/[^\d+]/g, '');
      return sanitized.startsWith('++') ? sanitized.replace(/^\++/, '+') : sanitized;
    })
    .matches(/^\+?[0-9]{7,15}$/)
    .withMessage('Please provide a valid phone number'),
  
  body('language_preference')
    .optional()
    .isArray()
    .withMessage('Language preference must be an array')
    .custom((value) => {
      if (!value || value.length === 0) {
        throw new Error('At least one language preference is required');
      }
      const validLanguages = ['hindi', 'english', 'tamil'];
      const invalidLanguages = value.filter(lang => !validLanguages.includes(lang));
      if (invalidLanguages.length > 0) {
        throw new Error(`Invalid language preferences: ${invalidLanguages.join(', ')}. Valid options are: hindi, english, tamil`);
      }
      return true;
    }),
  
  body('interests')
    .optional()
    .isArray()
    .withMessage('Interests must be an array')
    .custom((value) => {
      if (value && value.length > 0) {
        const validInterests = ['architecture', 'festivals', 'spiritual_circuits'];
        const invalidInterests = value.filter(interest => !validInterests.includes(interest));
        if (invalidInterests.length > 0) {
          throw new Error(`Invalid interests: ${invalidInterests.join(', ')}. Valid options are: architecture, festivals, spiritual_circuits`);
        }
      }
      return true;
    }),
  
  handleValidationErrors
];

// Email validation
const validateEmail = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  
  handleValidationErrors
];

// Password reset validation
const validatePasswordReset = [
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  
  body('confirmPassword')
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error('Password confirmation does not match password');
      }
      return true;
    }),
  
  handleValidationErrors
];

module.exports = {
  validateUserRegistration,
  validateUserLogin,
  validatePasswordChange,
  validateProfileUpdate,
  validateEmail,
  validatePasswordReset,
  handleValidationErrors
};

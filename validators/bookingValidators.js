const { body, query, param } = require('express-validator');

// Booking creation validation
const validateBookingCreation = [
  body('guide_id')
    .notEmpty()
    .withMessage('Guide ID is required')
    .isMongoId()
    .withMessage('Invalid guide ID'),
  
  body('temple_id')
    .notEmpty()
    .withMessage('Temple ID is required')
    .isMongoId()
    .withMessage('Invalid temple ID'),
  
  body('location.templeName')
    .notEmpty()
    .withMessage('Temple name is required')
    .trim(),
  
  body('location.city')
    .notEmpty()
    .withMessage('City is required')
    .trim(),
  
  body('location.state')
    .notEmpty()
    .withMessage('State is required')
    .trim(),
  
  body('location.address')
    .notEmpty()
    .withMessage('Address is required')
    .trim(),
  
  body('bookingDate')
    .notEmpty()
    .withMessage('Booking date is required')
    .isISO8601()
    .withMessage('Please enter a valid booking date')
    .custom((value) => {
      const bookingDate = new Date(value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (bookingDate < today) {
        throw new Error('Booking date cannot be in the past');
      }
      
      // Check if booking date is not more than 1 year in the future
      const oneYearFromNow = new Date();
      oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);
      
      if (bookingDate > oneYearFromNow) {
        throw new Error('Booking date cannot be more than 1 year in the future');
      }
      
      return true;
    }),
  
  body('startTime')
    .notEmpty()
    .withMessage('Start time is required')
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('duration')
    .notEmpty()
    .withMessage('Duration is required')
    .isIn(['half_day', 'full_day', '2_days', '3_days', 'multi_day'])
    .withMessage('Invalid duration'),
  
  body('endDate')
    .optional()
    .isISO8601()
    .withMessage('Please enter a valid end date')
    .custom((value, { req }) => {
      if (['2_days', '3_days', 'multi_day'].includes(req.body.duration) && !value) {
        throw new Error('End date is required for multi-day bookings');
      }
      
      if (value && req.body.bookingDate) {
        const bookingDate = new Date(req.body.bookingDate);
        const endDate = new Date(value);
        
        if (endDate <= bookingDate) {
          throw new Error('End date must be after booking date');
        }
      }
      
      return true;
    }),
  
  body('groupSize')
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage('Group size must be between 1 and 20'),
  
  body('specialRequirements')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Special requirements cannot exceed 500 characters')
    .trim()
];

// Booking update validation
const validateBookingUpdate = [
  body('location.templeName')
    .optional()
    .trim(),
  
  body('location.city')
    .optional()
    .trim(),
  
  body('location.state')
    .optional()
    .trim(),
  
  body('location.address')
    .optional()
    .trim(),
  
  body('bookingDate')
    .optional()
    .isISO8601()
    .withMessage('Please enter a valid booking date')
    .custom((value) => {
      if (value) {
        const bookingDate = new Date(value);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        if (bookingDate < today) {
          throw new Error('Booking date cannot be in the past');
        }
      }
      return true;
    }),
  
  body('startTime')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('duration')
    .optional()
    .isIn(['half_day', 'full_day', '2_days', '3_days', 'multi_day'])
    .withMessage('Invalid duration'),
  
  body('endDate')
    .optional()
    .isISO8601()
    .withMessage('Please enter a valid end date'),
  
  body('groupSize')
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage('Group size must be between 1 and 20'),
  
  body('specialRequirements')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Special requirements cannot exceed 500 characters')
    .trim()
];

// Booking status change validation
const validateBookingStatusChange = [
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(['pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'rejected', 'paid'])
    .withMessage('Invalid status'),
  
  body('reason')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Reason cannot exceed 500 characters')
    .trim()
];

// Booking query validation
const validateBookingQuery = [
  query('status')
    .optional()
    .isIn(['pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'rejected', 'paid'])
    .withMessage('Invalid status'),
  
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  
  query('sortBy')
    .optional()
    .isIn(['createdAt', 'bookingDate', 'status', 'pricing.totalAmount'])
    .withMessage('Invalid sort field'),
  
  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc')
];

// Message validation
const validateBookingMessage = [
  body('message')
    .notEmpty()
    .withMessage('Message is required')
    .isLength({ min: 1, max: 1000 })
    .withMessage('Message must be between 1 and 1000 characters')
    .trim()
];

// Booking ID validation
const validateBookingId = [
  param('id')
    .isMongoId()
    .withMessage('Invalid booking ID')
];

module.exports = {
  validateBookingCreation,
  validateBookingUpdate,
  validateBookingStatusChange,
  validateBookingQuery,
  validateBookingMessage,
  validateBookingId
};

const { body, param, validationResult } = require('express-validator');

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

// Review creation validation
const validateReviewCreation = [
  body('temple_id')
    .isMongoId()
    .withMessage('Invalid temple ID'),
  
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5'),
  
  body('comment')
    .optional()
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Comment must be between 1 and 1000 characters'),
  
  body('photos')
    .optional()
    .isArray()
    .withMessage('Photos must be an array')
    .custom((value) => {
      if (value && value.length > 0) {
        const invalidPhotos = value.filter(photo => 
          !photo.url || typeof photo.url !== 'string' || photo.url.trim().length === 0
        );
        if (invalidPhotos.length > 0) {
          throw new Error('Each photo must have a valid URL');
        }
        
        if (value.length > 10) {
          throw new Error('Maximum 10 photos allowed per review');
        }
      }
      return true;
    }),
  
  body('visit_date')
    .notEmpty()
    .withMessage('Visit date is required')
    .isISO8601()
    .withMessage('Please provide a valid date')
    .custom((value) => {
      const visitDate = new Date(value);
      const today = new Date();
      const twoYearsAgo = new Date();
      twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
      
      if (visitDate > today) {
        throw new Error('Visit date cannot be in the future');
      }
      
      if (visitDate < twoYearsAgo) {
        throw new Error('Visit date cannot be more than 2 years old');
      }
      
      return true;
    }),
  
  handleValidationErrors
];

// Review update validation
const validateReviewUpdate = [
  param('id')
    .isMongoId()
    .withMessage('Invalid review ID'),
  
  body('rating')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5'),
  
  body('comment')
    .optional()
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Comment must be between 1 and 1000 characters'),
  
  body('photos')
    .optional()
    .isArray()
    .withMessage('Photos must be an array')
    .custom((value) => {
      if (value && value.length > 0) {
        const invalidPhotos = value.filter(photo => 
          !photo.url || typeof photo.url !== 'string' || photo.url.trim().length === 0
        );
        if (invalidPhotos.length > 0) {
          throw new Error('Each photo must have a valid URL');
        }
        
        if (value.length > 10) {
          throw new Error('Maximum 10 photos allowed per review');
        }
      }
      return true;
    }),
  
  body('visit_date')
    .optional()
    .isISO8601()
    .withMessage('Please provide a valid date')
    .custom((value) => {
      if (value) {
        const visitDate = new Date(value);
        const today = new Date();
        const twoYearsAgo = new Date();
        twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
        
        if (visitDate > today) {
          throw new Error('Visit date cannot be in the future');
        }
        
        if (visitDate < twoYearsAgo) {
          throw new Error('Visit date cannot be more than 2 years old');
        }
      }
      return true;
    }),
  
  body('status')
    .optional()
    .isIn(['active', 'hidden', 'reported'])
    .withMessage('Invalid status value'),
  
  handleValidationErrors
];

// Review ID validation
const validateReviewId = [
  param('id')
    .isMongoId()
    .withMessage('Invalid review ID'),
  
  handleValidationErrors
];

// Temple ID validation for reviews
const validateTempleIdForReviews = [
  param('templeId')
    .isMongoId()
    .withMessage('Invalid temple ID'),
  
  handleValidationErrors
];

// User ID validation for reviews
const validateUserIdForReviews = [
  param('userId')
    .isMongoId()
    .withMessage('Invalid user ID'),
  
  handleValidationErrors
];

// Review query validation
const validateReviewQuery = [
  body('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  
  body('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),
  
  body('rating')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating filter must be between 1 and 5'),
  
  body('sort_by')
    .optional()
    .isIn(['created_at', 'rating', 'visit_date'])
    .withMessage('Sort by must be one of: created_at, rating, visit_date'),
  
  body('sort_order')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc'),
  
  handleValidationErrors
];

module.exports = {
  validateReviewCreation,
  validateReviewUpdate,
  validateReviewId,
  validateTempleIdForReviews,
  validateUserIdForReviews,
  validateReviewQuery,
  handleValidationErrors
};

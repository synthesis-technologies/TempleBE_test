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

// Temple creation validation
const validateTempleCreation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Temple name is required')
    .isLength({ min: 2, max: 200 })
    .withMessage('Temple name must be between 2 and 200 characters'),
  
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Temple description is required')
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters'),
  
  body('address')
    .trim()
    .notEmpty()
    .withMessage('Address is required')
    .isLength({ min: 5, max: 500 })
    .withMessage('Address must be between 5 and 500 characters'),
  
  body('city')
    .trim()
    .notEmpty()
    .withMessage('City is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('City name must be between 2 and 100 characters'),
  
  body('state')
    .trim()
    .notEmpty()
    .withMessage('State is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('State name must be between 2 and 100 characters'),
  
  body('pincode')
    .trim()
    .notEmpty()
    .withMessage('Pincode is required')
    .matches(/^[0-9]{6}$/)
    .withMessage('Please enter a valid 6-digit pincode'),
  
  body('coordinates.latitude')
    .isFloat({ min: -90, max: 90 })
    .withMessage('Latitude must be between -90 and 90'),
  
  body('coordinates.longitude')
    .isFloat({ min: -180, max: 180 })
    .withMessage('Longitude must be between -180 and 180'),
  
  body('timings.morning.open')
    .notEmpty()
    .withMessage('Morning opening time is required')
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('timings.morning.close')
    .notEmpty()
    .withMessage('Morning closing time is required')
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('timings.evening.open')
    .notEmpty()
    .withMessage('Evening opening time is required')
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('timings.evening.close')
    .notEmpty()
    .withMessage('Evening closing time is required')
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('rituals')
    .optional()
    .isArray()
    .withMessage('Rituals must be an array')
    .custom((value) => {
      if (value && value.length > 0) {
        const invalidRituals = value.filter(ritual => 
          typeof ritual !== 'string' || ritual.trim().length === 0 || ritual.length > 100
        );
        if (invalidRituals.length > 0) {
          throw new Error('Each ritual must be a non-empty string with max 100 characters');
        }
      }
      return true;
    }),
  
  body('facilities')
    .optional()
    .isArray()
    .withMessage('Facilities must be an array')
    .custom((value) => {
      if (value && value.length > 0) {
        const invalidFacilities = value.filter(facility => 
          typeof facility !== 'string' || facility.trim().length === 0 || facility.length > 100
        );
        if (invalidFacilities.length > 0) {
          throw new Error('Each facility must be a non-empty string with max 100 characters');
        }
      }
      return true;
    }),
  
  body('media.images')
    .optional()
    .isArray()
    .withMessage('Images must be an array')
    .custom((value) => {
      if (value && value.length > 0) {
        const invalidImages = value.filter(image => 
          !image.url || typeof image.url !== 'string' || image.url.trim().length === 0
        );
        if (invalidImages.length > 0) {
          throw new Error('Each image must have a valid URL');
        }
      }
      return true;
    }),
  
  body('media.videos')
    .optional()
    .isArray()
    .withMessage('Videos must be an array')
    .custom((value) => {
      if (value && value.length > 0) {
        const invalidVideos = value.filter(video => 
          !video.url || typeof video.url !== 'string' || video.url.trim().length === 0
        );
        if (invalidVideos.length > 0) {
          throw new Error('Each video must have a valid URL');
        }
      }
      return true;
    }),
  
  body('contact_info.phone')
    .optional()
    .matches(/^\+?[0-9]{7,15}$/)
    .withMessage('Please enter a valid phone number'),
  
  body('contact_info.email')
    .optional()
    .isEmail()
    .withMessage('Please provide a valid email address'),
  
  body('contact_info.website')
    .optional()
    .isURL({ protocols: ['http', 'https'] })
    .withMessage('Please provide a valid website URL'),
  
  body('entry_fee')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Entry fee cannot be negative'),
  
  body('photography_allowed')
    .optional()
    .isBoolean()
    .withMessage('Photography allowed must be a boolean value'),
  
  // Custom validation for timings
  body().custom((body) => {
    if (body.timings) {
      const { morning, evening } = body.timings;
      if (morning && morning.open && morning.close) {
        if (morning.open >= morning.close) {
          throw new Error('Morning opening time must be before closing time');
        }
      }
      if (evening && evening.open && evening.close) {
        if (evening.open >= evening.close) {
          throw new Error('Evening opening time must be before closing time');
        }
      }
    }
    return true;
  }),
  
  handleValidationErrors
];

// Temple update validation
const validateTempleUpdate = [
  param('id')
    .isMongoId()
    .withMessage('Invalid temple ID'),
  
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Temple name must be between 2 and 200 characters'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters'),
  
  body('address')
    .optional()
    .trim()
    .isLength({ min: 5, max: 500 })
    .withMessage('Address must be between 5 and 500 characters'),
  
  body('city')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('City name must be between 2 and 100 characters'),
  
  body('state')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('State name must be between 2 and 100 characters'),
  
  body('pincode')
    .optional()
    .matches(/^[0-9]{6}$/)
    .withMessage('Please enter a valid 6-digit pincode'),
  
  body('coordinates.latitude')
    .optional()
    .isFloat({ min: -90, max: 90 })
    .withMessage('Latitude must be between -90 and 90'),
  
  body('coordinates.longitude')
    .optional()
    .isFloat({ min: -180, max: 180 })
    .withMessage('Longitude must be between -180 and 180'),
  
  body('timings.morning.open')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('timings.morning.close')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('timings.evening.open')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('timings.evening.close')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('rituals')
    .optional()
    .isArray()
    .withMessage('Rituals must be an array'),
  
  body('facilities')
    .optional()
    .isArray()
    .withMessage('Facilities must be an array'),
  
  body('contact_info.phone')
    .optional()
    .matches(/^\+?[0-9]{7,15}$/)
    .withMessage('Please enter a valid phone number'),
  
  body('contact_info.email')
    .optional()
    .isEmail()
    .withMessage('Please provide a valid email address'),
  
  body('contact_info.website')
    .optional()
    .isURL({ protocols: ['http', 'https'] })
    .withMessage('Please provide a valid website URL'),
  
  body('entry_fee')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Entry fee cannot be negative'),
  
  body('photography_allowed')
    .optional()
    .isBoolean()
    .withMessage('Photography allowed must be a boolean value'),
  
  body('status')
    .optional()
    .isIn(['active', 'inactive', 'under_maintenance'])
    .withMessage('Invalid status value'),
  
  handleValidationErrors
];

// Temple ID validation
const validateTempleId = [
  param('id')
    .isMongoId()
    .withMessage('Invalid temple ID'),
  
  handleValidationErrors
];

// Search validation
const validateTempleSearch = [
  body('query')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Search query must be between 1 and 100 characters'),
  
  body('city')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('City name must be between 1 and 100 characters'),
  
  body('state')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('State name must be between 1 and 100 characters'),
  
  body('radius')
    .optional()
    .isFloat({ min: 0.1, max: 1000 })
    .withMessage('Radius must be between 0.1 and 1000 kilometers'),
  
  body('coordinates.latitude')
    .optional()
    .isFloat({ min: -90, max: 90 })
    .withMessage('Latitude must be between -90 and 90'),
  
  body('coordinates.longitude')
    .optional()
    .isFloat({ min: -180, max: 180 })
    .withMessage('Longitude must be between -180 and 180'),
  
  body('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  
  body('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),
  
  handleValidationErrors
];

module.exports = {
  validateTempleCreation,
  validateTempleUpdate,
  validateTempleId,
  validateTempleSearch,
  handleValidationErrors
};

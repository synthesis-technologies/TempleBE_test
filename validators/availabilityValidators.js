const { body, query, param } = require('express-validator');

// Availability update validation
const validateAvailabilityUpdate = [
  body('weeklyAvailability')
    .notEmpty()
    .withMessage('Weekly availability is required')
    .isObject()
    .withMessage('Weekly availability must be an object'),
  
  body('weeklyAvailability.monday.available')
    .optional()
    .isBoolean()
    .withMessage('Monday availability must be a boolean'),
  
  body('weeklyAvailability.monday.startTime')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('weeklyAvailability.monday.endTime')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('weeklyAvailability.tuesday.available')
    .optional()
    .isBoolean()
    .withMessage('Tuesday availability must be a boolean'),
  
  body('weeklyAvailability.tuesday.startTime')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('weeklyAvailability.tuesday.endTime')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('weeklyAvailability.wednesday.available')
    .optional()
    .isBoolean()
    .withMessage('Wednesday availability must be a boolean'),
  
  body('weeklyAvailability.wednesday.startTime')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('weeklyAvailability.wednesday.endTime')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('weeklyAvailability.thursday.available')
    .optional()
    .isBoolean()
    .withMessage('Thursday availability must be a boolean'),
  
  body('weeklyAvailability.thursday.startTime')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('weeklyAvailability.thursday.endTime')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('weeklyAvailability.friday.available')
    .optional()
    .isBoolean()
    .withMessage('Friday availability must be a boolean'),
  
  body('weeklyAvailability.friday.startTime')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('weeklyAvailability.friday.endTime')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('weeklyAvailability.saturday.available')
    .optional()
    .isBoolean()
    .withMessage('Saturday availability must be a boolean'),
  
  body('weeklyAvailability.saturday.startTime')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('weeklyAvailability.saturday.endTime')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('weeklyAvailability.sunday.available')
    .optional()
    .isBoolean()
    .withMessage('Sunday availability must be a boolean'),
  
  body('weeklyAvailability.sunday.startTime')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('weeklyAvailability.sunday.endTime')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format')
];

// Date blocking validation
const validateDateBlocking = [
  body('date')
    .notEmpty()
    .withMessage('Date is required')
    .isISO8601()
    .withMessage('Please enter a valid date')
    .custom((value) => {
      const date = new Date(value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (date < today) {
        throw new Error('Cannot block dates in the past');
      }
      
      return true;
    }),
  
  body('reason')
    .optional()
    .isLength({ max: 200 })
    .withMessage('Reason cannot exceed 200 characters')
    .trim()
];

// Time slot creation validation
const validateTimeSlotCreation = [
  body('date')
    .notEmpty()
    .withMessage('Date is required')
    .isISO8601()
    .withMessage('Please enter a valid date')
    .custom((value) => {
      const date = new Date(value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (date < today) {
        throw new Error('Cannot create time slots for dates in the past');
      }
      
      return true;
    }),
  
  body('startTime')
    .notEmpty()
    .withMessage('Start time is required')
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('endTime')
    .notEmpty()
    .withMessage('End time is required')
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format')
    .custom((value, { req }) => {
      if (req.body.startTime && value <= req.body.startTime) {
        throw new Error('End time must be after start time');
      }
      return true;
    }),
  
  body('isAvailable')
    .optional()
    .isBoolean()
    .withMessage('Availability must be a boolean')
];

// Availability check validation
const validateAvailabilityCheck = [
  body('guide_id')
    .notEmpty()
    .withMessage('Guide ID is required')
    .isMongoId()
    .withMessage('Invalid guide ID'),
  
  body('date')
    .notEmpty()
    .withMessage('Date is required')
    .isISO8601()
    .withMessage('Please enter a valid date'),
  
  body('startTime')
    .notEmpty()
    .withMessage('Start time is required')
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('endTime')
    .notEmpty()
    .withMessage('End time is required')
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format')
    .custom((value, { req }) => {
      if (req.body.startTime && value <= req.body.startTime) {
        throw new Error('End time must be after start time');
      }
      return true;
    })
];

// Available guides validation
const validateAvailableGuides = [
  body('date')
    .notEmpty()
    .withMessage('Date is required')
    .isISO8601()
    .withMessage('Please enter a valid date'),
  
  body('startTime')
    .notEmpty()
    .withMessage('Start time is required')
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format'),
  
  body('endTime')
    .notEmpty()
    .withMessage('End time is required')
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter time in HH:MM format')
    .custom((value, { req }) => {
      if (req.body.startTime && value <= req.body.startTime) {
        throw new Error('End time must be after start time');
      }
      return true;
    }),
  
  body('location')
    .optional()
    .trim()
];

// Settings validation
const validateAvailabilitySettings = [
  body('advanceBookingDays')
    .optional()
    .isInt({ min: 1, max: 365 })
    .withMessage('Advance booking days must be between 1 and 365'),
  
  body('minimumBookingHours')
    .optional()
    .isInt({ min: 1, max: 168 })
    .withMessage('Minimum booking hours must be between 1 and 168'),
  
  body('maximumBookingsPerDay')
    .optional()
    .isInt({ min: 1, max: 10 })
    .withMessage('Maximum bookings per day must be between 1 and 10'),
  
  body('autoAcceptBookings')
    .optional()
    .isBoolean()
    .withMessage('Auto accept bookings must be a boolean')
];

// Time slot ID validation
const validateTimeSlotId = [
  param('slotId')
    .isMongoId()
    .withMessage('Invalid time slot ID')
];

module.exports = {
  validateAvailabilityUpdate,
  validateDateBlocking,
  validateTimeSlotCreation,
  validateAvailabilityCheck,
  validateAvailableGuides,
  validateAvailabilitySettings,
  validateTimeSlotId
};

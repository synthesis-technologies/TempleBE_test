const { body, query, param } = require('express-validator');

// Guide registration validation
const validateGuideRegistration = [
  body('fullName')
    .notEmpty()
    .withMessage('Full name is required')
    .isLength({ max: 100 })
    .withMessage('Full name cannot exceed 100 characters')
    .trim(),
  
  body('phone')
    .notEmpty()
    .withMessage('Phone number is required')
    .matches(/^\+?[0-9]{7,15}$/)
    .withMessage('Please enter a valid phone number'),
  
  body('email')
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please enter a valid email address')
    .normalizeEmail(),
  
  body('dateOfBirth')
    .notEmpty()
    .withMessage('Date of birth is required')
    .isISO8601()
    .withMessage('Please enter a valid date of birth')
    .custom((value) => {
      const age = new Date().getFullYear() - new Date(value).getFullYear();
      if (age < 18) {
        throw new Error('Guide must be at least 18 years old');
      }
      return true;
    }),
  
  body('professionalBio')
    .notEmpty()
    .withMessage('Professional bio is required')
    .isLength({ max: 1000 })
    .withMessage('Professional bio cannot exceed 1000 characters')
    .trim(),
  
  body('aadharNumber')
    .notEmpty()
    .withMessage('Aadhar number is required')
    .isLength({ min: 12, max: 12 })
    .withMessage('Aadhar number must be exactly 12 digits')
    .isNumeric()
    .withMessage('Aadhar number must contain only numbers, no alphabets allowed')
    .matches(/^[0-9]{12}$/)
    .withMessage('Please enter a valid 12-digit Aadhar number'),
  
  body('panNumber')
    .notEmpty()
    .withMessage('PAN number is required')
    .matches(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/)
    .withMessage('Please enter a valid PAN number'),
  
  body('aadharCard.front')
    .notEmpty()
    .withMessage('Aadhar card front image is required'),
  
  body('aadharCard.back')
    .notEmpty()
    .withMessage('Aadhar card back image is required'),
  
  body('additionalPhotoId')
    .notEmpty()
    .withMessage('Additional photo ID is required'),
  
  body('primaryLocation.state')
    .notEmpty()
    .withMessage('State is required')
    .trim(),
  
  body('primaryLocation.city')
    .notEmpty()
    .withMessage('City is required')
    .trim(),
  
  body('languagesSpoken')
    .isArray({ min: 1 })
    .withMessage('At least one language must be selected')
    .custom((languages) => {
      const validLanguages = ['hindi', 'english', 'tamil', 'bengali', 'gujarati', 'punjabi', 'marathi', 'sanskrit', 'other'];
      const invalidLanguages = languages.filter(lang => !validLanguages.includes(lang));
      if (invalidLanguages.length > 0) {
        throw new Error(`Invalid languages: ${invalidLanguages.join(', ')}`);
      }
      return true;
    }),
  
  body('specializations')
    .isArray({ min: 1 })
    .withMessage('At least one specialization must be selected')
    .custom((specializations) => {
      const validSpecializations = ['history_expert', 'ritual_expert', 'architecture', 'photography', 'local_culture', 'multi_day_tours', 'yoga_spirituality', 'sikh_culture', 'ganga_expert', 'south_indian_culture', 'religious_tours'];
      const invalidSpecializations = specializations.filter(spec => !validSpecializations.includes(spec));
      if (invalidSpecializations.length > 0) {
        throw new Error(`Invalid specializations: ${invalidSpecializations.join(', ')}`);
      }
      return true;
    }),
  
  body('pricing.halfDayRate')
    .notEmpty()
    .withMessage('Half day rate is required')
    .isNumeric()
    .withMessage('Half day rate must be a number')
    .isFloat({ min: 0 })
    .withMessage('Half day rate cannot be negative'),
  
  body('pricing.fullDayRate')
    .notEmpty()
    .withMessage('Full day rate is required')
    .isNumeric()
    .withMessage('Full day rate must be a number')
    .isFloat({ min: 0 })
    .withMessage('Full day rate cannot be negative'),
  
  body('pricing.multiDayRate')
    .notEmpty()
    .withMessage('Multi-day rate is required')
    .isNumeric()
    .withMessage('Multi-day rate must be a number')
    .isFloat({ min: 0 })
    .withMessage('Multi-day rate cannot be negative'),
  
  body('pricing.groupRate')
    .notEmpty()
    .withMessage('Group rate is required')
    .isNumeric()
    .withMessage('Group rate must be a number')
    .isFloat({ min: 0 })
    .withMessage('Group rate cannot be negative'),
  
  body('experience')
    .notEmpty()
    .withMessage('Experience in years is required')
    .isNumeric()
    .withMessage('Experience must be a number')
    .isFloat({ min: 0 })
    .withMessage('Experience cannot be negative')
];

// Guide update validation
const validateGuideUpdate = [
  body('fullName')
    .optional()
    .isLength({ max: 100 })
    .withMessage('Full name cannot exceed 100 characters')
    .trim(),
  
  body('phone')
    .optional()
    .matches(/^\+?[0-9]{7,15}$/)
    .withMessage('Please enter a valid phone number'),
  
  body('email')
    .optional()
    .isEmail()
    .withMessage('Please enter a valid email address')
    .normalizeEmail(),
  
  body('professionalBio')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Professional bio cannot exceed 1000 characters')
    .trim(),
  
  body('primaryLocation.state')
    .optional()
    .trim(),
  
  body('primaryLocation.city')
    .optional()
    .trim(),
  
  body('languagesSpoken')
    .optional()
    .isArray({ min: 1 })
    .withMessage('At least one language must be selected')
    .custom((languages) => {
      if (languages) {
        const validLanguages = ['hindi', 'english', 'tamil', 'bengali', 'gujarati', 'punjabi', 'marathi', 'sanskrit', 'other'];
        const invalidLanguages = languages.filter(lang => !validLanguages.includes(lang));
        if (invalidLanguages.length > 0) {
          throw new Error(`Invalid languages: ${invalidLanguages.join(', ')}`);
        }
      }
      return true;
    }),
  
  body('specializations')
    .optional()
    .isArray({ min: 1 })
    .withMessage('At least one specialization must be selected')
    .custom((specializations) => {
      if (specializations) {
        const validSpecializations = ['history_expert', 'ritual_expert', 'architecture', 'photography', 'local_culture', 'multi_day_tours', 'yoga_spirituality', 'sikh_culture', 'ganga_expert', 'south_indian_culture', 'religious_tours'];
        const invalidSpecializations = specializations.filter(spec => !validSpecializations.includes(spec));
        if (invalidSpecializations.length > 0) {
          throw new Error(`Invalid specializations: ${invalidSpecializations.join(', ')}`);
        }
      }
      return true;
    }),
  
  body('pricing.halfDayRate')
    .optional()
    .isNumeric()
    .withMessage('Half day rate must be a number')
    .isFloat({ min: 0 })
    .withMessage('Half day rate cannot be negative'),
  
  body('pricing.fullDayRate')
    .optional()
    .isNumeric()
    .withMessage('Full day rate must be a number')
    .isFloat({ min: 0 })
    .withMessage('Full day rate cannot be negative'),
  
  body('pricing.multiDayRate')
    .optional()
    .isNumeric()
    .withMessage('Multi-day rate must be a number')
    .isFloat({ min: 0 })
    .withMessage('Multi-day rate cannot be negative'),
  
  body('pricing.groupRate')
    .optional()
    .isNumeric()
    .withMessage('Group rate must be a number')
    .isFloat({ min: 0 })
    .withMessage('Group rate cannot be negative'),
  
  body('bankDetails.bankName')
    .optional()
    .trim(),
  
  body('bankDetails.accountNumber')
    .optional()
    .trim(),
  
  body('bankDetails.ifscCode')
    .optional()
    .matches(/^[A-Z]{4}0[A-Z0-9]{6}$/)
    .withMessage('Please enter a valid IFSC code'),
  
  body('bankDetails.upiId')
    .optional()
    .trim()
];

// Guide search validation
const validateGuideSearch = [
  query('search')
    .optional()
    .trim(),
  
  query('location')
    .optional()
    .trim(),
  
  query('languages')
    .optional()
    .custom((languages) => {
      if (languages) {
        const languageArray = Array.isArray(languages) ? languages : [languages];
        const validLanguages = ['hindi', 'english', 'tamil', 'bengali', 'gujarati', 'punjabi', 'marathi', 'sanskrit', 'other'];
        const invalidLanguages = languageArray.filter(lang => !validLanguages.includes(lang));
        if (invalidLanguages.length > 0) {
          throw new Error(`Invalid languages: ${invalidLanguages.join(', ')}`);
        }
      }
      return true;
    }),
  
  query('specializations')
    .optional()
    .custom((specializations) => {
      if (specializations) {
        const specArray = Array.isArray(specializations) ? specializations : [specializations];
        const validSpecializations = ['history_expert', 'ritual_expert', 'architecture', 'photography', 'local_culture', 'multi_day_tours', 'yoga_spirituality', 'sikh_culture', 'ganga_expert', 'south_indian_culture', 'religious_tours'];
        const invalidSpecializations = specArray.filter(spec => !validSpecializations.includes(spec));
        if (invalidSpecializations.length > 0) {
          throw new Error(`Invalid specializations: ${invalidSpecializations.join(', ')}`);
        }
      }
      return true;
    }),
  
  query('minPrice')
    .optional()
    .isNumeric()
    .withMessage('Minimum price must be a number')
    .isFloat({ min: 0 })
    .withMessage('Minimum price cannot be negative'),
  
  query('maxPrice')
    .optional()
    .isNumeric()
    .withMessage('Maximum price must be a number')
    .isFloat({ min: 0 })
    .withMessage('Maximum price cannot be negative'),
  
  query('rating')
    .optional()
    .isNumeric()
    .withMessage('Rating must be a number')
    .isFloat({ min: 0, max: 5 })
    .withMessage('Rating must be between 0 and 5'),
  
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
    .isIn(['averageRating', 'pricing.halfDayRate', 'totalTours', 'createdAt'])
    .withMessage('Invalid sort field'),
  
  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc')
];

module.exports = {
  validateGuideRegistration,
  validateGuideUpdate,
  validateGuideSearch
};

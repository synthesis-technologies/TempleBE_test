const { body, query, param } = require('express-validator');

// Withdrawal request validation
const validateWithdrawalRequest = [
  body('amount')
    .notEmpty()
    .withMessage('Amount is required')
    .isNumeric()
    .withMessage('Amount must be a number')
    .isFloat({ min: 1000 })
    .withMessage('Minimum withdrawal amount is ₹1000')
    .isFloat({ max: 100000 })
    .withMessage('Maximum withdrawal amount is ₹100,000'),
  
  body('bankDetails.bankName')
    .notEmpty()
    .withMessage('Bank name is required')
    .trim(),
  
  body('bankDetails.accountNumber')
    .notEmpty()
    .withMessage('Account number is required')
    .isLength({ min: 9, max: 18 })
    .withMessage('Account number must be between 9 and 18 characters')
    .trim(),
  
  body('bankDetails.ifscCode')
    .notEmpty()
    .withMessage('IFSC code is required')
    .matches(/^[A-Z]{4}0[A-Z0-9]{6}$/)
    .withMessage('Please enter a valid IFSC code')
    .trim(),
  
  body('bankDetails.upiId')
    .optional()
    .trim()
];

// Transaction query validation
const validateTransactionQuery = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  
  query('type')
    .optional()
    .isIn(['earning', 'withdrawal', 'refund', 'commission'])
    .withMessage('Invalid transaction type'),
  
  query('status')
    .optional()
    .isIn(['pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded'])
    .withMessage('Invalid transaction status'),
  
  query('startDate')
    .optional()
    .isISO8601()
    .withMessage('Please enter a valid start date'),
  
  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('Please enter a valid end date')
    .custom((value, { req }) => {
      if (value && req.query.startDate) {
        const startDate = new Date(req.query.startDate);
        const endDate = new Date(value);
        
        if (endDate < startDate) {
          throw new Error('End date must be after start date');
        }
      }
      return true;
    })
];

// Bank details validation
const validateBankDetails = [
  body('bankName')
    .notEmpty()
    .withMessage('Bank name is required')
    .trim(),
  
  body('accountNumber')
    .notEmpty()
    .withMessage('Account number is required')
    .isLength({ min: 9, max: 18 })
    .withMessage('Account number must be between 9 and 18 characters')
    .trim(),
  
  body('ifscCode')
    .notEmpty()
    .withMessage('IFSC code is required')
    .matches(/^[A-Z]{4}0[A-Z0-9]{6}$/)
    .withMessage('Please enter a valid IFSC code')
    .trim(),
  
  body('upiId')
    .optional()
    .trim()
];

// Withdrawal processing validation (Admin)
const validateWithdrawalProcessing = [
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(['processing', 'completed', 'failed', 'cancelled'])
    .withMessage('Invalid status'),
  
  body('adminNotes')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Admin notes cannot exceed 1000 characters')
    .trim()
];

// Analytics query validation
const validateAnalyticsQuery = [
  query('period')
    .optional()
    .isIn(['day', 'week', 'month', 'year'])
    .withMessage('Invalid period')
];

// Transaction ID validation
const validateTransactionId = [
  param('id')
    .isMongoId()
    .withMessage('Invalid transaction ID')
];

module.exports = {
  validateWithdrawalRequest,
  validateTransactionQuery,
  validateBankDetails,
  validateWithdrawalProcessing,
  validateAnalyticsQuery,
  validateTransactionId
};

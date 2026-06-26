const { body, param } = require('express-validator');

/**
 * Validation rules for content submission
 */
const submitContentValidator = [
  body('text')
    .trim()
    .notEmpty()
    .withMessage('Text content is required')
    .isLength({ min: 1, max: 5000 })
    .withMessage('Text content must be between 1 and 5000 characters long'),
];

/**
 * Validation rules for manual status override (PATCH /api/content/:id/status)
 */
const updateStatusValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid content ID format'),

  body('status')
    .trim()
    .isIn(['pending', 'approved', 'rejected', 'flagged'])
    .withMessage('Status must be one of: pending, approved, rejected, flagged'),

  body('notes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters'),
];

/**
 * Validation rules for URL param ID check
 */
const idParamValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid content ID format'),
];

module.exports = {
  submitContentValidator,
  updateStatusValidator,
  idParamValidator,
};

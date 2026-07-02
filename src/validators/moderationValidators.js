const { body, param } = require('express-validator');

/**
 * Validation rules for manual approval endpoint
 */
const approveValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid content ID format'),

  body('notes')
    .optional()
    .trim()
    .isString()
    .withMessage('Notes must be a string')
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters'),
];

/**
 * Validation rules for manual rejection endpoint
 */
const rejectValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid content ID format'),

  body('notes')
    .optional()
    .trim()
    .isString()
    .withMessage('Notes must be a string')
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters'),

  body('reason')
    .trim()
    .notEmpty()
    .withMessage('Reason is required for content rejection')
    .isString()
    .withMessage('Reason must be a string')
    .isLength({ max: 1000 })
    .withMessage('Reason cannot exceed 1000 characters'),
];

/**
 * Validation rules for manual escalation endpoint
 */
const escalateValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid content ID format'),

  body('notes')
    .optional()
    .trim()
    .isString()
    .withMessage('Notes must be a string')
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters'),

  body('reason')
    .trim()
    .notEmpty()
    .withMessage('Reason is required for content escalation')
    .isString()
    .withMessage('Reason must be a string')
    .isLength({ max: 1000 })
    .withMessage('Reason cannot exceed 1000 characters'),
];

module.exports = {
  approveValidator,
  rejectValidator,
  escalateValidator,
};

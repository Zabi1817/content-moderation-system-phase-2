const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

/**
 * Generic middleware to check for express-validator results.
 * Throws a 400 ApiError with validation error list if verification fails.
 */
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
      value: err.value,
    }));
    return next(new ApiError(400, 'Validation failed', formattedErrors));
  }
  next();
};

module.exports = validateRequest;

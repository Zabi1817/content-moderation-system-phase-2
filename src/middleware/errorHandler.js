const env = require('../config/env');
const ApiError = require('../utils/ApiError');

/**
 * Centralized error handling middleware.
 * Express requires 4 parameters to register this as an error handler.
 */
const errorHandler = (err, req, res, next) => {
  let error = err;

  // If the error is not an instance of ApiError, classify it
  if (!(error instanceof ApiError)) {
    let statusCode = error.statusCode || 500;
    let message = error.message || 'Internal Server Error';
    let errors = [];

    // Mongoose validation error
    if (error.name === 'ValidationError') {
      statusCode = 400;
      message = 'Validation Error';
      errors = Object.values(error.errors).map((el) => ({
        field: el.path,
        message: el.message,
      }));
    }

    // Mongoose duplicate key error
    if (error.code === 11000) {
      statusCode = 409;
      // Extract duplicate field from error message or keyPattern
      const field = Object.keys(error.keyPattern || {})[0] || 'field';
      message = `Duplicate field value entered: ${field}. Please use another value.`;
      errors = [{ field, message }];
    }

    // Mongoose CastError (e.g. invalid ObjectId format)
    if (error.name === 'CastError') {
      statusCode = 400;
      message = `Invalid format for field ${error.path}: ${error.value}`;
    }

    // JWT errors
    if (error.name === 'JsonWebTokenError') {
      statusCode = 401;
      message = 'Invalid token. Please log in again.';
    }

    if (error.name === 'TokenExpiredError') {
      statusCode = 401;
      message = 'Your token has expired. Please log in again.';
    }

    error = new ApiError(statusCode, message, errors, err.stack);
  }

  // Prepare response object
  const response = {
    success: false,
    message: error.message,
    ...(error.errors && error.errors.length > 0 && { errors: error.errors }),
    ...(env.nodeEnv === 'development' && { stack: error.stack }),
  };

  res.status(error.statusCode).json(response);
};

module.exports = errorHandler;

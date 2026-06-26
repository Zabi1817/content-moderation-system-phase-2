const jwt = require('jsonwebtoken');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

/**
 * Middleware to check authorization header and verify JWT.
 * Attaches decoded { id, role } to req.user.
 */
const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new ApiError(401, 'Access denied. No token provided.'));
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    
    // Attach decoded { id, role } to req.user.
    // The payload uses user._id as id during login/register JWT signing.
    req.user = {
      id: decoded.id,
      role: decoded.role,
    };
    
    next();
  } catch (error) {
    let message = 'Invalid or expired token.';
    if (error.name === 'TokenExpiredError') {
      message = 'Token has expired.';
    }
    return next(new ApiError(401, message));
  }
};

module.exports = authMiddleware;

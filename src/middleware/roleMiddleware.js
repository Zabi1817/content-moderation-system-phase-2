const ApiError = require('../utils/ApiError');

/**
 * Middleware factory to restrict access to specific roles.
 * 
 * @param {...string} allowedRoles - Roles allowed to access the route
 * @returns {Function} Express middleware function
 */
const restrictTo = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, `User role '${req.user.role}' is not authorized to access this resource.`));
    }

    next();
  };
};

module.exports = {
  restrictTo,
};

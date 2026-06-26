const jwt = require('jsonwebtoken');
const User = require('../models/User');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Generates JWT token for authenticated user
 * @param {Object} user - User document instance
 * @returns {string} Signed JWT token
 */
const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      role: user.role,
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn,
    }
  );
};

/**
 * Helper to structure serialized user response
 */
const formatUserResponse = (user) => {
  return {
    id: user._id,
    username: user.username,
    email: user.email,
    role: user.role,
  };
};

/**
 * Register a new user
 * POST /api/auth/register
 */
const register = asyncHandler(async (req, res) => {
  const { username, email, password } = req.body;

  // Enforce security requirement: force role to "moderator" and ignore any request body injection
  const role = 'moderator';

  // Check if user already exists (optional since Mongoose unique index will capture and throw,
  // but helpful for explicit error message control before DB insert)
  const existingUser = await User.findOne({ $or: [{ email }, { username }] });
  if (existingUser) {
    if (existingUser.username === username) {
      throw new ApiError(409, 'Username is already taken');
    }
    if (existingUser.email === email) {
      throw new ApiError(409, 'Email address is already registered');
    }
  }

  // Create new user
  const newUser = new User({
    username,
    email,
    password,
    role,
  });

  await newUser.save();

  // Generate token for auto-login
  const token = generateToken(newUser);

  res.status(201).json(
    new ApiResponse(
      201,
      {
        user: formatUserResponse(newUser),
        token,
      },
      'User registered successfully'
    )
  );
});

/**
 * Log in an existing user
 * POST /api/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Find user by email
  const user = await User.findOne({ email });
  if (!user) {
    // Return generic error message for security (prevent email enumeration)
    throw new ApiError(401, 'Invalid email or password');
  }

  // Verify password using comparePassword method on model instance
  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  // Generate JWT token
  const token = generateToken(user);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        user: formatUserResponse(user),
        token,
      },
      'Logged in successfully'
    )
  );
});

module.exports = {
  register,
  login,
};

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const hpp = require('hpp');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./docs/swagger');

// Import environment configuration
const env = require('./config/env');

// Import middlewares
const apiLimiter = require('./middleware/rateLimiter');
const errorHandler = require('./middleware/errorHandler');
const ApiError = require('./utils/ApiError');

// Import routes
const authRoutes = require('./routes/authRoutes');
const contentRoutes = require('./routes/contentRoutes');
const moderationRoutes = require('./routes/moderationRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const reportRoutes = require('./routes/reportRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

const app = express();

// Set security HTTP headers globally
app.use(helmet());

// Enable CORS with default settings (Allows all origins in development, restrict in production)
app.use(cors());

// Parse JSON request body with max limit
app.use(express.json({ limit: '10kb' }));

// Prevent MongoDB operator injection
app.use(mongoSanitize());

// Prevent XSS attacks
app.use(xss());

// Prevent HTTP parameter pollution
app.use(hpp());

// Apply rate limiting to all API routes
app.use('/api', apiLimiter);

// Mount Swagger documentation at /api-docs
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Base health check route
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Node.js Express backend is healthy and running.',
    timestamp: new Date(),
  });
});

// Register api endpoints
app.use('/api/auth', authRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/moderation', moderationRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/notifications', notificationRoutes);

// Catch-all route handler for undefined endpoints (returns 404 ApiError)
app.all('*', (req, res, next) => {
  next(new ApiError(404, `Endpoint ${req.originalUrl} not found on this server.`));
});

// Centralized error handling middleware
app.use(errorHandler);

module.exports = app;

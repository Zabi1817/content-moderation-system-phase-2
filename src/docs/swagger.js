const swaggerJsdoc = require('swagger-jsdoc');
const env = require('../config/env');

/**
 * Swagger JSDoc settings and specification generation.
 * Scans path definitions inside the routes folder to output documentation.
 */
const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Intelligent Content Moderation System API',
      version: '1.0.0',
      description: 'Production-ready Phase 1 backend documentation for authentication, content submissions, and machine learning verdicts.',
      contact: {
        name: 'API Support Team',
      },
    },
    servers: [
      {
        url: `http://localhost:${env.port}/api`,
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Input your Bearer token returned on registration or login (e.g. Bearer <token>)',
        },
      },
    },
    security: [],
  },
  apis: ['./src/routes/*.js'], // Scan routes files for endpoint docs JSDoc comments
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;

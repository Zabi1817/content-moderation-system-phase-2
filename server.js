const app = require('./src/app');
const connectDB = require('./src/config/db');
const env = require('./src/config/env');
const { seedKeywordLists } = require('./src/utils/seedKeywords');

const startServer = async () => {
  // Connect to MongoDB
  await connectDB();

  // Seed keywords
  try {
    await seedKeywordLists();
  } catch (error) {
    console.warn(`[WARNING] Keyword seeding failed: ${error.message}`);
  }

  // Start HTTP server listening
  const server = app.listen(env.port, () => {
    console.log(`==================================================`);
    console.log(`  Intelligent Content Moderation System Launched  `);
    console.log(`  Environment: ${env.nodeEnv}                     `);
    console.log(`  Port:        ${env.port}                        `);
    console.log(`  API Docs:    http://localhost:${env.port}/api-docs`);
    console.log(`==================================================`);
  });

  // Handle unhandled promise rejections
  process.on('unhandledRejection', (err) => {
    console.error(`Unhandled Rejection Details: ${err.message}`);
    // Close server & exit process
    server.close(() => {
      process.exit(1);
    });
  });
};

startServer();

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error(`Uncaught Exception Details: ${err.message}`);
  process.exit(1);
});

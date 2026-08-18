import app from './app.js';
import { config } from './config/env.js';
import { prisma } from './config/db.js';

// Server entry point
const server = app.listen(config.port, () => {
  console.log(`🚀 USWA URL Shortener API is running on ${config.baseUrl}`);
  console.log(`📡 Health check available at ${config.baseUrl}/api/health`);
  console.log(`🌍 Environment: ${config.nodeEnv}`);
});

// Graceful shutdown handling
const gracefulShutdown = async (signal) => {
  console.log(`\n🛑 Received ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    console.log('HTTP server closed.');
    try {
      await prisma.$disconnect();
      console.log('Database connections closed.');
    } catch (err) {
      console.error('Error disconnecting database:', err);
    }
    process.exit(0);
  });

  // Force exit if hanging
  setTimeout(() => {
    console.error('Forcefully terminating process after timeout.');
    process.exit(1);
  }, 5000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

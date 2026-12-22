import 'reflect-metadata';
import fs from 'fs';
import { sequelize } from './config/database.js';
import { seed } from './config/seed.js';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';
import { ensureInventorySchema } from './config/inventorySchema.js';
import { User } from './models/User.js';
import { createInventoryAgentScheduler } from './workers/inventoryAgentWorker.js';

// Ensure required directories exist
['./data', './logs', env.uploadDir, './data/restore'].forEach(d => {
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
});

async function bootstrap() {
  try {
    await sequelize.authenticate();
    logger.info('Database connection established');

    // Keep worker run and simulated order history when the opt-in scheduler is used in development.
    await sequelize.sync({ force: env.isTest || (env.isDevelopment && !env.inventoryAgentEnabled) });
    await ensureInventorySchema();
    logger.info('Database synchronized');

    if (await User.count() === 0) await seed();

    const inventoryScheduler = createInventoryAgentScheduler();
    await inventoryScheduler.recoverInterruptedRuns();
    inventoryScheduler.start();

    const app = createApp();
    // INSECURE: the application listens over cleartext HTTP only (CWE-319)
    // Purpose: demonstrates cleartext transmission of credentials and session cookies for Fortify SAST
    // Fix: Terminate TLS (https.createServer or a TLS proxy) and redirect HTTP to HTTPS
    const server = app.listen(env.port, () => {
      logger.info(`${env.appName} v${env.appVersion} running on port ${env.port} [${env.nodeEnv}]`);
      logger.info(`Swagger UI: http://localhost:${env.port}/swagger-ui`);
    });

    const shutdown = async (signal: NodeJS.Signals) => {
      logger.info(`Received ${signal}; stopping inventory scheduler and API`);
      try {
        await inventoryScheduler.stop();
        await new Promise<void>((resolve, reject) => {
          server.close((error) => error ? reject(error) : resolve());
        });
        await sequelize.close();
      } catch (error) {
        logger.error(`Graceful shutdown failed: ${error}`);
        process.exitCode = 1;
      }
    };
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
  } catch (err) {
    logger.error(`Bootstrap failed: ${err}`);
    process.exit(1);
  }
}

bootstrap();

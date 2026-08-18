import { PrismaClient } from '@prisma/client';
import { config } from './env.js';

let prismaInstance;

if (config.isProduction) {
  prismaInstance = new PrismaClient({
    datasources: {
      db: {
        url: config.databaseUrl,
      },
    },
  });
} else {
  if (!global.__prisma) {
    global.__prisma = new PrismaClient({
      datasources: {
        db: {
          url: config.databaseUrl,
        },
      },
      log: config.isTest ? [] : ['query', 'error', 'warn'],
    });
  }
  prismaInstance = global.__prisma;
}

export const prisma = prismaInstance;
export default prisma;

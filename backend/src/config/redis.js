import Redis from 'ioredis';
import { config } from './env.js';

let redis = null;
let isRedisAvailable = false;

// Do not connect automatically during testing unless explicitly enabled
if (!config.isTest || process.env.ENABLE_TEST_REDIS === 'true') {
  try {
    redis = new Redis(config.redisUrl, {
      maxRetriesPerRequest: 2,
      retryStrategy(times) {
        if (times > 5) {
          return null;
        }
        return Math.min(times * 200, 2000);
      },
      enableOfflineQueue: false,
      lazyConnect: true,
    });

    redis.on('connect', () => {
      isRedisAvailable = true;
      if (!config.isTest) {
        console.log('✅ Connected to Redis successfully');
      }
    });

    redis.on('ready', () => {
      isRedisAvailable = true;
    });

    redis.on('error', (err) => {
      isRedisAvailable = false;
      if (!config.isTest) {
        console.warn('⚠️  Redis connection warning/error (falling back to direct DB):', err.message);
      }
    });

    redis.on('close', () => {
      isRedisAvailable = false;
    });

    // Initiate non-blocking connection
    redis.connect().catch((err) => {
      isRedisAvailable = false;
      if (!config.isTest) {
        console.warn('⚠️  Initial Redis connection failed (cache will operate in fallback mode):', err.message);
      }
    });
  } catch (err) {
    isRedisAvailable = false;
    if (!config.isTest) {
      console.warn('⚠️  Redis initialization exception:', err.message);
    }
  }
}

export const getRedisClient = () => redis;
export const isCacheAvailable = () => isRedisAvailable && redis?.status === 'ready';
export default redis;

import redis, { isCacheAvailable } from '../config/redis.js';
import { config } from '../config/env.js';

const LINK_KEY_PREFIX = 'link:';

export const cacheService = {
  /**
   * Get value from Redis.
   * @param {string} key
   * @returns {Promise<any|null>}
   */
  async get(key) {
    if (!isCacheAvailable() || !redis) return null;
    try {
      const data = await redis.get(key);
      if (!data) return null;
      return JSON.parse(data);
    } catch (err) {
      console.warn(`[CacheService] Redis GET error for key ${key}:`, err.message);
      return null;
    }
  },

  /**
   * Set key-value with TTL in Redis.
   * @param {string} key
   * @param {any} value
   * @param {number} [ttlSeconds]
   * @returns {Promise<boolean>}
   */
  async set(key, value, ttlSeconds = config.redisTtlSeconds) {
    if (!isCacheAvailable() || !redis) return false;
    try {
      const serialized = JSON.stringify(value);
      if (ttlSeconds) {
        await redis.set(key, serialized, 'EX', ttlSeconds);
      } else {
        await redis.set(key, serialized);
      }
      return true;
    } catch (err) {
      console.warn(`[CacheService] Redis SET error for key ${key}:`, err.message);
      return false;
    }
  },

  /**
   * Delete key from Redis.
   * @param {string} key
   * @returns {Promise<boolean>}
   */
  async del(key) {
    if (!isCacheAvailable() || !redis) return false;
    try {
      await redis.del(key);
      return true;
    } catch (err) {
      console.warn(`[CacheService] Redis DEL error for key ${key}:`, err.message);
      return false;
    }
  },

  /**
   * Get cached link details by shortCode.
   * @param {string} shortCode
   * @returns {Promise<{ id: string, originalUrl: string, userId: string|null }|null>}
   */
  async getLink(shortCode) {
    return this.get(`${LINK_KEY_PREFIX}${shortCode}`);
  },

  /**
   * Cache link details by shortCode (Write-through / Cache-aside).
   * @param {string} shortCode
   * @param {{ id: string, originalUrl: string, userId: string|null }} linkData
   * @returns {Promise<boolean>}
   */
  async setLink(shortCode, linkData) {
    return this.set(`${LINK_KEY_PREFIX}${shortCode}`, {
      id: linkData.id,
      originalUrl: linkData.originalUrl,
      userId: linkData.userId || null,
    });
  },

  /**
   * Invalidate cached link.
   * @param {string} shortCode
   * @returns {Promise<boolean>}
   */
  async invalidateLink(shortCode) {
    return this.del(`${LINK_KEY_PREFIX}${shortCode}`);
  },
};

export default cacheService;

import rateLimit from 'express-rate-limit';
import { config } from '../config/env.js';

/**
 * Rate limiter for URL shortening:
 * - 20 requests per IP per 1 hour for anonymous users
 * - Authenticated users bypass this limit
 */
export const shortenRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: (req) => {
    // Authenticated users get 500 requests / hour, anonymous get 20
    if (req.user && req.user.id) {
      return 500;
    }
    return 20;
  },
  skip: (req) => {
    // In test environment, skip unless testing rate limiting explicitly
    if (config.isTest && process.env.TEST_RATE_LIMIT !== 'true') {
      return true;
    }
    return false;
  },
  standardHeaders: true, // Return RateLimit-* headers
  legacyHeaders: false, // Disable X-RateLimit-* headers
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Rate limit exceeded: Max 20 shortened URLs per hour for anonymous users. Create a free account for higher limits!',
      },
    });
  },
});

/**
 * General API rate limiter for auth routes (prevent brute force)
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // 30 requests per 15 minutes
  skip: () => config.isTest,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many authentication attempts. Please try again later.',
      },
    });
  },
});

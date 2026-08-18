import { Router } from 'express';
import { linkController } from '../controllers/link.controller.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import { shortenRateLimiter } from '../middleware/rateLimiter.js';
import { validate, shortenSchema } from '../middleware/validate.js';

const router = Router();

// POST /api/shorten (Optional auth + rate limiting)
router.post(
  '/shorten',
  optionalAuth,
  shortenRateLimiter,
  validate(shortenSchema),
  linkController.shorten
);

// GET /api/links (Requires auth - list user links)
router.get(
  '/links',
  requireAuth,
  linkController.listUserLinks
);

// GET /api/analytics/:shortCode (Optional auth for ownership verification)
router.get(
  '/analytics/:shortCode',
  optionalAuth,
  linkController.getAnalytics
);

export default router;

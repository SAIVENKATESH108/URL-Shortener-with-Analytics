import { linkService } from '../services/link.service.js';
import { analyticsService } from '../services/analytics.service.js';

export const linkController = {
  /**
   * POST /api/shorten
   * Shorten a long URL.
   */
  async shorten(req, res, next) {
    try {
      const { url } = req.validatedBody;
      const userId = req.user ? req.user.id : null;

      const result = await linkService.shortenLink({
        originalUrl: url,
        userId,
      });

      res.status(result.isExisting ? 200 : 201).json({
        success: true,
        message: result.isExisting
          ? 'Existing short link retrieved.'
          : 'Short link created successfully.',
        data: result,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/links
   * List all links created by the authenticated user with click counts.
   */
  async listUserLinks(req, res, next) {
    try {
      const userId = req.user.id;
      const links = await linkService.getUserLinks(userId);

      res.status(200).json({
        success: true,
        data: {
          totalLinks: links.length,
          links,
        },
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/analytics/:shortCode
   * Return click count, click-over-time (30 days), top referrers, browser/OS breakdown.
   */
  async getAnalytics(req, res, next) {
    try {
      const { shortCode } = req.params;
      const userId = req.user ? req.user.id : null;

      const analytics = await analyticsService.getLinkAnalytics(shortCode, userId);

      res.status(200).json({
        success: true,
        data: analytics,
      });
    } catch (err) {
      next(err);
    }
  },
};

export default linkController;

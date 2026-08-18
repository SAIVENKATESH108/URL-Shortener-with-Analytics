import { linkService } from '../services/link.service.js';
import { analyticsService } from '../services/analytics.service.js';
import { config } from '../config/env.js';

export const redirectController = {
  /**
   * GET /:shortCode
   * Lookup long URL (Redis first, fallback to DB), asynchronously log click analytics, and redirect.
   */
  async redirect(req, res, next) {
    try {
      const { shortCode } = req.params;

      // Ignore standard browser asset probes that might clash with root short codes
      if (
        shortCode === 'favicon.ico' ||
        shortCode === 'robots.txt' ||
        shortCode === 'sitemap.xml' ||
        shortCode === 'api'
      ) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Resource not found.',
          },
        });
      }

      // 1. Fetch link (Redis Cache first, fallback to Postgres)
      const { link, source } = await linkService.getLinkByShortCode(shortCode);

      if (!link) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'LINK_NOT_FOUND',
            message: `The short link '${shortCode}' does not exist or has expired.`,
          },
        });
      }

      // 2. Asynchronously log click metadata (non-blocking)
      const userAgent = req.headers['user-agent'] || '';
      const referrer = req.headers['referer'] || req.headers['referrer'] || '';
      const forwardedIp = req.headers['x-forwarded-for'];
      const ip = (typeof forwardedIp === 'string' ? forwardedIp.split(',')[0].trim() : req.ip) || '';

      analyticsService.logClickAsync({
        linkId: link.id,
        userAgent,
        referrer,
        ip,
      });

      // 3. Set Cache diagnostic header
      res.setHeader('X-Cache-Status', source === 'cache' ? 'HIT' : 'MISS');

      // 4. Perform HTTP redirect
      return res.redirect(config.redirectStatus, link.originalUrl);
    } catch (err) {
      next(err);
    }
  },
};

export default redirectController;

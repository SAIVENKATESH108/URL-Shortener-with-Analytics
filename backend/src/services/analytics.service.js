import { prisma } from '../config/db.js';
import { parseUserAgent, normalizeReferrer } from '../utils/userAgent.js';

export const analyticsService = {
  /**
   * Asynchronously record a click event without blocking HTTP redirects.
   *
   * @param {{ linkId: string, userAgent?: string, referrer?: string, ip?: string }}
   */
  logClickAsync({ linkId, userAgent = '', referrer = '', ip = '' }) {
    // Non-blocking asynchronous execution
    setImmediate(async () => {
      try {
        const { browser, os } = parseUserAgent(userAgent);
        const cleanReferrer = normalizeReferrer(referrer);

        await prisma.click.create({
          data: {
            linkId,
            referrer: cleanReferrer,
            userAgent: userAgent ? userAgent.slice(0, 500) : null,
            browser,
            os,
            ip: ip ? ip.slice(0, 45) : null,
          },
        });
      } catch (err) {
        console.error(`[AnalyticsService] Failed to record click for linkId ${linkId}:`, err.message);
      }
    });
  },

  /**
   * Fetch aggregated analytics for a shortCode.
   *
   * @param {string} shortCode
   * @param {string|null} requestingUserId
   * @returns {Promise<object>}
   */
  async getLinkAnalytics(shortCode, requestingUserId = null) {
    const link = await prisma.link.findUnique({
      where: { shortCode },
      select: {
        id: true,
        shortCode: true,
        originalUrl: true,
        userId: true,
        createdAt: true,
        _count: {
          select: { clicks: true },
        },
      },
    });

    if (!link) {
      const error = new Error('Short link not found.');
      error.statusCode = 404;
      error.code = 'NOT_FOUND';
      throw error;
    }

    // Owner authorization check
    if (link.userId && link.userId !== requestingUserId) {
      const error = new Error('You do not have permission to view analytics for this link.');
      error.statusCode = 403;
      error.code = 'FORBIDDEN';
      throw error;
    }

    // Date range: last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
    thirtyDaysAgo.setHours(0, 0, 0, 0);

    const clicks = await prisma.click.findMany({
      where: {
        linkId: link.id,
        timestamp: {
          gte: thirtyDaysAgo,
        },
      },
      select: {
        id: true,
        timestamp: true,
        referrer: true,
        browser: true,
        os: true,
      },
      orderBy: { timestamp: 'asc' },
    });

    // 1. Daily Buckets (Continuous 30-day timeline)
    const dailyMap = new Map();
    const today = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      dailyMap.set(dateStr, 0);
    }

    // 2. Referrers, Browsers, OS frequency counters
    const referrerMap = new Map();
    const browserMap = new Map();
    const osMap = new Map();

    for (const click of clicks) {
      // Daily bucket
      const dateStr = click.timestamp.toISOString().split('T')[0];
      if (dailyMap.has(dateStr)) {
        dailyMap.set(dateStr, dailyMap.get(dateStr) + 1);
      }

      // Referrer
      const ref = click.referrer || 'Direct / None';
      referrerMap.set(ref, (referrerMap.get(ref) || 0) + 1);

      // Browser
      const br = click.browser || 'Other';
      browserMap.set(br, (browserMap.get(br) || 0) + 1);

      // OS
      const os = click.os || 'Other';
      osMap.set(os, (osMap.get(os) || 0) + 1);
    }

    const clicksOverTime = Array.from(dailyMap.entries()).map(([date, count]) => ({
      date,
      clicks: count,
    }));

    const topReferrers = Array.from(referrerMap.entries())
      .map(([referrer, count]) => ({ referrer, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const browserBreakdown = Array.from(browserMap.entries())
      .map(([browser, count]) => ({ browser, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const osBreakdown = Array.from(osMap.entries())
      .map(([os, count]) => ({ os, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return {
      link: {
        id: link.id,
        shortCode: link.shortCode,
        originalUrl: link.originalUrl,
        createdAt: link.createdAt,
        isOwner: link.userId === requestingUserId,
      },
      totalClicks: link._count.clicks,
      clicksLast30Days: clicks.length,
      clicksOverTime,
      topReferrers,
      browserBreakdown,
      osBreakdown,
    };
  },
};

export default analyticsService;

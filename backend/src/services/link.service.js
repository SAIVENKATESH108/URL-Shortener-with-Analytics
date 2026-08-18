import { prisma } from '../config/db.js';
import { generateBase62Code } from '../utils/base62.js';
import { cacheService } from './cache.service.js';
import { config } from '../config/env.js';

export const linkService = {
  /**
   * Shorten a URL. If the same user/session already shortened this URL,
   * returns the existing short link. Otherwise creates a new 6-char code.
   *
   * @param {{ originalUrl: string, userId?: string|null }}
   * @returns {Promise<{ id: string, shortCode: string, originalUrl: string, shortUrl: string, isExisting: boolean, createdAt: Date }>}
   */
  async shortenLink({ originalUrl, userId = null }) {
    const trimmedUrl = originalUrl.trim();

    // 1. Check for existing link created by this user / anonymous session
    const existingLink = await prisma.link.findFirst({
      where: {
        originalUrl: trimmedUrl,
        userId: userId || null,
      },
    });

    if (existingLink) {
      // Ensure it is cached in Redis
      await cacheService.setLink(existingLink.shortCode, existingLink);

      return {
        id: existingLink.id,
        shortCode: existingLink.shortCode,
        originalUrl: existingLink.originalUrl,
        shortUrl: `${config.baseUrl}/${existingLink.shortCode}`,
        userId: existingLink.userId,
        isExisting: true,
        createdAt: existingLink.createdAt,
      };
    }

    // 2. Generate unique 6-character Base62 short code
    let shortCode = '';
    let isUnique = false;
    let attempts = 0;
    const maxAttempts = 10;

    while (!isUnique && attempts < maxAttempts) {
      attempts++;
      shortCode = generateBase62Code(6);

      const collision = await prisma.link.findUnique({
        where: { shortCode },
        select: { id: true },
      });

      if (!collision) {
        isUnique = true;
      }
    }

    if (!isUnique) {
      const error = new Error('Failed to generate a unique short code. Please try again.');
      error.statusCode = 500;
      error.code = 'SHORT_CODE_GENERATION_FAILED';
      throw error;
    }

    // 3. Save to database
    const newLink = await prisma.link.create({
      data: {
        shortCode,
        originalUrl: trimmedUrl,
        userId: userId || null,
      },
    });

    // 4. Write-Through Caching: Save to Redis immediately
    await cacheService.setLink(shortCode, newLink);

    return {
      id: newLink.id,
      shortCode: newLink.shortCode,
      originalUrl: newLink.originalUrl,
      shortUrl: `${config.baseUrl}/${newLink.shortCode}`,
      userId: newLink.userId,
      isExisting: false,
      createdAt: newLink.createdAt,
    };
  },

  /**
   * Find link by shortCode with Cache-Aside strategy:
   * 1. Query Redis
   * 2. On Miss, Query PostgreSQL and write back to Redis
   *
   * @param {string} shortCode
   * @returns {Promise<{ link: object|null, source: 'cache'|'database'|'none' }>}
   */
  async getLinkByShortCode(shortCode) {
    // 1. Check Redis Cache
    const cached = await cacheService.getLink(shortCode);
    if (cached) {
      return { link: cached, source: 'cache' };
    }

    // 2. Database Lookup
    const dbLink = await prisma.link.findUnique({
      where: { shortCode },
      select: {
        id: true,
        shortCode: true,
        originalUrl: true,
        userId: true,
        createdAt: true,
      },
    });

    if (!dbLink) {
      return { link: null, source: 'none' };
    }

    // 3. Populate Redis Cache
    await cacheService.setLink(shortCode, dbLink);

    return { link: dbLink, source: 'database' };
  },

  /**
   * List all links created by a specific user with total click counts.
   *
   * @param {string} userId
   * @returns {Promise<Array<object>>}
   */
  async getUserLinks(userId) {
    const links = await prisma.link.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        shortCode: true,
        originalUrl: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: { clicks: true },
        },
      },
    });

    return links.map((link) => ({
      id: link.id,
      shortCode: link.shortCode,
      originalUrl: link.originalUrl,
      shortUrl: `${config.baseUrl}/${link.shortCode}`,
      totalClicks: link._count.clicks,
      createdAt: link.createdAt,
      updatedAt: link.updatedAt,
    }));
  },
};

export default linkService;

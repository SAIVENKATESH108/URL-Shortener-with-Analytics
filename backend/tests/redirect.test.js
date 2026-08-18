import { jest } from '@jest/globals';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/config/db.js';
import cacheService from '../src/services/cache.service.js';
import analyticsService from '../src/services/analytics.service.js';

describe('GET /:shortCode (Redirect)', () => {
  const dummyLink = {
    id: 'link-redirect-123',
    shortCode: 'abc123',
    originalUrl: 'https://developer.mozilla.org/en-US/',
    userId: null,
    createdAt: new Date(),
  };

  beforeEach(() => {
    jest.restoreAllMocks();
  });

  test('1. Should redirect to target URL on database hit and return 301/302', async () => {
    // Cache miss, fallback to database
    jest.spyOn(cacheService, 'getLink').mockResolvedValue(null);
    jest.spyOn(cacheService, 'setLink').mockResolvedValue(true);
    jest.spyOn(prisma.link, 'findUnique').mockResolvedValue(dummyLink);
    const logSpy = jest.spyOn(analyticsService, 'logClickAsync').mockImplementation(() => {});

    const res = await request(app)
      .get('/abc123')
      .set('User-Agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)')
      .set('Referer', 'https://twitter.com');

    expect(res.status).toBe(301);
    expect(res.headers.location).toBe(dummyLink.originalUrl);
    expect(res.headers['x-cache-status']).toBe('MISS');
    expect(logSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        linkId: dummyLink.id,
      })
    );
  });

  test('2. Should redirect directly from Redis cache (Cache HIT)', async () => {
    // Cache hit
    jest.spyOn(cacheService, 'getLink').mockResolvedValue(dummyLink);
    const dbSpy = jest.spyOn(prisma.link, 'findUnique');
    const logSpy = jest.spyOn(analyticsService, 'logClickAsync').mockImplementation(() => {});

    const res = await request(app).get('/abc123');

    expect(res.status).toBe(301);
    expect(res.headers.location).toBe(dummyLink.originalUrl);
    expect(res.headers['x-cache-status']).toBe('HIT');
    expect(dbSpy).not.toHaveBeenCalled(); // Fast-path Redis bypass
    expect(logSpy).toHaveBeenCalled();
  });

  test('3. Should return 404 if short code does not exist', async () => {
    jest.spyOn(cacheService, 'getLink').mockResolvedValue(null);
    jest.spyOn(prisma.link, 'findUnique').mockResolvedValue(null);

    const res = await request(app).get('/non999');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('LINK_NOT_FOUND');
  });
});

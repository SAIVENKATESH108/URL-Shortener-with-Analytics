import { jest } from '@jest/globals';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/config/db.js';
import cacheService from '../src/services/cache.service.js';

describe('Rate Limiting (POST /api/shorten)', () => {
  beforeAll(() => {
    process.env.TEST_RATE_LIMIT = 'true';
  });

  afterAll(() => {
    delete process.env.TEST_RATE_LIMIT;
  });

  beforeEach(() => {
    jest.spyOn(cacheService, 'setLink').mockResolvedValue(true);
    jest.spyOn(prisma.link, 'findFirst').mockResolvedValue(null);
    jest.spyOn(prisma.link, 'findUnique').mockResolvedValue(null);
    jest.spyOn(prisma.link, 'create').mockImplementation(async ({ data }) => ({
      id: `link-${Date.now()}`,
      shortCode: data.shortCode,
      originalUrl: data.originalUrl,
      userId: null,
      createdAt: new Date(),
    }));
  });

  test('Should enforce rate limit (max 20 requests per hour for anonymous IP)', async () => {
    // Send 20 requests
    for (let i = 0; i < 20; i++) {
      const res = await request(app)
        .post('/api/shorten')
        .send({ url: `https://example.com/page/${i}` });
      expect(res.status).toBe(201);
    }

    // 21st request must trigger 429 Too Many Requests
    const blockedRes = await request(app)
      .post('/api/shorten')
      .send({ url: 'https://example.com/page/blocked' });

    expect(blockedRes.status).toBe(429);
    expect(blockedRes.body.success).toBe(false);
    expect(blockedRes.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
  });
});

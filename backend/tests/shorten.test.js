import { jest } from '@jest/globals';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/config/db.js';
import cacheService from '../src/services/cache.service.js';

describe('POST /api/shorten', () => {
  let mockLinks = [];

  beforeEach(() => {
    mockLinks = [];
    jest.restoreAllMocks();

    // Mock Redis cache service to avoid external dependencies during unit tests
    jest.spyOn(cacheService, 'get').mockResolvedValue(null);
    jest.spyOn(cacheService, 'set').mockResolvedValue(true);
    jest.spyOn(cacheService, 'getLink').mockResolvedValue(null);
    jest.spyOn(cacheService, 'setLink').mockResolvedValue(true);

    // Mock Prisma link methods
    jest.spyOn(prisma.link, 'findFirst').mockImplementation(async ({ where }) => {
      return (
        mockLinks.find(
          (l) =>
            l.originalUrl === where.originalUrl &&
            (where.userId ? l.userId === where.userId : l.userId === null)
        ) || null
      );
    });

    jest.spyOn(prisma.link, 'findUnique').mockImplementation(async ({ where }) => {
      return mockLinks.find((l) => l.shortCode === where.shortCode) || null;
    });

    jest.spyOn(prisma.link, 'create').mockImplementation(async ({ data }) => {
      const created = {
        id: `link-${Date.now()}-${Math.random()}`,
        shortCode: data.shortCode,
        originalUrl: data.originalUrl,
        userId: data.userId || null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockLinks.push(created);
      return created;
    });
  });

  afterAll(async () => {
    jest.restoreAllMocks();
  });

  test('1. Should successfully shorten a valid URL and return a 6-character short code', async () => {
    const res = await request(app)
      .post('/api/shorten')
      .send({ url: 'https://github.com/google-deepmind' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toBeDefined();
    expect(res.body.data.shortCode).toHaveLength(6);
    expect(res.body.data.originalUrl).toBe('https://github.com/google-deepmind');
    expect(res.body.data.shortUrl).toContain(res.body.data.shortCode);
    expect(res.body.data.isExisting).toBe(false);
  });

  test('2. Should return existing shortCode if the same URL is shortened by the same anonymous user', async () => {
    // First creation
    const firstRes = await request(app)
      .post('/api/shorten')
      .send({ url: 'https://example.com/docs/api' });

    expect(firstRes.status).toBe(201);
    const originalShortCode = firstRes.body.data.shortCode;

    // Second request with exact same URL
    const secondRes = await request(app)
      .post('/api/shorten')
      .send({ url: 'https://example.com/docs/api' });

    expect(secondRes.status).toBe(200);
    expect(secondRes.body.data.shortCode).toBe(originalShortCode);
    expect(secondRes.body.data.isExisting).toBe(true);
  });

  test('3. Should reject an invalid URL missing protocol or malformed', async () => {
    const res = await request(app)
      .post('/api/shorten')
      .send({ url: 'not-a-valid-url' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toBeDefined();
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('4. Should reject empty payload or javascript: schemes', async () => {
    const resEmpty = await request(app)
      .post('/api/shorten')
      .send({});

    expect(resEmpty.status).toBe(400);

    const resScript = await request(app)
      .post('/api/shorten')
      .send({ url: 'javascript:alert(1)' });

    expect(resScript.status).toBe(400);
  });
});

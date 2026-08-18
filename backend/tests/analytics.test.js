import { jest } from '@jest/globals';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/config/db.js';
import { authService } from '../src/services/auth.service.js';

describe('GET /api/analytics/:shortCode', () => {
  const userA = { id: 'user-a-111', email: 'userA@example.com' };
  const userB = { id: 'user-b-222', email: 'userB@example.com' };

  const linkOwnedByA = {
    id: 'link-owned-by-a',
    shortCode: 'userA1',
    originalUrl: 'https://github.com/my-repo',
    userId: userA.id,
    createdAt: new Date(),
    _count: { clicks: 3 },
  };

  const sampleClicks = [
    {
      id: 'c1',
      linkId: 'link-owned-by-a',
      timestamp: new Date(),
      referrer: 'twitter.com',
      browser: 'Chrome 120',
      os: 'Windows 10',
    },
    {
      id: 'c2',
      linkId: 'link-owned-by-a',
      timestamp: new Date(),
      referrer: 'twitter.com',
      browser: 'Chrome 120',
      os: 'Windows 10',
    },
    {
      id: 'c3',
      linkId: 'link-owned-by-a',
      timestamp: new Date(),
      referrer: 'Direct / None',
      browser: 'Safari 17',
      os: 'macOS',
    },
  ];

  beforeEach(() => {
    jest.restoreAllMocks();
  });

  test('1. Owner should successfully fetch click count and analytics breakdown', async () => {
    const tokenA = authService.signToken(userA);

    jest.spyOn(prisma.link, 'findUnique').mockResolvedValue(linkOwnedByA);
    jest.spyOn(prisma.click, 'findMany').mockResolvedValue(sampleClicks);

    const res = await request(app)
      .get('/api/analytics/userA1')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.totalClicks).toBe(3);
    expect(res.body.data.clicksOverTime).toHaveLength(30); // 30-day timeline
    expect(res.body.data.topReferrers).toEqual(
      expect.arrayContaining([
        { referrer: 'twitter.com', count: 2 },
        { referrer: 'Direct / None', count: 1 },
      ])
    );
    expect(res.body.data.browserBreakdown).toEqual(
      expect.arrayContaining([
        { browser: 'Chrome 120', count: 2 },
        { browser: 'Safari 17', count: 1 },
      ])
    );
  });

  test('2. Another user should be forbidden (403) from viewing private analytics', async () => {
    const tokenB = authService.signToken(userB);

    jest.spyOn(prisma.link, 'findUnique').mockResolvedValue(linkOwnedByA);

    const res = await request(app)
      .get('/api/analytics/userA1')
      .set('Authorization', `Bearer ${tokenB}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  test('3. Should return 404 if link does not exist', async () => {
    jest.spyOn(prisma.link, 'findUnique').mockResolvedValue(null);

    const res = await request(app).get('/api/analytics/invalid999');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});

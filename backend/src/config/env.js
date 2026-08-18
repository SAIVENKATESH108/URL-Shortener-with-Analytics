import dotenv from 'dotenv';
dotenv.config({ override: true });

function resolveRedisUrl() {
  const rawUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  const token = process.env.REDIS_TOKEN;

  if (rawUrl.startsWith('https://') || rawUrl.startsWith('http://')) {
    try {
      const urlObj = new URL(rawUrl);
      const host = urlObj.hostname;
      const port = urlObj.port || '6379';
      if (token) {
        return `rediss://default:${token}@${host}:${port}`;
      }
      return `rediss://${host}:${port}`;
    } catch {
      return rawUrl;
    }
  }
  return rawUrl;
}

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  baseUrl: process.env.BASE_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:5000'),
  corsOrigin: process.env.CORS_ORIGIN || '*',
  databaseUrl: process.env.DATABASE_URL || 'postgresql://postgres:postgrespassword@localhost:5432/uswa_db?schema=public',
  redisUrl: resolveRedisUrl(),
  redisToken: process.env.REDIS_TOKEN || '',
  jwtSecret: process.env.JWT_SECRET || 'uswa_default_jwt_secret_dev_key_replace_in_prod_32',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  redirectStatus: parseInt(process.env.REDIRECT_STATUS || '301', 10),
  redisTtlSeconds: 60 * 60 * 24 * 7, // 7 days
};

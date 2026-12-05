import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { parseAllowedOrigins } from './config/env.js';
import app from './index.js';

describe('Vercel Express entrypoint (src/index.ts)', () => {
  const originalVercel = process.env.VERCEL;
  const originalMongo = process.env.MONGODB_URI;

  afterEach(() => {
    if (originalVercel === undefined) {
      delete process.env.VERCEL;
    } else {
      process.env.VERCEL = originalVercel;
    }

    if (originalMongo === undefined) {
      delete process.env.MONGODB_URI;
    } else {
      process.env.MONGODB_URI = originalMongo;
    }
  });

  it('parses single and comma-separated allowed origins without duplicates', () => {
    expect(parseAllowedOrigins('https://routine-orpin.vercel.app', '')).toEqual([
      'https://routine-orpin.vercel.app',
    ]);
    expect(
      parseAllowedOrigins(
        'https://routine-orpin.vercel.app',
        ' https://routine-saja.vercel.app , https://routine-orpin.vercel.app , ',
      ),
    ).toEqual(['https://routine-orpin.vercel.app', 'https://routine-saja.vercel.app']);
  });

  it('returns 503 degraded health and clean 503 API error on Vercel when MONGODB_URI is unset', async () => {
    process.env.VERCEL = '1';
    delete process.env.MONGODB_URI;

    const healthResponse = await request(app).get('/api/v1/health');
    expect(healthResponse.status).toBe(503);
    expect(healthResponse.body).toMatchObject({
      status: 'degraded',
      service: 'routine-api',
      dependencies: { database: 'unavailable' },
    });

    const apiResponse = await request(app)
      .post('/api/v1/auth/signin')
      .send({ email: 'user@example.com', password: 'Password123!' });
    expect(apiResponse.status).toBe(503);
    expect(apiResponse.body).toMatchObject({
      error: {
        code: 'DATABASE_UNAVAILABLE',
      },
    });
  });
});

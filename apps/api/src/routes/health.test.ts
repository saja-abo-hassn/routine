import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { createHealthController } from '../controllers/health-controller.js';

describe('GET /api/v1/health', () => {
  const webOrigin = 'http://localhost:5173';

  it('returns 200 when MongoDB is connected', async () => {
    const app = createApp({
      webOrigin,
      enableRequestLogger: false,
      healthCheck: createHealthController(() => 'connected'),
    });
    const response = await request(app).get('/api/v1/health');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      status: 'ok',
      service: 'routine-api',
      dependencies: { database: 'connected' },
    });
  });

  it('returns 503 without exposing connection strings when MongoDB is unavailable', async () => {
    const app = createApp({
      webOrigin,
      enableRequestLogger: false,
      healthCheck: createHealthController(() => {
        throw new Error('mongodb://secret:password@127.0.0.1:27017/routine');
      }),
    });
    const response = await request(app).get('/api/v1/health');
    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({
      status: 'degraded',
      dependencies: { database: 'unavailable' },
    });
    expect(JSON.stringify(response.body)).not.toMatch(/secret|password|mongodb/i);
  });
});

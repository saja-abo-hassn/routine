import { describe, expect, it } from 'vitest';
import { HealthResponseSchema } from './health.js';

const checkedAt = '2026-12-04T12:00:00.000Z';

describe('HealthResponseSchema', () => {
  it('accepts a ready response only with a connected database', () => {
    expect(
      HealthResponseSchema.safeParse({
        status: 'ok',
        service: 'routine-api',
        dependencies: { database: 'connected' },
        checkedAt,
      }).success,
    ).toBe(true);
  });

  it('accepts degraded responses when the database is unavailable', () => {
    expect(
      HealthResponseSchema.safeParse({
        status: 'degraded',
        service: 'routine-api',
        dependencies: { database: 'unavailable' },
        checkedAt,
      }).success,
    ).toBe(true);
  });

  it('rejects contradictory readiness and invalid timestamps', () => {
    expect(
      HealthResponseSchema.safeParse({
        status: 'ok',
        service: 'routine-api',
        dependencies: { database: 'unavailable' },
        checkedAt,
      }).success,
    ).toBe(false);
    expect(
      HealthResponseSchema.safeParse({
        status: 'degraded',
        service: 'routine-api',
        dependencies: { database: 'unavailable' },
        checkedAt: 'not-a-date',
      }).success,
    ).toBe(false);
  });
});

import { z } from 'zod';

export const HealthResponseSchema = z
  .object({
    status: z.enum(['ok', 'degraded']),
    service: z.literal('routine-api'),
    dependencies: z.object({ database: z.enum(['connected', 'unavailable']) }),
    checkedAt: z.iso.datetime(),
  })
  .superRefine((response, context) => {
    const isReady = response.dependencies.database === 'connected';
    if ((response.status === 'ok') !== isReady) {
      context.addIssue({
        code: 'custom',
        path: ['status'],
        message: 'status must match database readiness',
      });
    }
  });

export type HealthResponse = z.infer<typeof HealthResponseSchema>;

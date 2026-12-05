import { z } from 'zod';

export const PreferenceSchema = z.object({
  language: z.enum(['ar', 'en']),
  theme: z.enum(['light', 'dark']),
  version: z.literal(1),
});

export type Preference = z.infer<typeof PreferenceSchema>;

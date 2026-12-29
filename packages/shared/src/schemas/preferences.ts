import { z } from 'zod';

export const ThemePreferenceSchema = z.enum(['light', 'sunset', 'dark', 'auto']);
export const ResolvedThemeSchema = z.enum(['light', 'sunset', 'dark']);

export const PreferenceSchema = z.object({
  language: z.enum(['ar', 'en']),
  theme: ThemePreferenceSchema,
  version: z.literal(1),
});

export type ThemePreference = z.infer<typeof ThemePreferenceSchema>;
export type ResolvedTheme = z.infer<typeof ResolvedThemeSchema>;
export type Preference = z.infer<typeof PreferenceSchema>;

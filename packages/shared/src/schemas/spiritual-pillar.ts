import { z } from 'zod';
import { DateKeySchema } from './common.js';

export const AdhkarCategorySchema = z.enum(['morning', 'evening', 'sleep']);
export type AdhkarCategory = z.infer<typeof AdhkarCategorySchema>;

export const UpdateAdhkarCounterSchema = z.object({
  category: AdhkarCategorySchema,
  dhikrId: z.string().trim().min(1).max(64),
  action: z.enum(['increment', 'complete', 'reset']).default('increment'),
});

export const QuranDimensionsSchema = z
  .object({
    read: z.boolean().default(false),
    memorized: z.boolean().default(false),
    understood: z.boolean().default(false),
  })
  .refine((dims) => dims.read || dims.memorized || dims.understood, {
    message: 'Select at least one Quran dimension (read, memorized, or understood)',
  });

export const CreateQuranProgressSchema = z
  .object({
    dateKey: DateKeySchema,
    surahNumber: z.number().int().min(1).max(114),
    surahName: z.string().trim().min(1).max(80),
    fromAyah: z.number().int().min(1).max(286),
    toAyah: z.number().int().min(1).max(286),
    dimensions: QuranDimensionsSchema,
    pagesCount: z.number().min(0.25).max(604).optional(),
    notes: z.string().trim().max(500).optional(),
    completed: z.boolean().optional(),
  })
  .refine((data) => data.toAyah >= data.fromAyah, {
    path: ['toAyah'],
    message: 'Ending Ayah must be greater than or equal to starting Ayah',
  });

export const UpdateQuranProgressSchema = z
  .object({
    surahNumber: z.number().int().min(1).max(114).optional(),
    surahName: z.string().trim().min(1).max(80).optional(),
    fromAyah: z.number().int().min(1).max(286).optional(),
    toAyah: z.number().int().min(1).max(286).optional(),
    dimensions: QuranDimensionsSchema.optional(),
    pagesCount: z.number().min(0.25).max(604).nullable().optional(),
    notes: z.string().trim().max(500).nullable().optional(),
    completed: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  })
  .refine(
    (data) =>
      data.fromAyah === undefined || data.toAyah === undefined || data.toAyah >= data.fromAyah,
    {
      path: ['toAyah'],
      message: 'Ending Ayah must be greater than or equal to starting Ayah',
    },
  );

export const CreateAyahReflectionSchema = z.object({
  surahNumber: z.number().int().min(1).max(114).optional(),
  surahName: z.string().trim().min(1).max(80),
  ayahNumber: z.number().int().min(1).max(286),
  ayahText: z.string().trim().max(1000).optional(),
  reflection: z.string().trim().min(2).max(2000),
  tags: z.array(z.string().trim().min(1).max(32)).max(8).default([]),
  isFavorite: z.boolean().default(false),
});

export const UpdateAyahReflectionSchema = z
  .object({
    ayahText: z.string().trim().max(1000).nullable().optional(),
    reflection: z.string().trim().min(2).max(2000).optional(),
    tags: z.array(z.string().trim().min(1).max(32)).max(8).optional(),
    isFavorite: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  });

export type UpdateAdhkarCounterInput = z.infer<typeof UpdateAdhkarCounterSchema>;
export type CreateQuranProgressInput = z.infer<typeof CreateQuranProgressSchema>;
export type UpdateQuranProgressInput = z.infer<typeof UpdateQuranProgressSchema>;
export type CreateAyahReflectionInput = z.infer<typeof CreateAyahReflectionSchema>;
export type UpdateAyahReflectionInput = z.infer<typeof UpdateAyahReflectionSchema>;

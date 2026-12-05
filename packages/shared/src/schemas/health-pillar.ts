import { z } from 'zod';
import { DateKeySchema } from './common.js';

export const WorkoutTypeSchema = z.enum([
  'strength',
  'cardio',
  'walking',
  'pilates',
  'yoga',
  'hiit',
  'other',
]);
export type WorkoutType = z.infer<typeof WorkoutTypeSchema>;

export const MealSlotKeySchema = z.enum(['breakfast', 'lunch', 'dinner', 'snack1', 'snack2']);
export type MealSlotKey = z.infer<typeof MealSlotKeySchema>;

export const UpsertHealthProfileSchema = z.object({
  heightCm: z.number().min(100).max(250),
  currentWeightKg: z.number().min(25).max(350),
  targetWeightKg: z.number().min(25).max(350),
  workoutDaysPerWeek: z.number().int().min(1).max(7).default(3),
  preferredWorkoutTypes: z.array(WorkoutTypeSchema).min(1).max(7).default(['walking', 'strength']),
});

export const CreateWeightLogSchema = z.object({
  weightKg: z.number().min(25).max(350),
  dateKey: DateKeySchema,
  note: z.string().trim().max(240).optional(),
});

export const MealSlotInputSchema = z.object({
  plannedItems: z.array(z.string().trim().min(1).max(120)).max(15).default([]),
  completed: z.boolean().default(false),
  notes: z.string().trim().max(240).optional(),
});

export const UpsertDailyMealsSchema = z
  .object({
    breakfast: MealSlotInputSchema.optional(),
    lunch: MealSlotInputSchema.optional(),
    dinner: MealSlotInputSchema.optional(),
    snack1: MealSlotInputSchema.optional(),
    snack2: MealSlotInputSchema.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one meal slot must be updated',
  });

const WorkoutVideoUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) => {
      if (value === '') return true;
      try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Video URL must be a valid http:// or https:// URL' },
  );

export const CreateWorkoutLogSchema = z.object({
  dateKey: DateKeySchema,
  title: z.string().trim().min(1).max(120),
  workoutType: WorkoutTypeSchema,
  durationMinutes: z.number().int().min(5).max(360),
  completed: z.boolean().default(false),
  notes: z.string().trim().max(240).optional(),
  videoUrl: WorkoutVideoUrlSchema.transform((val) => (val === '' ? undefined : val)).optional(),
});

export const UpdateWorkoutLogSchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    workoutType: WorkoutTypeSchema.optional(),
    durationMinutes: z.number().int().min(5).max(360).optional(),
    completed: z.boolean().optional(),
    notes: z.string().trim().max(240).optional(),
    videoUrl: WorkoutVideoUrlSchema.nullable()
      .transform((val) => (val === '' ? null : val))
      .optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  });

export const WorkoutLogResponseSchema = z.object({
  id: z.string().min(1),
  dateKey: DateKeySchema,
  monthKey: z.string().regex(/^\d{4}-\d{2}$/),
  title: z.string(),
  workoutType: WorkoutTypeSchema,
  durationMinutes: z.number().int().min(5).max(360),
  completed: z.boolean(),
  completedAt: z.union([z.string(), z.date()]).nullable().optional(),
  notes: z.string().nullable(),
  videoUrl: z.string().nullable().default(null),
});

export type UpsertHealthProfileInput = z.infer<typeof UpsertHealthProfileSchema>;
export type CreateWeightLogInput = z.infer<typeof CreateWeightLogSchema>;
export type MealSlotInput = z.infer<typeof MealSlotInputSchema>;
export type UpsertDailyMealsInput = z.infer<typeof UpsertDailyMealsSchema>;
export type CreateWorkoutLogInput = z.infer<typeof CreateWorkoutLogSchema>;
export type UpdateWorkoutLogInput = z.infer<typeof UpdateWorkoutLogSchema>;
export type WorkoutLogDto = z.infer<typeof WorkoutLogResponseSchema>;

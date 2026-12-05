import { z } from 'zod';

export const CareCategorySchema = z.enum(['skincare', 'haircare', 'bodycare']);
export type CareCategory = z.infer<typeof CareCategorySchema>;

export const CareFrequencySchema = z.enum(['daily', 'weekly']);
export const CareTimeSlotSchema = z.enum(['am', 'pm', 'any']);

export const CareStepInputSchema = z.object({
  id: z.string().trim().min(1).max(64).optional(),
  title: z.string().trim().min(1).max(120),
  timeSlot: CareTimeSlotSchema.default('any'),
  order: z.number().int().min(0).max(50).default(0),
});

export const CreateCareRoutineSchema = z
  .object({
    category: CareCategorySchema,
    title: z.string().trim().min(1).max(120),
    frequency: CareFrequencySchema.default('daily'),
    daysOfWeek: z.array(z.number().int().min(0).max(6)).max(7).default([]),
    steps: z.array(CareStepInputSchema).min(1).max(25),
    isActive: z.boolean().default(true),
  })
  .refine(
    (data) => data.frequency !== 'weekly' || data.daysOfWeek.length > 0,
    {
      path: ['daysOfWeek'],
      message: 'Weekly routines require at least one scheduled day',
    },
  );

export const UpdateCareRoutineSchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    frequency: CareFrequencySchema.optional(),
    daysOfWeek: z.array(z.number().int().min(0).max(6)).max(7).optional(),
    steps: z.array(CareStepInputSchema).min(1).max(25).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  });

export const ToggleCareStepSchema = z.object({
  routineId: z.string().trim().min(1).max(64),
  stepId: z.string().trim().min(1).max(64),
  completed: z.boolean(),
});

export const LogWaterIntakeSchema = z.object({
  amountMl: z.number().int().min(50).max(2000),
});

export const UpdateWaterSettingsSchema = z
  .object({
    targetMl: z.number().int().min(500).max(8000).optional(),
    action: z.enum(['undo']).optional(),
  })
  .refine((value) => value.targetMl !== undefined || value.action !== undefined, {
    message: 'Provide targetMl or action',
  });

export type CreateCareRoutineInput = z.infer<typeof CreateCareRoutineSchema>;
export type UpdateCareRoutineInput = z.infer<typeof UpdateCareRoutineSchema>;
export type ToggleCareStepInput = z.infer<typeof ToggleCareStepSchema>;
export type LogWaterIntakeInput = z.infer<typeof LogWaterIntakeSchema>;
export type UpdateWaterSettingsInput = z.infer<typeof UpdateWaterSettingsSchema>;

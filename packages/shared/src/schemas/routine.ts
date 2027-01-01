import { z } from 'zod';
import { EntityIdSchema, PillarKeySchema, Time24Schema } from './common.js';

export const LinkedPillarSchema = z.union([z.literal('none'), PillarKeySchema]);
export type LinkedPillar = z.infer<typeof LinkedPillarSchema>;

export const LinkedActionSchema = z.enum([
  'workout',
  'meal',
  'task',
  'appointment',
  'adhkar',
  'quran',
  'care',
  'water',
  'reading',
  'podcast',
  'general',
]);
export type LinkedAction = z.infer<typeof LinkedActionSchema>;

export const CreateRoutineBlockSchema = z
  .object({
    startTime: Time24Schema,
    endTime: Time24Schema,
    title: z.string().trim().min(1, 'Block title is required').max(140),
    notes: z.string().trim().max(1000).optional(),
    linkedPillar: LinkedPillarSchema.default('none'),
    linkedAction: LinkedActionSchema.default('general'),
    linkedEntityId: EntityIdSchema.optional(),
  })
  .refine((data) => data.endTime > data.startTime, {
    path: ['endTime'],
    message: 'End time must be after start time',
  });

export const UpdateRoutineBlockSchema = z
  .object({
    startTime: Time24Schema.optional(),
    endTime: Time24Schema.optional(),
    title: z.string().trim().min(1).max(140).optional(),
    notes: z.string().trim().max(1000).nullable().optional(),
    linkedPillar: LinkedPillarSchema.optional(),
    linkedAction: LinkedActionSchema.optional(),
    linkedEntityId: EntityIdSchema.nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  })
  .refine(
    (data) => !data.startTime || !data.endTime || data.endTime > data.startTime,
    {
      path: ['endTime'],
      message: 'End time must be after start time',
    },
  );

export const ToggleRoutineBlockSchema = z.object({
  isCompleted: z.boolean(),
});

export const UpsertRoutineTemplateSchema = z.object({
  blocks: z.array(CreateRoutineBlockSchema).max(48),
});

export type CreateRoutineBlockInput = z.infer<typeof CreateRoutineBlockSchema>;
export type UpdateRoutineBlockInput = z.infer<typeof UpdateRoutineBlockSchema>;
export type ToggleRoutineBlockInput = z.infer<typeof ToggleRoutineBlockSchema>;
export type UpsertRoutineTemplateInput = z.infer<typeof UpsertRoutineTemplateSchema>;

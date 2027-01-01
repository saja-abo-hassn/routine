import { z } from 'zod';
import { DateKeySchema, Time24Schema } from './common.js';

export const TaskPrioritySchema = z.enum(['low', 'medium', 'high']);
export const TaskStatusSchema = z.enum(['pending', 'in_progress', 'completed']);
export const AppointmentStatusSchema = z.enum(['scheduled', 'completed', 'cancelled']);
export const ReminderChannelSchema = z.enum(['in_app', 'email', 'both']);
export const ReminderMinutesSchema = z.union([
  z.literal(0),
  z.literal(5),
  z.literal(10),
  z.literal(15),
  z.literal(30),
  z.literal(60),
  z.literal(1440),
]);

export const CreateWorkTaskSchema = z.object({
  title: z.string().trim().min(1).max(140),
  description: z.string().trim().max(500).optional(),
  dateKey: DateKeySchema,
  dueTime: Time24Schema.optional(),
  priority: TaskPrioritySchema.default('medium'),
});

export const UpdateWorkTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(140).optional(),
    description: z.string().trim().max(500).nullable().optional(),
    dateKey: DateKeySchema.optional(),
    dueTime: Time24Schema.nullable().optional(),
    priority: TaskPrioritySchema.optional(),
    status: TaskStatusSchema.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  });

export const CreateAppointmentSchema = z
  .object({
    title: z.string().trim().min(1).max(140),
    dateKey: DateKeySchema,
    startTime: Time24Schema,
    endTime: Time24Schema,
    locationOrLink: z.string().trim().max(1000).optional(),
    notes: z.string().trim().max(500).optional(),
    reminderMinutesBefore: ReminderMinutesSchema.default(15),
    reminderChannel: ReminderChannelSchema.default('in_app'),
  })
  .refine((data) => data.endTime > data.startTime, {
    path: ['endTime'],
    message: 'End time must be after start time',
  });

export const UpdateAppointmentSchema = z
  .object({
    title: z.string().trim().min(1).max(140).optional(),
    dateKey: DateKeySchema.optional(),
    startTime: Time24Schema.optional(),
    endTime: Time24Schema.optional(),
    locationOrLink: z.string().trim().max(1000).nullable().optional(),
    notes: z.string().trim().max(500).nullable().optional(),
    reminderMinutesBefore: ReminderMinutesSchema.optional(),
    reminderChannel: ReminderChannelSchema.optional(),
    status: AppointmentStatusSchema.optional(),
    reminderAcknowledged: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  })
  .refine(
    (data) => {
      if (data.startTime && data.endTime) {
        return data.endTime > data.startTime;
      }
      return true;
    },
    {
      path: ['endTime'],
      message: 'End time must be after start time',
    },
  );

export type TaskPriority = z.infer<typeof TaskPrioritySchema>;
export type TaskStatus = z.infer<typeof TaskStatusSchema>;
export type AppointmentStatus = z.infer<typeof AppointmentStatusSchema>;
export type ReminderChannel = z.infer<typeof ReminderChannelSchema>;
export type CreateWorkTaskInput = z.infer<typeof CreateWorkTaskSchema>;
export type UpdateWorkTaskInput = z.infer<typeof UpdateWorkTaskSchema>;
export type CreateAppointmentInput = z.infer<typeof CreateAppointmentSchema>;
export type UpdateAppointmentInput = z.infer<typeof UpdateAppointmentSchema>;

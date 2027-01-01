import { Schema, model, type Document, type Types } from 'mongoose';
import type {
  AppointmentStatus,
  ReminderChannel,
  TaskPriority,
  TaskStatus,
} from '@routine/shared';

export interface WorkTaskDocument extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  title: string;
  description: string | null;
  dateKey: string;
  monthKey: string;
  dueTime: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  completedAt: Date | null;
  sourceRoutineBlockId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const WorkTaskSchema = new Schema<WorkTaskDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, default: null, maxlength: 500 },
    dateKey: { type: String, required: true },
    monthKey: { type: String, required: true },
    dueTime: { type: String, default: null },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    status: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
    completedAt: { type: Date, default: null },
    sourceRoutineBlockId: { type: String, default: null },
  },
  { timestamps: true, versionKey: false },
);

WorkTaskSchema.index({ userId: 1, dateKey: 1, status: 1 });
WorkTaskSchema.index({ userId: 1, monthKey: 1 });

export interface WorkAppointmentDocument extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  title: string;
  dateKey: string;
  monthKey: string;
  startTime: string;
  endTime: string;
  startAt: Date;
  endAt: Date;
  remindAt: Date;
  locationOrLink: string | null;
  notes: string | null;
  reminderMinutesBefore: number;
  reminderChannel: ReminderChannel;
  reminderAcknowledged: boolean;
  status: AppointmentStatus;
  createdAt: Date;
  updatedAt: Date;
}

const WorkAppointmentSchema = new Schema<WorkAppointmentDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    dateKey: { type: String, required: true },
    monthKey: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    remindAt: { type: Date, required: true },
    locationOrLink: { type: String, default: null, maxlength: 1000 },
    notes: { type: String, default: null, maxlength: 500 },
    reminderMinutesBefore: { type: Number, default: 15, min: 0, max: 1440 },
    reminderChannel: { type: String, enum: ['in_app', 'email', 'both'], default: 'in_app' },
    reminderAcknowledged: { type: Boolean, default: false },
    status: { type: String, enum: ['scheduled', 'completed', 'cancelled'], default: 'scheduled' },
  },
  { timestamps: true, versionKey: false },
);

WorkAppointmentSchema.index({ userId: 1, dateKey: 1, startAt: 1 });
WorkAppointmentSchema.index({ userId: 1, monthKey: 1 });
WorkAppointmentSchema.index({ userId: 1, status: 1, remindAt: 1 });

export const WorkTaskModel = model<WorkTaskDocument>('WorkTask', WorkTaskSchema);
export const WorkAppointmentModel = model<WorkAppointmentDocument>(
  'WorkAppointment',
  WorkAppointmentSchema,
);

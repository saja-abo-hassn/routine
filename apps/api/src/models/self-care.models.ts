import { Schema, model, type Document, type Types } from 'mongoose';
import type { CareCategory } from '@routine/shared';

export interface CareStepSubdoc {
  id: string;
  title: string;
  timeSlot: 'am' | 'pm' | 'any';
  order: number;
}

export interface CareRoutineDocument extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  category: CareCategory;
  title: string;
  frequency: 'daily' | 'weekly';
  daysOfWeek: number[];
  steps: CareStepSubdoc[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CareStepSchema = new Schema<CareStepSubdoc>(
  {
    id: { type: String, required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    timeSlot: { type: String, enum: ['am', 'pm', 'any'], default: 'any' },
    order: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
);

const CareRoutineSchema = new Schema<CareRoutineDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    category: { type: String, enum: ['skincare', 'haircare', 'bodycare'], required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    frequency: { type: String, enum: ['daily', 'weekly'], default: 'daily' },
    daysOfWeek: { type: [Number], default: [] },
    steps: { type: [CareStepSchema], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, versionKey: false },
);

CareRoutineSchema.index({ userId: 1, category: 1 });

export interface CareCompletedStepSubdoc {
  routineId: string;
  stepId: string;
  completedAt: Date;
}

export interface CareDailyLogDocument extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  dateKey: string;
  completedSteps: CareCompletedStepSubdoc[];
  createdAt: Date;
  updatedAt: Date;
}

const CareCompletedStepSchema = new Schema<CareCompletedStepSubdoc>(
  {
    routineId: { type: String, required: true },
    stepId: { type: String, required: true },
    completedAt: { type: Date, required: true },
  },
  { _id: false },
);

const CareDailyLogSchema = new Schema<CareDailyLogDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    dateKey: { type: String, required: true },
    completedSteps: { type: [CareCompletedStepSchema], default: [] },
  },
  { timestamps: true, versionKey: false },
);

CareDailyLogSchema.index({ userId: 1, dateKey: 1 }, { unique: true });

export interface WaterEntrySubdoc {
  id: string;
  amountMl: number;
  loggedAt: Date;
}

export interface WaterLogDocument extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  dateKey: string;
  targetMl: number;
  consumedMl: number;
  entries: WaterEntrySubdoc[];
  createdAt: Date;
  updatedAt: Date;
}

const WaterEntrySchema = new Schema<WaterEntrySubdoc>(
  {
    id: { type: String, required: true },
    amountMl: { type: Number, required: true, min: 50, max: 2000 },
    loggedAt: { type: Date, required: true },
  },
  { _id: false },
);

const WaterLogSchema = new Schema<WaterLogDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    dateKey: { type: String, required: true },
    targetMl: { type: Number, default: 2500, min: 500, max: 8000 },
    consumedMl: { type: Number, default: 0, min: 0 },
    entries: { type: [WaterEntrySchema], default: [] },
  },
  { timestamps: true, versionKey: false },
);

WaterLogSchema.index({ userId: 1, dateKey: 1 }, { unique: true });

export const CareRoutineModel = model<CareRoutineDocument>('CareRoutine', CareRoutineSchema);
export const CareDailyLogModel = model<CareDailyLogDocument>('CareDailyLog', CareDailyLogSchema);
export const WaterLogModel = model<WaterLogDocument>('WaterLog', WaterLogSchema);

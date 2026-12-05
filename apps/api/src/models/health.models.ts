import { Schema, model, type Document, type Types } from 'mongoose';
import type { WorkoutType } from '@routine/shared';

export interface HealthProfileDocument extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  heightCm: number;
  currentWeightKg: number;
  targetWeightKg: number;
  workoutDaysPerWeek: number;
  preferredWorkoutTypes: WorkoutType[];
  createdAt: Date;
  updatedAt: Date;
}

const HealthProfileSchema = new Schema<HealthProfileDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    heightCm: { type: Number, required: true, min: 100, max: 250 },
    currentWeightKg: { type: Number, required: true, min: 25, max: 350 },
    targetWeightKg: { type: Number, required: true, min: 25, max: 350 },
    workoutDaysPerWeek: { type: Number, default: 3, min: 1, max: 7 },
    preferredWorkoutTypes: {
      type: [String],
      enum: ['strength', 'cardio', 'walking', 'pilates', 'yoga', 'hiit', 'other'],
      default: ['walking', 'strength'],
    },
  },
  { timestamps: true, versionKey: false },
);

export interface WeightLogDocument extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  weightKg: number;
  dateKey: string;
  monthKey: string;
  note: string | null;
  recordedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const WeightLogSchema = new Schema<WeightLogDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    weightKg: { type: Number, required: true, min: 25, max: 350 },
    dateKey: { type: String, required: true },
    monthKey: { type: String, required: true },
    note: { type: String, default: null, maxlength: 240 },
    recordedAt: { type: Date, required: true },
  },
  { timestamps: true, versionKey: false },
);

WeightLogSchema.index({ userId: 1, dateKey: -1, recordedAt: -1 });
WeightLogSchema.index({ userId: 1, monthKey: 1, dateKey: 1 });

export interface MealSlotSubdoc {
  plannedItems: string[];
  completed: boolean;
  notes: string | null;
  completedAt: Date | null;
}

export interface DailyMealLogDocument extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  dateKey: string;
  meals: {
    breakfast: MealSlotSubdoc;
    lunch: MealSlotSubdoc;
    dinner: MealSlotSubdoc;
    snack1: MealSlotSubdoc;
    snack2: MealSlotSubdoc;
  };
  createdAt: Date;
  updatedAt: Date;
}

const MealSlotSchema = new Schema<MealSlotSubdoc>(
  {
    plannedItems: { type: [String], default: [] },
    completed: { type: Boolean, default: false },
    notes: { type: String, default: null, maxlength: 240 },
    completedAt: { type: Date, default: null },
  },
  { _id: false },
);

const DailyMealLogSchema = new Schema<DailyMealLogDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    dateKey: { type: String, required: true },
    meals: {
      breakfast: { type: MealSlotSchema, default: () => ({}) },
      lunch: { type: MealSlotSchema, default: () => ({}) },
      dinner: { type: MealSlotSchema, default: () => ({}) },
      snack1: { type: MealSlotSchema, default: () => ({}) },
      snack2: { type: MealSlotSchema, default: () => ({}) },
    },
  },
  { timestamps: true, versionKey: false },
);

DailyMealLogSchema.index({ userId: 1, dateKey: 1 }, { unique: true });

export interface WorkoutLogDocument extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  dateKey: string;
  monthKey: string;
  title: string;
  workoutType: WorkoutType;
  durationMinutes: number;
  completed: boolean;
  completedAt: Date | null;
  notes: string | null;
  videoUrl: string | null;
  sourceRoutineBlockId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const WorkoutLogSchema = new Schema<WorkoutLogDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    dateKey: { type: String, required: true },
    monthKey: { type: String, required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    workoutType: {
      type: String,
      enum: ['strength', 'cardio', 'walking', 'pilates', 'yoga', 'hiit', 'other'],
      required: true,
    },
    durationMinutes: { type: Number, required: true, min: 5, max: 360 },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
    notes: { type: String, default: null, maxlength: 240 },
    videoUrl: { type: String, default: null, trim: true, maxlength: 500 },
    sourceRoutineBlockId: { type: String, default: null },
  },
  { timestamps: true, versionKey: false },
);

WorkoutLogSchema.index({ userId: 1, monthKey: 1, dateKey: -1 });
WorkoutLogSchema.index({ userId: 1, sourceRoutineBlockId: 1 }, { sparse: true });

export const HealthProfileModel = model<HealthProfileDocument>('HealthProfile', HealthProfileSchema);
export const WeightLogModel = model<WeightLogDocument>('WeightLog', WeightLogSchema);
export const DailyMealLogModel = model<DailyMealLogDocument>('DailyMealLog', DailyMealLogSchema);
export const WorkoutLogModel = model<WorkoutLogDocument>('WorkoutLog', WorkoutLogSchema);

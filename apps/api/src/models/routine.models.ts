import { Schema, model, type Document, type Types } from 'mongoose';
import type { LinkedAction, LinkedPillar, PillarKey } from '@routine/shared';

export interface RoutineBlockSubdoc {
  id: string;
  startTime: string;
  endTime: string;
  title: string;
  notes: string | null;
  linkedPillar: LinkedPillar;
  linkedAction: LinkedAction;
  linkedEntityId: string | null;
  isCompleted: boolean;
  completedAt: Date | null;
  pillarCredited: boolean;
  creditedAt: Date | null;
  order: number;
}

export interface DailyRoutineDocument extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  dateKey: string;
  monthKey: string;
  blocks: RoutineBlockSubdoc[];
  createdAt: Date;
  updatedAt: Date;
}

const RoutineBlockSchema = new Schema<RoutineBlockSubdoc>(
  {
    id: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    notes: { type: String, default: null, maxlength: 1000 },
    linkedPillar: {
      type: String,
      enum: ['none', 'health', 'work', 'spiritual', 'self_care', 'culture'],
      default: 'none',
    },
    linkedAction: {
      type: String,
      enum: [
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
      ],
      default: 'general',
    },
    linkedEntityId: { type: String, default: null },
    isCompleted: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
    pillarCredited: { type: Boolean, default: false },
    creditedAt: { type: Date, default: null },
    order: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
);

const DailyRoutineSchema = new Schema<DailyRoutineDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    dateKey: { type: String, required: true },
    monthKey: { type: String, required: true },
    blocks: { type: [RoutineBlockSchema], default: [] },
  },
  { timestamps: true, versionKey: false },
);

DailyRoutineSchema.index({ userId: 1, dateKey: 1 }, { unique: true });
DailyRoutineSchema.index({ userId: 1, monthKey: 1 });

export interface RoutineTemplateBlockSubdoc {
  id: string;
  startTime: string;
  endTime: string;
  title: string;
  notes: string | null;
  linkedPillar: LinkedPillar;
  linkedAction: LinkedAction;
  linkedEntityId: string | null;
  order: number;
}

export interface RoutineTemplateDocument extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  blocks: RoutineTemplateBlockSubdoc[];
  createdAt: Date;
  updatedAt: Date;
}

const RoutineTemplateBlockSchema = new Schema<RoutineTemplateBlockSubdoc>(
  {
    id: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    notes: { type: String, default: null, maxlength: 1000 },
    linkedPillar: {
      type: String,
      enum: ['none', 'health', 'work', 'spiritual', 'self_care', 'culture'],
      default: 'none',
    },
    linkedAction: {
      type: String,
      enum: [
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
      ],
      default: 'general',
    },
    linkedEntityId: { type: String, default: null },
    order: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
);

const RoutineTemplateSchema = new Schema<RoutineTemplateDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    blocks: { type: [RoutineTemplateBlockSchema], default: [] },
  },
  { timestamps: true, versionKey: false },
);

export type PillarCreditsMap = Record<PillarKey, number>;

export interface StreakDaySubdoc {
  day: number;
  dateKey: string;
  completedCount: number;
  totalCount: number;
  isLit: boolean;
  litAt: Date | null;
  pillarCredits: PillarCreditsMap;
}

export interface MonthlyStreakDocument extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  monthKey: string;
  daysInMonth: number;
  isArchived: boolean;
  days: StreakDaySubdoc[];
  currentChainLength: number;
  longestChainInMonth: number;
  totalLitDays: number;
  createdAt: Date;
  updatedAt: Date;
}

const StreakDaySchema = new Schema<StreakDaySubdoc>(
  {
    day: { type: Number, required: true, min: 1, max: 31 },
    dateKey: { type: String, required: true },
    completedCount: { type: Number, default: 0, min: 0 },
    totalCount: { type: Number, default: 0, min: 0 },
    isLit: { type: Boolean, default: false },
    litAt: { type: Date, default: null },
    pillarCredits: {
      health: { type: Number, default: 0, min: 0 },
      work: { type: Number, default: 0, min: 0 },
      spiritual: { type: Number, default: 0, min: 0 },
      self_care: { type: Number, default: 0, min: 0 },
      culture: { type: Number, default: 0, min: 0 },
    },
  },
  { _id: false },
);

const MonthlyStreakSchema = new Schema<MonthlyStreakDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    monthKey: { type: String, required: true },
    daysInMonth: { type: Number, required: true, min: 28, max: 31 },
    isArchived: { type: Boolean, default: false },
    days: { type: [StreakDaySchema], default: [] },
    currentChainLength: { type: Number, default: 0, min: 0 },
    longestChainInMonth: { type: Number, default: 0, min: 0 },
    totalLitDays: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, versionKey: false },
);

MonthlyStreakSchema.index({ userId: 1, monthKey: 1 }, { unique: true });

export const DailyRoutineModel = model<DailyRoutineDocument>('DailyRoutine', DailyRoutineSchema);
export const RoutineTemplateModel = model<RoutineTemplateDocument>(
  'RoutineTemplate',
  RoutineTemplateSchema,
);
export const MonthlyStreakModel = model<MonthlyStreakDocument>(
  'MonthlyStreak',
  MonthlyStreakSchema,
);

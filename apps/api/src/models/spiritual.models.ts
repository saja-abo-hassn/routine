import { Schema, model, type Document, type Types } from 'mongoose';

export interface DhikrCounterSubdoc {
  dhikrId: string;
  currentCount: number;
  targetCount: number;
}

export interface AdhkarSectionSubdoc {
  completed: boolean;
  completedAt: Date | null;
  counters: DhikrCounterSubdoc[];
}

export interface AdhkarDailyLogDocument extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  dateKey: string;
  morning: AdhkarSectionSubdoc;
  evening: AdhkarSectionSubdoc;
  sleep: AdhkarSectionSubdoc;
  createdAt: Date;
  updatedAt: Date;
}

const DhikrCounterSchema = new Schema<DhikrCounterSubdoc>(
  {
    dhikrId: { type: String, required: true },
    currentCount: { type: Number, default: 0, min: 0 },
    targetCount: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const AdhkarSectionSchema = new Schema<AdhkarSectionSubdoc>(
  {
    completed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
    counters: { type: [DhikrCounterSchema], default: [] },
  },
  { _id: false },
);

const AdhkarDailyLogSchema = new Schema<AdhkarDailyLogDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    dateKey: { type: String, required: true },
    morning: { type: AdhkarSectionSchema, default: () => ({}) },
    evening: { type: AdhkarSectionSchema, default: () => ({}) },
    sleep: { type: AdhkarSectionSchema, default: () => ({}) },
  },
  { timestamps: true, versionKey: false },
);

AdhkarDailyLogSchema.index({ userId: 1, dateKey: 1 }, { unique: true });

export interface QuranProgressDocument extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  dateKey: string;
  monthKey: string;
  surahNumber: number;
  surahName: string;
  fromAyah: number;
  toAyah: number;
  dimensions: {
    read: boolean;
    memorized: boolean;
    understood: boolean;
  };
  pagesCount: number | null;
  notes: string | null;
  completed: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const QuranProgressSchema = new Schema<QuranProgressDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    dateKey: { type: String, required: true },
    monthKey: { type: String, required: true },
    surahNumber: { type: Number, required: true, min: 1, max: 114 },
    surahName: { type: String, required: true, trim: true, maxlength: 80 },
    fromAyah: { type: Number, required: true, min: 1, max: 286 },
    toAyah: { type: Number, required: true, min: 1, max: 286 },
    dimensions: {
      read: { type: Boolean, default: false },
      memorized: { type: Boolean, default: false },
      understood: { type: Boolean, default: false },
    },
    pagesCount: { type: Number, default: null, min: 0.25, max: 604 },
    notes: { type: String, default: null, maxlength: 500 },
    completed: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

QuranProgressSchema.index({ userId: 1, dateKey: -1 });
QuranProgressSchema.index({ userId: 1, monthKey: 1 });

export interface AyahReflectionDocument extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  surahNumber: number | null;
  surahName: string;
  ayahNumber: number;
  ayahText: string | null;
  reflection: string;
  tags: string[];
  isFavorite: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const AyahReflectionSchema = new Schema<AyahReflectionDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    surahNumber: { type: Number, default: null, min: 1, max: 114 },
    surahName: { type: String, required: true, trim: true, maxlength: 80 },
    ayahNumber: { type: Number, required: true, min: 1, max: 286 },
    ayahText: { type: String, default: null, maxlength: 1000 },
    reflection: { type: String, required: true, trim: true, maxlength: 2000 },
    tags: { type: [String], default: [] },
    isFavorite: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

AyahReflectionSchema.index({ userId: 1, isFavorite: 1, createdAt: -1 });

export const AdhkarDailyLogModel = model<AdhkarDailyLogDocument>(
  'AdhkarDailyLog',
  AdhkarDailyLogSchema,
);
export const QuranProgressModel = model<QuranProgressDocument>(
  'QuranProgress',
  QuranProgressSchema,
);
export const AyahReflectionModel = model<AyahReflectionDocument>(
  'AyahReflection',
  AyahReflectionSchema,
);

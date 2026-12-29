import type { MealSlotKey, WorkoutType } from '@routine/shared';
import { Types } from 'mongoose';
import {
  DailyMealLogModel,
  HealthProfileModel,
  WeightLogModel,
  WorkoutLogModel,
  type DailyMealLogDocument,
  type HealthProfileDocument,
  type MealSlotSubdoc,
  type WeightLogDocument,
  type WorkoutLogDocument,
} from '../models/health.models.js';

export interface HealthProfileRecord {
  id: string;
  userId: string;
  heightCm: number;
  currentWeightKg: number;
  targetWeightKg: number;
  workoutDaysPerWeek: number;
  preferredWorkoutTypes: WorkoutType[];
  updatedAt: Date;
}

export interface WeightLogRecord {
  id: string;
  userId: string;
  weightKg: number;
  dateKey: string;
  monthKey: string;
  note: string | null;
  recordedAt: Date;
}

export interface MealSlotRecord {
  plannedItems: string[];
  completed: boolean;
  notes: string | null;
  completedAt: Date | null;
}

export type DailyMealsRecordMap = Record<MealSlotKey, MealSlotRecord>;

export interface DailyMealLogRecord {
  id: string;
  userId: string;
  dateKey: string;
  meals: DailyMealsRecordMap;
}

export interface WorkoutLogRecord {
  id: string;
  userId: string;
  dateKey: string;
  monthKey: string;
  title: string;
  workoutType: WorkoutType;
  durationMinutes: number;
  completed: boolean;
  completedAt: Date | null;
  notes: string | null;
  videoUrl: string | null;
  sourceRoutineBlockId?: string | null;
}

export interface HealthRepository {
  getProfile(userId: string): Promise<HealthProfileRecord | null>;
  upsertProfile(
    userId: string,
    data: Omit<HealthProfileRecord, 'id' | 'userId' | 'updatedAt'>,
  ): Promise<HealthProfileRecord>;
  updateCurrentWeightIfProfileExists(userId: string, weightKg: number): Promise<void>;

  createWeightLog(
    userId: string,
    data: { weightKg: number; dateKey: string; monthKey: string; note: string | null; recordedAt: Date },
  ): Promise<WeightLogRecord>;
  listWeightLogs(userId: string, monthKey?: string): Promise<WeightLogRecord[]>;
  findLatestWeightBeforeMonth(userId: string, monthKey: string): Promise<WeightLogRecord | null>;
  deleteWeightLog(userId: string, id: string): Promise<boolean>;

  getDailyMealLog(userId: string, dateKey: string): Promise<DailyMealLogRecord | null>;
  upsertDailyMealLog(
    userId: string,
    dateKey: string,
    meals: DailyMealsRecordMap,
  ): Promise<DailyMealLogRecord>;

  createWorkoutLog(
    userId: string,
    data: {
      dateKey: string;
      monthKey: string;
      title: string;
      workoutType: WorkoutType;
      durationMinutes: number;
      completed: boolean;
      completedAt: Date | null;
      notes: string | null;
      videoUrl?: string | null;
      sourceRoutineBlockId?: string | null;
    },
  ): Promise<WorkoutLogRecord>;
  listWorkoutLogs(userId: string, filter: { monthKey?: string; startDateKey?: string; endDateKey?: string }): Promise<WorkoutLogRecord[]>;
  findWorkoutLogById(userId: string, id: string): Promise<WorkoutLogRecord | null>;
  updateWorkoutLog(
    userId: string,
    id: string,
    patch: Partial<{
      title: string;
      workoutType: WorkoutType;
      durationMinutes: number;
      completed: boolean;
      completedAt: Date | null;
      notes: string | null;
      videoUrl: string | null;
    }>,
  ): Promise<WorkoutLogRecord | null>;
  deleteWorkoutLog(userId: string, id: string): Promise<boolean>;
}

function mapProfile(doc: HealthProfileDocument): HealthProfileRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    heightCm: doc.heightCm,
    currentWeightKg: doc.currentWeightKg,
    targetWeightKg: doc.targetWeightKg,
    workoutDaysPerWeek: doc.workoutDaysPerWeek,
    preferredWorkoutTypes: [...doc.preferredWorkoutTypes],
    updatedAt: doc.updatedAt,
  };
}

function mapWeightLog(doc: WeightLogDocument): WeightLogRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    weightKg: doc.weightKg,
    dateKey: doc.dateKey,
    monthKey: doc.monthKey,
    note: doc.note,
    recordedAt: doc.recordedAt,
  };
}

function mapMealSlot(slot: MealSlotSubdoc): MealSlotRecord {
  return {
    plannedItems: [...slot.plannedItems],
    completed: slot.completed,
    notes: slot.notes,
    completedAt: slot.completedAt,
  };
}

function mapDailyMeals(doc: DailyMealLogDocument): DailyMealLogRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    dateKey: doc.dateKey,
    meals: {
      breakfast: mapMealSlot(doc.meals.breakfast),
      lunch: mapMealSlot(doc.meals.lunch),
      dinner: mapMealSlot(doc.meals.dinner),
      snack1: mapMealSlot(doc.meals.snack1),
      snack2: mapMealSlot(doc.meals.snack2),
    },
  };
}

function mapWorkoutLog(doc: WorkoutLogDocument): WorkoutLogRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    dateKey: doc.dateKey,
    monthKey: doc.monthKey,
    title: doc.title,
    workoutType: doc.workoutType,
    durationMinutes: doc.durationMinutes,
    completed: doc.completed,
    completedAt: doc.completedAt,
    notes: doc.notes,
    videoUrl: doc.videoUrl ?? null,
    sourceRoutineBlockId: doc.sourceRoutineBlockId ?? null,
  };
}

export class MongooseHealthRepository implements HealthRepository {
  async getProfile(userId: string): Promise<HealthProfileRecord | null> {
    if (!Types.ObjectId.isValid(userId)) return null;
    const doc = await HealthProfileModel.findOne({ userId: new Types.ObjectId(userId) });
    return doc ? mapProfile(doc) : null;
  }

  async upsertProfile(
    userId: string,
    data: Omit<HealthProfileRecord, 'id' | 'userId' | 'updatedAt'>,
  ): Promise<HealthProfileRecord> {
    const doc = await HealthProfileModel.findOneAndUpdate(
      { userId: new Types.ObjectId(userId) },
      { $set: { ...data, userId: new Types.ObjectId(userId) } },
      { new: true, upsert: true, runValidators: true },
    );
    return mapProfile(doc);
  }

  async updateCurrentWeightIfProfileExists(userId: string, weightKg: number): Promise<void> {
    if (!Types.ObjectId.isValid(userId)) return;
    await HealthProfileModel.updateOne(
      { userId: new Types.ObjectId(userId) },
      { $set: { currentWeightKg: weightKg } },
    );
  }

  async createWeightLog(
    userId: string,
    data: { weightKg: number; dateKey: string; monthKey: string; note: string | null; recordedAt: Date },
  ): Promise<WeightLogRecord> {
    const doc = await WeightLogModel.create({
      userId: new Types.ObjectId(userId),
      ...data,
    });
    return mapWeightLog(doc);
  }

  async listWeightLogs(userId: string, monthKey?: string): Promise<WeightLogRecord[]> {
    if (!Types.ObjectId.isValid(userId)) return [];
    const query: Record<string, unknown> = { userId: new Types.ObjectId(userId) };
    if (monthKey) query.monthKey = monthKey;
    const docs = await WeightLogModel.find(query).sort({ dateKey: -1, recordedAt: -1 });
    return docs.map(mapWeightLog);
  }

  async findLatestWeightBeforeMonth(
    userId: string,
    monthKey: string,
  ): Promise<WeightLogRecord | null> {
    if (!Types.ObjectId.isValid(userId)) return null;
    const doc = await WeightLogModel.findOne({
      userId: new Types.ObjectId(userId),
      monthKey: { $lt: monthKey },
    }).sort({ dateKey: -1, recordedAt: -1 });
    return doc ? mapWeightLog(doc) : null;
  }

  async deleteWeightLog(userId: string, id: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return false;
    const res = await WeightLogModel.deleteOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });
    return res.deletedCount === 1;
  }

  async getDailyMealLog(userId: string, dateKey: string): Promise<DailyMealLogRecord | null> {
    if (!Types.ObjectId.isValid(userId)) return null;
    const doc = await DailyMealLogModel.findOne({
      userId: new Types.ObjectId(userId),
      dateKey,
    });
    return doc ? mapDailyMeals(doc) : null;
  }

  async upsertDailyMealLog(
    userId: string,
    dateKey: string,
    meals: DailyMealsRecordMap,
  ): Promise<DailyMealLogRecord> {
    const doc = await DailyMealLogModel.findOneAndUpdate(
      { userId: new Types.ObjectId(userId), dateKey },
      { $set: { userId: new Types.ObjectId(userId), dateKey, meals } },
      { new: true, upsert: true, runValidators: true },
    );
    return mapDailyMeals(doc);
  }

  async createWorkoutLog(
    userId: string,
    data: {
      dateKey: string;
      monthKey: string;
      title: string;
      workoutType: WorkoutType;
      durationMinutes: number;
      completed: boolean;
      completedAt: Date | null;
      notes: string | null;
      videoUrl?: string | null;
      sourceRoutineBlockId?: string | null;
    },
  ): Promise<WorkoutLogRecord> {
    const doc = await WorkoutLogModel.create({
      userId: new Types.ObjectId(userId),
      ...data,
      videoUrl: data.videoUrl ?? null,
    });
    return mapWorkoutLog(doc);
  }

  async listWorkoutLogs(
    userId: string,
    filter: { monthKey?: string; startDateKey?: string; endDateKey?: string },
  ): Promise<WorkoutLogRecord[]> {
    if (!Types.ObjectId.isValid(userId)) return [];
    const query: Record<string, unknown> = { userId: new Types.ObjectId(userId) };
    if (filter.monthKey) query.monthKey = filter.monthKey;
    if (filter.startDateKey && filter.endDateKey) {
      query.dateKey = { $gte: filter.startDateKey, $lte: filter.endDateKey };
    }
    const docs = await WorkoutLogModel.find(query).sort({ dateKey: -1, createdAt: -1 });
    return docs.map(mapWorkoutLog);
  }

  async findWorkoutLogById(userId: string, id: string): Promise<WorkoutLogRecord | null> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return null;
    const doc = await WorkoutLogModel.findOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });
    return doc ? mapWorkoutLog(doc) : null;
  }

  async updateWorkoutLog(
    userId: string,
    id: string,
    patch: Partial<{
      title: string;
      workoutType: WorkoutType;
      durationMinutes: number;
      completed: boolean;
      completedAt: Date | null;
      notes: string | null;
      videoUrl: string | null;
    }>,
  ): Promise<WorkoutLogRecord | null> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return null;
    const doc = await WorkoutLogModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), userId: new Types.ObjectId(userId) },
      { $set: patch },
      { new: true, runValidators: true },
    );
    return doc ? mapWorkoutLog(doc) : null;
  }

  async deleteWorkoutLog(userId: string, id: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return false;
    const res = await WorkoutLogModel.deleteOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });
    return res.deletedCount === 1;
  }
}

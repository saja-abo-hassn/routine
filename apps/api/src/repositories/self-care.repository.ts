import type { CareCategory } from '@routine/shared';
import { Types } from 'mongoose';
import {
  CareDailyLogModel,
  CareRoutineModel,
  WaterLogModel,
  type CareDailyLogDocument,
  type CareRoutineDocument,
  type WaterLogDocument,
} from '../models/self-care.models.js';

export interface CareStepRecord {
  id: string;
  title: string;
  timeSlot: 'am' | 'pm' | 'any';
  order: number;
}

export interface CareRoutineRecord {
  id: string;
  userId: string;
  category: CareCategory;
  title: string;
  frequency: 'daily' | 'weekly';
  daysOfWeek: number[];
  steps: CareStepRecord[];
  isActive: boolean;
}

export interface CareCompletedStepRecord {
  routineId: string;
  stepId: string;
  completedAt: Date;
}

export interface CareDailyLogRecord {
  id: string;
  userId: string;
  dateKey: string;
  completedSteps: CareCompletedStepRecord[];
}

export interface WaterEntryRecord {
  id: string;
  amountMl: number;
  loggedAt: Date;
}

export interface WaterLogRecord {
  id: string;
  userId: string;
  dateKey: string;
  targetMl: number;
  consumedMl: number;
  entries: WaterEntryRecord[];
}

export interface SelfCareRepository {
  createRoutine(
    userId: string,
    data: Omit<CareRoutineRecord, 'id' | 'userId'>,
  ): Promise<CareRoutineRecord>;
  listRoutines(userId: string, category?: CareCategory): Promise<CareRoutineRecord[]>;
  findRoutineById(userId: string, id: string): Promise<CareRoutineRecord | null>;
  updateRoutine(
    userId: string,
    id: string,
    patch: Partial<Omit<CareRoutineRecord, 'id' | 'userId' | 'category'>>,
  ): Promise<CareRoutineRecord | null>;
  deleteRoutine(userId: string, id: string): Promise<boolean>;

  getDailyCareLog(userId: string, dateKey: string): Promise<CareDailyLogRecord | null>;
  upsertDailyCareLog(
    userId: string,
    dateKey: string,
    completedSteps: CareCompletedStepRecord[],
  ): Promise<CareDailyLogRecord>;

  getWaterLog(userId: string, dateKey: string): Promise<WaterLogRecord | null>;
  upsertWaterLog(
    userId: string,
    dateKey: string,
    data: { targetMl: number; consumedMl: number; entries: WaterEntryRecord[] },
  ): Promise<WaterLogRecord>;
}

function mapRoutine(doc: CareRoutineDocument): CareRoutineRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    category: doc.category,
    title: doc.title,
    frequency: doc.frequency,
    daysOfWeek: [...doc.daysOfWeek],
    steps: doc.steps
      .map((s) => ({
        id: s.id,
        title: s.title,
        timeSlot: s.timeSlot,
        order: s.order,
      }))
      .sort((a, b) => a.order - b.order),
    isActive: doc.isActive,
  };
}

function mapDailyCareLog(doc: CareDailyLogDocument): CareDailyLogRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    dateKey: doc.dateKey,
    completedSteps: doc.completedSteps.map((s) => ({
      routineId: s.routineId,
      stepId: s.stepId,
      completedAt: s.completedAt,
    })),
  };
}

function mapWaterLog(doc: WaterLogDocument): WaterLogRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    dateKey: doc.dateKey,
    targetMl: doc.targetMl,
    consumedMl: doc.consumedMl,
    entries: doc.entries.map((e) => ({
      id: e.id,
      amountMl: e.amountMl,
      loggedAt: e.loggedAt,
    })),
  };
}

export class MongooseSelfCareRepository implements SelfCareRepository {
  async createRoutine(
    userId: string,
    data: Omit<CareRoutineRecord, 'id' | 'userId'>,
  ): Promise<CareRoutineRecord> {
    const doc = await CareRoutineModel.create({
      userId: new Types.ObjectId(userId),
      ...data,
    });
    return mapRoutine(doc);
  }

  async listRoutines(userId: string, category?: CareCategory): Promise<CareRoutineRecord[]> {
    if (!Types.ObjectId.isValid(userId)) return [];
    const query: Record<string, unknown> = { userId: new Types.ObjectId(userId) };
    if (category) query.category = category;
    const docs = await CareRoutineModel.find(query).sort({ createdAt: 1 });
    return docs.map(mapRoutine);
  }

  async findRoutineById(userId: string, id: string): Promise<CareRoutineRecord | null> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return null;
    const doc = await CareRoutineModel.findOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });
    return doc ? mapRoutine(doc) : null;
  }

  async updateRoutine(
    userId: string,
    id: string,
    patch: Partial<Omit<CareRoutineRecord, 'id' | 'userId' | 'category'>>,
  ): Promise<CareRoutineRecord | null> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return null;
    const doc = await CareRoutineModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), userId: new Types.ObjectId(userId) },
      { $set: patch },
      { new: true, runValidators: true },
    );
    return doc ? mapRoutine(doc) : null;
  }

  async deleteRoutine(userId: string, id: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return false;
    const res = await CareRoutineModel.deleteOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });
    return res.deletedCount === 1;
  }

  async getDailyCareLog(userId: string, dateKey: string): Promise<CareDailyLogRecord | null> {
    if (!Types.ObjectId.isValid(userId)) return null;
    const doc = await CareDailyLogModel.findOne({
      userId: new Types.ObjectId(userId),
      dateKey,
    });
    return doc ? mapDailyCareLog(doc) : null;
  }

  async upsertDailyCareLog(
    userId: string,
    dateKey: string,
    completedSteps: CareCompletedStepRecord[],
  ): Promise<CareDailyLogRecord> {
    const doc = await CareDailyLogModel.findOneAndUpdate(
      { userId: new Types.ObjectId(userId), dateKey },
      { $set: { userId: new Types.ObjectId(userId), dateKey, completedSteps } },
      { new: true, upsert: true, runValidators: true },
    );
    return mapDailyCareLog(doc);
  }

  async getWaterLog(userId: string, dateKey: string): Promise<WaterLogRecord | null> {
    if (!Types.ObjectId.isValid(userId)) return null;
    const doc = await WaterLogModel.findOne({
      userId: new Types.ObjectId(userId),
      dateKey,
    });
    return doc ? mapWaterLog(doc) : null;
  }

  async upsertWaterLog(
    userId: string,
    dateKey: string,
    data: { targetMl: number; consumedMl: number; entries: WaterEntryRecord[] },
  ): Promise<WaterLogRecord> {
    const doc = await WaterLogModel.findOneAndUpdate(
      { userId: new Types.ObjectId(userId), dateKey },
      { $set: { userId: new Types.ObjectId(userId), dateKey, ...data } },
      { new: true, upsert: true, runValidators: true },
    );
    return mapWaterLog(doc);
  }
}

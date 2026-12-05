import type { LinkedAction, LinkedPillar, PillarKey } from '@routine/shared';
import { Types } from 'mongoose';
import {
  DailyRoutineModel,
  MonthlyStreakModel,
  RoutineTemplateModel,
  type DailyRoutineDocument,
  type MonthlyStreakDocument,
  type PillarCreditsMap,
  type RoutineTemplateDocument,
} from '../models/routine.models.js';

export interface RoutineBlockRecord {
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

export interface DailyRoutineRecord {
  id: string;
  userId: string;
  dateKey: string;
  monthKey: string;
  blocks: RoutineBlockRecord[];
}

export interface RoutineTemplateBlockRecord {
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

export interface RoutineTemplateRecord {
  id: string;
  userId: string;
  blocks: RoutineTemplateBlockRecord[];
}

export interface StreakDayRecord {
  day: number;
  dateKey: string;
  completedCount: number;
  totalCount: number;
  isLit: boolean;
  litAt: Date | null;
  pillarCredits: PillarCreditsMap;
}

export interface MonthlyStreakRecord {
  id: string;
  userId: string;
  monthKey: string;
  daysInMonth: number;
  isArchived: boolean;
  days: StreakDayRecord[];
  currentChainLength: number;
  longestChainInMonth: number;
  totalLitDays: number;
}

export interface RoutineRepository {
  getDailyRoutine(userId: string, dateKey: string): Promise<DailyRoutineRecord | null>;
  saveDailyRoutine(
    userId: string,
    dateKey: string,
    monthKey: string,
    blocks: RoutineBlockRecord[],
  ): Promise<DailyRoutineRecord>;
  getTemplate(userId: string): Promise<RoutineTemplateRecord | null>;
  upsertTemplate(
    userId: string,
    blocks: RoutineTemplateBlockRecord[],
  ): Promise<RoutineTemplateRecord>;
}

export interface StreakRepository {
  getMonth(userId: string, monthKey: string): Promise<MonthlyStreakRecord | null>;
  listMonths(userId: string): Promise<MonthlyStreakRecord[]>;
  saveMonth(
    userId: string,
    data: Omit<MonthlyStreakRecord, 'id' | 'userId'>,
  ): Promise<MonthlyStreakRecord>;
  archivePastMonths(userId: string, currentMonthKey: string): Promise<void>;
}

function mapDailyRoutine(doc: DailyRoutineDocument): DailyRoutineRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    dateKey: doc.dateKey,
    monthKey: doc.monthKey,
    blocks: doc.blocks
      .map((b) => ({
        id: b.id,
        startTime: b.startTime,
        endTime: b.endTime,
        title: b.title,
        notes: b.notes,
        linkedPillar: b.linkedPillar,
        linkedAction: b.linkedAction,
        linkedEntityId: b.linkedEntityId,
        isCompleted: b.isCompleted,
        completedAt: b.completedAt,
        pillarCredited: b.pillarCredited,
        creditedAt: b.creditedAt,
        order: b.order,
      }))
      .sort((a, b) => a.startTime.localeCompare(b.startTime) || a.order - b.order),
  };
}

function mapTemplate(doc: RoutineTemplateDocument): RoutineTemplateRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    blocks: doc.blocks
      .map((b) => ({
        id: b.id,
        startTime: b.startTime,
        endTime: b.endTime,
        title: b.title,
        notes: b.notes,
        linkedPillar: b.linkedPillar,
        linkedAction: b.linkedAction,
        linkedEntityId: b.linkedEntityId,
        order: b.order,
      }))
      .sort((a, b) => a.startTime.localeCompare(b.startTime) || a.order - b.order),
  };
}

function mapStreak(doc: MonthlyStreakDocument): MonthlyStreakRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    monthKey: doc.monthKey,
    daysInMonth: doc.daysInMonth,
    isArchived: doc.isArchived,
    days: doc.days.map((d) => ({
      day: d.day,
      dateKey: d.dateKey,
      completedCount: d.completedCount,
      totalCount: d.totalCount,
      isLit: d.isLit,
      litAt: d.litAt,
      pillarCredits: {
        health: d.pillarCredits.health,
        work: d.pillarCredits.work,
        spiritual: d.pillarCredits.spiritual,
        self_care: d.pillarCredits.self_care,
        culture: d.pillarCredits.culture,
      },
    })),
    currentChainLength: doc.currentChainLength,
    longestChainInMonth: doc.longestChainInMonth,
    totalLitDays: doc.totalLitDays,
  };
}

export function sumMonthPillarCredits(streak: MonthlyStreakRecord): Record<PillarKey, number> {
  const totals: Record<PillarKey, number> = {
    health: 0,
    work: 0,
    spiritual: 0,
    self_care: 0,
    culture: 0,
  };
  for (const day of streak.days) {
    totals.health += day.pillarCredits.health;
    totals.work += day.pillarCredits.work;
    totals.spiritual += day.pillarCredits.spiritual;
    totals.self_care += day.pillarCredits.self_care;
    totals.culture += day.pillarCredits.culture;
  }
  return totals;
}

export class MongooseRoutineRepository implements RoutineRepository {
  async getDailyRoutine(userId: string, dateKey: string): Promise<DailyRoutineRecord | null> {
    if (!Types.ObjectId.isValid(userId)) return null;
    const doc = await DailyRoutineModel.findOne({
      userId: new Types.ObjectId(userId),
      dateKey,
    });
    return doc ? mapDailyRoutine(doc) : null;
  }

  async saveDailyRoutine(
    userId: string,
    dateKey: string,
    monthKey: string,
    blocks: RoutineBlockRecord[],
  ): Promise<DailyRoutineRecord> {
    const doc = await DailyRoutineModel.findOneAndUpdate(
      { userId: new Types.ObjectId(userId), dateKey },
      { $set: { userId: new Types.ObjectId(userId), dateKey, monthKey, blocks } },
      { new: true, upsert: true, runValidators: true },
    );
    return mapDailyRoutine(doc);
  }

  async getTemplate(userId: string): Promise<RoutineTemplateRecord | null> {
    if (!Types.ObjectId.isValid(userId)) return null;
    const doc = await RoutineTemplateModel.findOne({ userId: new Types.ObjectId(userId) });
    return doc ? mapTemplate(doc) : null;
  }

  async upsertTemplate(
    userId: string,
    blocks: RoutineTemplateBlockRecord[],
  ): Promise<RoutineTemplateRecord> {
    const doc = await RoutineTemplateModel.findOneAndUpdate(
      { userId: new Types.ObjectId(userId) },
      { $set: { userId: new Types.ObjectId(userId), blocks } },
      { new: true, upsert: true, runValidators: true },
    );
    return mapTemplate(doc);
  }
}

export class MongooseStreakRepository implements StreakRepository {
  async getMonth(userId: string, monthKey: string): Promise<MonthlyStreakRecord | null> {
    if (!Types.ObjectId.isValid(userId)) return null;
    const doc = await MonthlyStreakModel.findOne({
      userId: new Types.ObjectId(userId),
      monthKey,
    });
    return doc ? mapStreak(doc) : null;
  }

  async listMonths(userId: string): Promise<MonthlyStreakRecord[]> {
    if (!Types.ObjectId.isValid(userId)) return [];
    const docs = await MonthlyStreakModel.find({
      userId: new Types.ObjectId(userId),
    }).sort({ monthKey: -1 });
    return docs.map(mapStreak);
  }

  async saveMonth(
    userId: string,
    data: Omit<MonthlyStreakRecord, 'id' | 'userId'>,
  ): Promise<MonthlyStreakRecord> {
    const doc = await MonthlyStreakModel.findOneAndUpdate(
      { userId: new Types.ObjectId(userId), monthKey: data.monthKey },
      { $set: { userId: new Types.ObjectId(userId), ...data } },
      { new: true, upsert: true, runValidators: true },
    );
    return mapStreak(doc);
  }

  async archivePastMonths(userId: string, currentMonthKey: string): Promise<void> {
    if (!Types.ObjectId.isValid(userId)) return;
    await MonthlyStreakModel.updateMany(
      {
        userId: new Types.ObjectId(userId),
        monthKey: { $lt: currentMonthKey },
        isArchived: false,
      },
      { $set: { isArchived: true } },
    );
  }
}

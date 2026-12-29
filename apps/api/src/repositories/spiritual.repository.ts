import type { AdhkarCategory } from '@routine/shared';
import { Types } from 'mongoose';
import {
  AdhkarDailyLogModel,
  AyahReflectionModel,
  QuranProgressModel,
  type AdhkarDailyLogDocument,
  type AdhkarSectionSubdoc,
  type AyahReflectionDocument,
  type QuranProgressDocument,
} from '../models/spiritual.models.js';

export interface DhikrCounterRecord {
  dhikrId: string;
  currentCount: number;
  targetCount: number;
}

export interface AdhkarSectionRecord {
  completed: boolean;
  completedAt: Date | null;
  counters: DhikrCounterRecord[];
}

export interface AdhkarDailyLogRecord {
  id: string;
  userId: string;
  dateKey: string;
  morning: AdhkarSectionRecord;
  evening: AdhkarSectionRecord;
  sleep: AdhkarSectionRecord;
}

export interface QuranProgressRecord {
  id: string;
  userId: string;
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
  completed?: boolean;
  createdAt: Date;
}

export interface AyahReflectionRecord {
  id: string;
  userId: string;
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

export interface SpiritualRepository {
  getAdhkarLog(userId: string, dateKey: string): Promise<AdhkarDailyLogRecord | null>;
  upsertAdhkarLog(
    userId: string,
    dateKey: string,
    sections: Record<AdhkarCategory, AdhkarSectionRecord>,
  ): Promise<AdhkarDailyLogRecord>;

  createQuranProgress(
    userId: string,
    data: Omit<QuranProgressRecord, 'id' | 'userId' | 'createdAt'>,
  ): Promise<QuranProgressRecord>;
  listQuranProgress(
    userId: string,
    filter: { dateKey?: string; monthKey?: string; dimension?: 'read' | 'memorized' | 'understood' },
  ): Promise<QuranProgressRecord[]>;
  findQuranProgressById?(userId: string, id: string): Promise<QuranProgressRecord | null>;
  updateQuranProgress?(
    userId: string,
    id: string,
    patch: Partial<{
      surahNumber: number;
      surahName: string;
      fromAyah: number;
      toAyah: number;
      dimensions: { read: boolean; memorized: boolean; understood: boolean };
      pagesCount: number | null;
      notes: string | null;
      completed: boolean;
    }>,
  ): Promise<QuranProgressRecord | null>;
  deleteQuranProgress(userId: string, id: string): Promise<boolean>;

  createReflection(
    userId: string,
    data: Omit<AyahReflectionRecord, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
  ): Promise<AyahReflectionRecord>;
  listReflections(userId: string, filter: { favoriteOnly?: boolean }): Promise<AyahReflectionRecord[]>;
  updateReflection(
    userId: string,
    id: string,
    patch: Partial<{
      ayahText: string | null;
      reflection: string;
      tags: string[];
      isFavorite: boolean;
    }>,
  ): Promise<AyahReflectionRecord | null>;
  deleteReflection(userId: string, id: string): Promise<boolean>;
}

function mapAdhkarSection(section: AdhkarSectionSubdoc): AdhkarSectionRecord {
  return {
    completed: section.completed,
    completedAt: section.completedAt,
    counters: section.counters.map((c) => ({
      dhikrId: c.dhikrId,
      currentCount: c.currentCount,
      targetCount: c.targetCount,
    })),
  };
}

function mapAdhkarLog(doc: AdhkarDailyLogDocument): AdhkarDailyLogRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    dateKey: doc.dateKey,
    morning: mapAdhkarSection(doc.morning),
    evening: mapAdhkarSection(doc.evening),
    sleep: mapAdhkarSection(doc.sleep),
  };
}

function mapQuran(doc: QuranProgressDocument): QuranProgressRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    dateKey: doc.dateKey,
    monthKey: doc.monthKey,
    surahNumber: doc.surahNumber,
    surahName: doc.surahName,
    fromAyah: doc.fromAyah,
    toAyah: doc.toAyah,
    dimensions: {
      read: doc.dimensions.read,
      memorized: doc.dimensions.memorized,
      understood: doc.dimensions.understood,
    },
    pagesCount: doc.pagesCount,
    notes: doc.notes,
    completed: doc.completed ?? true,
    createdAt: doc.createdAt,
  };
}

function mapReflection(doc: AyahReflectionDocument): AyahReflectionRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    surahNumber: doc.surahNumber,
    surahName: doc.surahName,
    ayahNumber: doc.ayahNumber,
    ayahText: doc.ayahText,
    reflection: doc.reflection,
    tags: [...doc.tags],
    isFavorite: doc.isFavorite,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export class MongooseSpiritualRepository implements SpiritualRepository {
  async getAdhkarLog(userId: string, dateKey: string): Promise<AdhkarDailyLogRecord | null> {
    if (!Types.ObjectId.isValid(userId)) return null;
    const doc = await AdhkarDailyLogModel.findOne({
      userId: new Types.ObjectId(userId),
      dateKey,
    });
    return doc ? mapAdhkarLog(doc) : null;
  }

  async upsertAdhkarLog(
    userId: string,
    dateKey: string,
    sections: Record<AdhkarCategory, AdhkarSectionRecord>,
  ): Promise<AdhkarDailyLogRecord> {
    const doc = await AdhkarDailyLogModel.findOneAndUpdate(
      { userId: new Types.ObjectId(userId), dateKey },
      {
        $set: {
          userId: new Types.ObjectId(userId),
          dateKey,
          morning: sections.morning,
          evening: sections.evening,
          sleep: sections.sleep,
        },
      },
      { new: true, upsert: true, runValidators: true },
    );
    return mapAdhkarLog(doc);
  }

  async createQuranProgress(
    userId: string,
    data: Omit<QuranProgressRecord, 'id' | 'userId' | 'createdAt'>,
  ): Promise<QuranProgressRecord> {
    const doc = await QuranProgressModel.create({
      userId: new Types.ObjectId(userId),
      ...data,
    });
    return mapQuran(doc);
  }

  async listQuranProgress(
    userId: string,
    filter: { dateKey?: string; monthKey?: string; dimension?: 'read' | 'memorized' | 'understood' },
  ): Promise<QuranProgressRecord[]> {
    if (!Types.ObjectId.isValid(userId)) return [];
    const query: Record<string, unknown> = { userId: new Types.ObjectId(userId) };
    if (filter.dateKey) query.dateKey = filter.dateKey;
    if (filter.monthKey) query.monthKey = filter.monthKey;
    if (filter.dimension) query[`dimensions.${filter.dimension}`] = true;
    const docs = await QuranProgressModel.find(query).sort({ dateKey: -1, createdAt: -1 });
    return docs.map(mapQuran);
  }

  async findQuranProgressById(userId: string, id: string): Promise<QuranProgressRecord | null> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return null;
    const doc = await QuranProgressModel.findOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });
    return doc ? mapQuran(doc) : null;
  }

  async updateQuranProgress(
    userId: string,
    id: string,
    patch: Partial<{
      surahNumber: number;
      surahName: string;
      fromAyah: number;
      toAyah: number;
      dimensions: { read: boolean; memorized: boolean; understood: boolean };
      pagesCount: number | null;
      notes: string | null;
      completed: boolean;
    }>,
  ): Promise<QuranProgressRecord | null> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return null;
    const doc = await QuranProgressModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), userId: new Types.ObjectId(userId) },
      { $set: patch },
      { new: true, runValidators: true },
    );
    return doc ? mapQuran(doc) : null;
  }

  async deleteQuranProgress(userId: string, id: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return false;
    const res = await QuranProgressModel.deleteOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });
    return res.deletedCount === 1;
  }

  async createReflection(
    userId: string,
    data: Omit<AyahReflectionRecord, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
  ): Promise<AyahReflectionRecord> {
    const doc = await AyahReflectionModel.create({
      userId: new Types.ObjectId(userId),
      ...data,
    });
    return mapReflection(doc);
  }

  async listReflections(
    userId: string,
    filter: { favoriteOnly?: boolean },
  ): Promise<AyahReflectionRecord[]> {
    if (!Types.ObjectId.isValid(userId)) return [];
    const query: Record<string, unknown> = { userId: new Types.ObjectId(userId) };
    if (filter.favoriteOnly) query.isFavorite = true;
    const docs = await AyahReflectionModel.find(query).sort({ createdAt: -1 });
    return docs.map(mapReflection);
  }

  async updateReflection(
    userId: string,
    id: string,
    patch: Partial<{
      ayahText: string | null;
      reflection: string;
      tags: string[];
      isFavorite: boolean;
    }>,
  ): Promise<AyahReflectionRecord | null> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return null;
    const doc = await AyahReflectionModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), userId: new Types.ObjectId(userId) },
      { $set: patch },
      { new: true, runValidators: true },
    );
    return doc ? mapReflection(doc) : null;
  }

  async deleteReflection(userId: string, id: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return false;
    const res = await AyahReflectionModel.deleteOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });
    return res.deletedCount === 1;
  }
}

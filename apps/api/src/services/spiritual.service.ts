import type {
  AdhkarCategory,
  CreateAyahReflectionInput,
  CreateQuranProgressInput,
  UpdateAdhkarCounterInput,
  UpdateAyahReflectionInput,
  UpdateQuranProgressInput,
} from '@routine/shared';
import {
  ADHKAR_CATALOG,
  findAdhkarCatalogItem,
  getAdhkarByCategory,
} from '../constants/adhkar-catalog.js';
import type {
  AdhkarDailyLogRecord,
  AdhkarSectionRecord,
  SpiritualRepository,
} from '../repositories/spiritual.repository.js';
import { ApiError } from '../utils/api-error.js';
import { getMonthKeyFromDateKey } from '../utils/date-key.js';

const CATEGORIES: readonly AdhkarCategory[] = ['morning', 'evening', 'sleep'];

function hydrateSection(
  category: AdhkarCategory,
  saved?: AdhkarSectionRecord,
): AdhkarSectionRecord {
  const catalogItems = getAdhkarByCategory(category);
  const savedMap = new Map((saved?.counters ?? []).map((c) => [c.dhikrId, c.currentCount]));

  const counters = catalogItems.map((item) => ({
    dhikrId: item.id,
    currentCount: Math.min(item.targetCount, savedMap.get(item.id) ?? 0),
    targetCount: item.targetCount,
  }));

  const completed =
    counters.length > 0 && counters.every((counter) => counter.currentCount >= counter.targetCount);

  return {
    completed,
    completedAt: completed ? (saved?.completedAt ?? null) : null,
    counters,
  };
}

function hydrateAllSections(
  saved: AdhkarDailyLogRecord | null,
): Record<AdhkarCategory, AdhkarSectionRecord> {
  return {
    morning: hydrateSection('morning', saved?.morning),
    evening: hydrateSection('evening', saved?.evening),
    sleep: hydrateSection('sleep', saved?.sleep),
  };
}

export class SpiritualService {
  constructor(private readonly spiritualRepo: SpiritualRepository) {}

  getAdhkarCatalog() {
    return {
      categories: {
        morning: ADHKAR_CATALOG.filter((item) => item.category === 'morning'),
        evening: ADHKAR_CATALOG.filter((item) => item.category === 'evening'),
        sleep: ADHKAR_CATALOG.filter((item) => item.category === 'sleep'),
      },
    };
  }

  async getDailyAdhkar(userId: string, dateKey: string) {
    const saved = await this.spiritualRepo.getAdhkarLog(userId, dateKey);
    const sections = hydrateAllSections(saved);
    const completedSections = CATEGORIES.filter((cat) => sections[cat].completed).length;

    return {
      dateKey,
      sections,
      completedSections,
      totalSections: CATEGORIES.length,
    };
  }

  async updateAdhkarCounter(
    userId: string,
    dateKey: string,
    input: UpdateAdhkarCounterInput,
  ) {
    const catalogItem = findAdhkarCatalogItem(input.category, input.dhikrId);
    if (!catalogItem) {
      throw ApiError.badRequest('Unknown Adhkar item for this category.', undefined, 'INVALID_DHIKR');
    }

    const existing = await this.spiritualRepo.getAdhkarLog(userId, dateKey);
    const sections = hydrateAllSections(existing);
    const targetSection = sections[input.category];

    targetSection.counters = targetSection.counters.map((counter) => {
      if (counter.dhikrId !== input.dhikrId) return counter;
      if (input.action === 'complete') {
        return { ...counter, currentCount: counter.targetCount };
      }
      if (input.action === 'reset') {
        return { ...counter, currentCount: 0 };
      }
      return {
        ...counter,
        currentCount: Math.min(counter.targetCount, counter.currentCount + 1),
      };
    });

    const isNowComplete = targetSection.counters.every(
      (counter) => counter.currentCount >= counter.targetCount,
    );
    targetSection.completed = isNowComplete;
    targetSection.completedAt = isNowComplete ? (targetSection.completedAt ?? new Date()) : null;

    const saved = await this.spiritualRepo.upsertAdhkarLog(userId, dateKey, sections);
    const completedSections = CATEGORIES.filter((cat) => saved[cat].completed).length;

    return {
      dateKey: saved.dateKey,
      sections: {
        morning: saved.morning,
        evening: saved.evening,
        sleep: saved.sleep,
      },
      completedSections,
      totalSections: CATEGORIES.length,
    };
  }

  async createQuranProgress(userId: string, input: CreateQuranProgressInput) {
    return this.spiritualRepo.createQuranProgress(userId, {
      dateKey: input.dateKey,
      monthKey: getMonthKeyFromDateKey(input.dateKey),
      surahNumber: input.surahNumber,
      surahName: input.surahName,
      fromAyah: input.fromAyah,
      toAyah: input.toAyah,
      dimensions: input.dimensions,
      pagesCount: input.pagesCount ?? null,
      notes: input.notes ?? null,
      completed: input.completed ?? false,
    });
  }

  async updateQuranProgress(userId: string, id: string, input: UpdateQuranProgressInput) {
    if (!this.spiritualRepo.findQuranProgressById || !this.spiritualRepo.updateQuranProgress) {
      throw ApiError.notFound('Quran progress log not found.', 'QURAN_LOG_NOT_FOUND');
    }
    const existing = await this.spiritualRepo.findQuranProgressById(userId, id);
    if (!existing) {
      throw ApiError.notFound('Quran progress log not found.', 'QURAN_LOG_NOT_FOUND');
    }

    const nextFrom = input.fromAyah ?? existing.fromAyah;
    const nextTo = input.toAyah ?? existing.toAyah;
    if (nextTo < nextFrom) {
      throw ApiError.badRequest(
        'Ending Ayah must be greater than or equal to starting Ayah.',
        undefined,
        'INVALID_AYAH_RANGE',
      );
    }

    const patch: Parameters<NonNullable<SpiritualRepository['updateQuranProgress']>>[2] = {};
    if (input.surahNumber !== undefined) patch.surahNumber = input.surahNumber;
    if (input.surahName !== undefined) patch.surahName = input.surahName;
    if (input.fromAyah !== undefined) patch.fromAyah = input.fromAyah;
    if (input.toAyah !== undefined) patch.toAyah = input.toAyah;
    if (input.dimensions !== undefined) patch.dimensions = input.dimensions;
    if (input.pagesCount !== undefined) patch.pagesCount = input.pagesCount;
    if (input.notes !== undefined) patch.notes = input.notes;
    if (input.completed !== undefined) patch.completed = input.completed;

    const updated = await this.spiritualRepo.updateQuranProgress(userId, id, patch);
    if (!updated) {
      throw ApiError.notFound('Quran progress log not found.', 'QURAN_LOG_NOT_FOUND');
    }
    return updated;
  }

  async listQuranProgress(
    userId: string,
    filter: { dateKey?: string; monthKey?: string; dimension?: 'read' | 'memorized' | 'understood' },
  ) {
    const entries = await this.spiritualRepo.listQuranProgress(userId, filter);
    return {
      entries,
      summary: {
        readCount: entries.filter((e) => e.dimensions.read).length,
        memorizedCount: entries.filter((e) => e.dimensions.memorized).length,
        understoodCount: entries.filter((e) => e.dimensions.understood).length,
      },
    };
  }

  async deleteQuranProgress(userId: string, id: string) {
    const deleted = await this.spiritualRepo.deleteQuranProgress(userId, id);
    if (!deleted) {
      throw ApiError.notFound('Quran progress log not found.', 'QURAN_LOG_NOT_FOUND');
    }
  }

  async createReflection(userId: string, input: CreateAyahReflectionInput) {
    return this.spiritualRepo.createReflection(userId, {
      surahNumber: input.surahNumber ?? null,
      surahName: input.surahName,
      ayahNumber: input.ayahNumber,
      ayahText: input.ayahText ?? null,
      reflection: input.reflection,
      tags: input.tags,
      isFavorite: input.isFavorite,
    });
  }

  async listReflections(userId: string, filter: { favoriteOnly?: boolean }) {
    return this.spiritualRepo.listReflections(userId, filter);
  }

  async updateReflection(userId: string, id: string, input: UpdateAyahReflectionInput) {
    const patch: Parameters<SpiritualRepository['updateReflection']>[2] = {};
    if (input.ayahText !== undefined) patch.ayahText = input.ayahText;
    if (input.reflection !== undefined) patch.reflection = input.reflection;
    if (input.tags !== undefined) patch.tags = input.tags;
    if (input.isFavorite !== undefined) patch.isFavorite = input.isFavorite;

    const updated = await this.spiritualRepo.updateReflection(userId, id, patch);
    if (!updated) {
      throw ApiError.notFound('Ayah reflection not found.', 'REFLECTION_NOT_FOUND');
    }
    return updated;
  }

  async deleteReflection(userId: string, id: string) {
    const deleted = await this.spiritualRepo.deleteReflection(userId, id);
    if (!deleted) {
      throw ApiError.notFound('Ayah reflection not found.', 'REFLECTION_NOT_FOUND');
    }
  }
}

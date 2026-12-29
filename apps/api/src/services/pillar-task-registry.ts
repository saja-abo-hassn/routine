import type {
  AdhkarCategory,
  Language,
  LinkedAction,
  MealSlotKey,
  PillarKey,
} from '@routine/shared';
import type { CultureRepository } from '../repositories/culture.repository.js';
import type { HealthRepository } from '../repositories/health.repository.js';
import type { SelfCareRepository } from '../repositories/self-care.repository.js';
import type { SpiritualRepository } from '../repositories/spiritual.repository.js';
import type { WorkRepository } from '../repositories/work.repository.js';
import type { CultureService } from './culture.service.js';
import type { HealthService } from './health.service.js';
import type { SelfCareService } from './self-care.service.js';
import type { SpiritualService } from './spiritual.service.js';
import type { WorkService } from './work.service.js';
import {
  getDayOfWeekFromDateKey,
  getMonthKeyFromDateKey,
  getTodayDateKey,
} from '../utils/date-key.js';

export interface SyncedPillarItem {
  entityId: string;
  linkedPillar: PillarKey;
  linkedAction: LinkedAction;
  title: string;
  notes: string | null;
  defaultStartTime: string;
  defaultEndTime: string;
  hasExplicitTime: boolean;
  isCompleted: boolean;
  completedAt: Date | null;
  sourceDateKey: string | null;
  legacySourceRoutineBlockId?: string | null;
}

export interface PillarItemUpdatePatch {
  title?: string;
  notes?: string | null;
  startTime?: string;
  endTime?: string;
}

export interface PillarCreateFromBlockInput {
  title: string;
  notes: string | null;
  startTime: string;
  endTime: string;
  linkedAction: LinkedAction;
}

export interface PillarAdapterContext {
  todayDateKey: string;
  timezone: string;
  language: Language;
}

/**
 * Contract implemented by every life pillar so Daily Routine acts as a
 * unified single-source view across current and future sections.
 */
export interface PillarRoutineAdapter {
  readonly pillar: PillarKey;
  listItemsForDate(
    userId: string,
    dateKey: string,
    context: PillarAdapterContext,
  ): Promise<SyncedPillarItem[]>;
  updateItem(
    userId: string,
    entityId: string,
    patch: PillarItemUpdatePatch,
    dateKey: string,
  ): Promise<boolean>;
  toggleItem(
    userId: string,
    entityId: string,
    dateKey: string,
    completed: boolean,
    now: Date,
  ): Promise<boolean>;
  deleteItem(userId: string, entityId: string, dateKey: string): Promise<boolean>;
  createItemFromBlock?(
    userId: string,
    dateKey: string,
    input: PillarCreateFromBlockInput,
  ): Promise<string | null>;
  matchesLegacyEntityId?(rawEntityId: string): boolean;
}

function parseMinutes(time24: string): number {
  const [hoursText, minsText] = time24.split(':');
  const hours = Number(hoursText ?? 0);
  const mins = Number(minsText ?? 0);
  return hours * 60 + mins;
}

function formatMinutes(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMinutes));
  const hours = Math.floor(clamped / 60);
  const mins = clamped % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function buildTimeRange(
  startTime: string,
  durationMinutes: number,
): { startTime: string; endTime: string } {
  const startTotal = parseMinutes(startTime);
  const safeDuration = Math.max(5, Math.min(360, durationMinutes));
  const maxStart = 23 * 60 + 54;
  const normalizedStart = Math.min(startTotal, maxStart);
  const normalizedEnd = Math.min(23 * 60 + 59, normalizedStart + safeDuration);
  return {
    startTime: formatMinutes(normalizedStart),
    endTime: formatMinutes(Math.max(normalizedStart + 5, normalizedEnd)),
  };
}

export function computeDurationMinutes(startTime: string, endTime: string): number {
  return Math.max(5, Math.min(360, parseMinutes(endTime) - parseMinutes(startTime)));
}

const MEAL_DEFAULT_TIMES: Record<MealSlotKey, { start: string; duration: number }> = {
  breakfast: { start: '08:00', duration: 30 },
  snack1: { start: '11:00', duration: 15 },
  lunch: { start: '14:00', duration: 30 },
  snack2: { start: '17:00', duration: 15 },
  dinner: { start: '20:00', duration: 30 },
};

const MEAL_LABELS: Record<Language, Record<MealSlotKey, string>> = {
  ar: {
    breakfast: 'الإفطار',
    snack1: 'وجبة خفيفة ١',
    lunch: 'الغداء',
    snack2: 'وجبة خفيفة ٢',
    dinner: 'العشاء',
  },
  en: {
    breakfast: 'Breakfast',
    snack1: 'Morning Snack',
    lunch: 'Lunch',
    snack2: 'Evening Snack',
    dinner: 'Dinner',
  },
};

const ADHKAR_SLOT_CONFIG: Record<
  AdhkarCategory,
  { startTime: string; endTime: string; titleAr: string; titleEn: string }
> = {
  morning: {
    startTime: '06:00',
    endTime: '06:15',
    titleAr: 'أذكار الصباح',
    titleEn: 'Morning Adhkar',
  },
  evening: {
    startTime: '17:30',
    endTime: '17:45',
    titleAr: 'أذكار المساء',
    titleEn: 'Evening Adhkar',
  },
  sleep: {
    startTime: '22:00',
    endTime: '22:15',
    titleAr: 'أذكار النوم',
    titleEn: 'Sleep Adhkar',
  },
};

export function createWorkPillarAdapter(
  workRepo: WorkRepository,
  workService?: Pick<WorkService, 'createAppointment' | 'updateAppointment'>,
): PillarRoutineAdapter {
  return {
    pillar: 'work',

    async listItemsForDate(userId, dateKey, { todayDateKey }) {
      const [allTasks, dateAppointments] = await Promise.all([
        workRepo.listTasks(userId, {}),
        workRepo.listAppointments(userId, { dateKey }),
      ]);

      const items: SyncedPillarItem[] = [];
      const isTodayView = dateKey === todayDateKey;

      for (const task of allTasks) {
        const belongsOnDate =
          task.dateKey === dateKey ||
          (isTodayView && task.status !== 'completed' && task.dateKey <= todayDateKey);
        if (!belongsOnDate) continue;

        const baseStart = task.dueTime ?? '09:00';
        const range = buildTimeRange(baseStart, 30);
        items.push({
          entityId: task.id,
          linkedPillar: 'work',
          linkedAction: 'task',
          title: task.title,
          notes: task.description,
          defaultStartTime: range.startTime,
          defaultEndTime: range.endTime,
          hasExplicitTime: Boolean(task.dueTime),
          isCompleted: task.status === 'completed',
          completedAt: task.completedAt,
          sourceDateKey: task.dateKey,
          legacySourceRoutineBlockId: task.sourceRoutineBlockId ?? null,
        });
      }

      for (const appt of dateAppointments) {
        if (appt.status === 'cancelled') continue;
        items.push({
          entityId: `appt:${appt.id}`,
          linkedPillar: 'work',
          linkedAction: 'appointment',
          title: appt.title,
          notes: appt.locationOrLink ?? appt.notes,
          defaultStartTime: appt.startTime,
          defaultEndTime: appt.endTime,
          hasExplicitTime: true,
          isCompleted: appt.status === 'completed',
          completedAt: null,
          sourceDateKey: appt.dateKey,
        });
      }

      return items;
    },

    async updateItem(userId, entityId, patch) {
      if (entityId.startsWith('appt:')) {
        const apptId = entityId.slice(5);
        if (workService) {
          const updateInput: Parameters<WorkService['updateAppointment']>[2] = {};
          if (patch.title !== undefined) updateInput.title = patch.title;
          if (patch.notes !== undefined) updateInput.notes = patch.notes;
          if (patch.startTime !== undefined) updateInput.startTime = patch.startTime;
          if (patch.endTime !== undefined) updateInput.endTime = patch.endTime;
          if (Object.keys(updateInput).length === 0) return true;
          try {
            await workService.updateAppointment(userId, apptId, updateInput);
            return true;
          } catch {
            return false;
          }
        }
        const existing = await workRepo.findAppointmentById(userId, apptId);
        if (!existing) return false;
        const repoPatch: Parameters<WorkRepository['updateAppointment']>[2] = {};
        if (patch.title !== undefined) repoPatch.title = patch.title;
        if (patch.notes !== undefined) repoPatch.notes = patch.notes;
        if (patch.startTime !== undefined) repoPatch.startTime = patch.startTime;
        if (patch.endTime !== undefined) repoPatch.endTime = patch.endTime;
        await workRepo.updateAppointment(userId, apptId, repoPatch);
        return true;
      }

      const taskPatch: Parameters<WorkRepository['updateTask']>[2] = {};
      if (patch.title !== undefined) taskPatch.title = patch.title;
      if (patch.notes !== undefined) taskPatch.description = patch.notes;
      if (patch.startTime !== undefined) taskPatch.dueTime = patch.startTime;
      if (Object.keys(taskPatch).length === 0) return true;
      const updated = await workRepo.updateTask(userId, entityId, taskPatch);
      return Boolean(updated);
    },

    async toggleItem(userId, entityId, _dateKey, completed, now) {
      if (entityId.startsWith('appt:')) {
        const apptId = entityId.slice(5);
        const updated = await workRepo.updateAppointment(userId, apptId, {
          status: completed ? 'completed' : 'scheduled',
        });
        return Boolean(updated);
      }

      const updated = await workRepo.updateTask(userId, entityId, {
        status: completed ? 'completed' : 'pending',
        completedAt: completed ? now : null,
      });
      return Boolean(updated);
    },

    async deleteItem(userId, entityId) {
      if (entityId.startsWith('appt:')) {
        return workRepo.deleteAppointment(userId, entityId.slice(5));
      }
      return workRepo.deleteTask(userId, entityId);
    },

    async createItemFromBlock(userId, dateKey, input) {
      if (input.linkedAction === 'appointment' && workService) {
        const created = await workService.createAppointment(userId, {
          title: input.title,
          dateKey,
          startTime: input.startTime,
          endTime: input.endTime,
          ...(input.notes ? { notes: input.notes } : {}),
          reminderMinutesBefore: 15,
          reminderChannel: 'in_app',
        });
        return `appt:${created.id}`;
      }

      const created = await workRepo.createTask(userId, {
        title: input.title,
        description: input.notes,
        dateKey,
        monthKey: getMonthKeyFromDateKey(dateKey),
        dueTime: input.startTime,
        priority: 'medium',
        status: 'pending',
      });
      return created.id;
    },
  };
}

export function createHealthPillarAdapter(
  healthRepo: HealthRepository,
  healthService?: Pick<HealthService, 'upsertDailyMeals'>,
): PillarRoutineAdapter {
  return {
    pillar: 'health',

    async listItemsForDate(userId, dateKey, { todayDateKey, language }) {
      const [allWorkouts, mealLog] = await Promise.all([
        healthRepo.listWorkoutLogs(userId, {}),
        healthRepo.getDailyMealLog(userId, dateKey),
      ]);

      const items: SyncedPillarItem[] = [];
      const isTodayView = dateKey === todayDateKey;

      for (const workout of allWorkouts) {
        const belongsOnDate =
          workout.dateKey === dateKey ||
          (isTodayView && !workout.completed && workout.dateKey <= todayDateKey);
        if (!belongsOnDate) continue;

        const range = buildTimeRange('07:30', workout.durationMinutes);
        items.push({
          entityId: workout.id,
          linkedPillar: 'health',
          linkedAction: 'workout',
          title: workout.title,
          notes: workout.notes,
          defaultStartTime: range.startTime,
          defaultEndTime: range.endTime,
          hasExplicitTime: false,
          isCompleted: workout.completed,
          completedAt: workout.completedAt,
          sourceDateKey: workout.dateKey,
          legacySourceRoutineBlockId: workout.sourceRoutineBlockId ?? null,
        });
      }

      if (mealLog) {
        const slots: readonly MealSlotKey[] = ['breakfast', 'snack1', 'lunch', 'snack2', 'dinner'];
        for (const slotKey of slots) {
          const slot = mealLog.meals[slotKey];
          if (slot.plannedItems.length === 0 && !slot.completed) continue;

          const config = MEAL_DEFAULT_TIMES[slotKey];
          const range = buildTimeRange(config.start, config.duration);
          const slotLabel = MEAL_LABELS[language][slotKey];
          const detail = slot.plannedItems.join('، ');
          items.push({
            entityId: `meal:${slotKey}`,
            linkedPillar: 'health',
            linkedAction: 'meal',
            title: detail ? `${slotLabel}: ${detail}` : slotLabel,
            notes: slot.notes,
            defaultStartTime: range.startTime,
            defaultEndTime: range.endTime,
            hasExplicitTime: false,
            isCompleted: slot.completed,
            completedAt: slot.completedAt,
            sourceDateKey: dateKey,
          });
        }
      }

      return items;
    },

    async updateItem(userId, entityId, patch, dateKey) {
      if (entityId.startsWith('meal:')) {
        if (!healthService) return false;
        const slotKey = entityId.slice(5) as MealSlotKey;
        const existing = await healthRepo.getDailyMealLog(userId, dateKey);
        if (!existing) return false;
        const currentSlot = existing.meals[slotKey];
        const nextItems =
          patch.title !== undefined
            ? patch.title
                .replace(/^[^:]+:\s*/, '')
                .split(/[،,]/)
                .map((item) => item.trim())
                .filter(Boolean)
            : currentSlot.plannedItems;
        await healthService.upsertDailyMeals(userId, dateKey, {
          [slotKey]: {
            plannedItems: nextItems,
            completed: currentSlot.completed,
            ...(patch.notes !== undefined
              ? patch.notes
                ? { notes: patch.notes }
                : {}
              : currentSlot.notes
                ? { notes: currentSlot.notes }
                : {}),
          },
        });
        return true;
      }

      const workoutPatch: Parameters<HealthRepository['updateWorkoutLog']>[2] = {};
      if (patch.title !== undefined) workoutPatch.title = patch.title;
      if (patch.notes !== undefined) workoutPatch.notes = patch.notes;
      if (patch.startTime !== undefined && patch.endTime !== undefined) {
        workoutPatch.durationMinutes = computeDurationMinutes(patch.startTime, patch.endTime);
      }
      if (Object.keys(workoutPatch).length === 0) return true;
      const updated = await healthRepo.updateWorkoutLog(userId, entityId, workoutPatch);
      return Boolean(updated);
    },

    async toggleItem(userId, entityId, dateKey, completed, now) {
      if (entityId.startsWith('meal:')) {
        if (!healthService) return false;
        const slotKey = entityId.slice(5) as MealSlotKey;
        const existing = await healthRepo.getDailyMealLog(userId, dateKey);
        if (!existing) return false;
        const currentSlot = existing.meals[slotKey];
        await healthService.upsertDailyMeals(userId, dateKey, {
          [slotKey]: {
            plannedItems: currentSlot.plannedItems,
            completed,
            ...(currentSlot.notes ? { notes: currentSlot.notes } : {}),
          },
        });
        return true;
      }

      const updated = await healthRepo.updateWorkoutLog(userId, entityId, {
        completed,
        completedAt: completed ? now : null,
      });
      return Boolean(updated);
    },

    async deleteItem(userId, entityId, dateKey) {
      if (entityId.startsWith('meal:')) {
        if (!healthService) return false;
        const slotKey = entityId.slice(5) as MealSlotKey;
        await healthService.upsertDailyMeals(userId, dateKey, {
          [slotKey]: {
            plannedItems: [],
            completed: false,
          },
        });
        return true;
      }
      return healthRepo.deleteWorkoutLog(userId, entityId);
    },

    async createItemFromBlock(userId, dateKey, input) {
      if (input.linkedAction === 'workout') {
        const created = await healthRepo.createWorkoutLog(userId, {
          dateKey,
          monthKey: getMonthKeyFromDateKey(dateKey),
          title: input.title,
          workoutType: 'other',
          durationMinutes: computeDurationMinutes(input.startTime, input.endTime),
          completed: false,
          completedAt: null,
          notes: input.notes,
        });
        return created.id;
      }
      return null;
    },
  };
}

export function createSelfCarePillarAdapter(
  selfCareRepo: SelfCareRepository,
  selfCareService: Pick<SelfCareService, 'getDailyCareStatus' | 'toggleCareStep'>,
): PillarRoutineAdapter {
  function parseCareEntityId(entityId: string): { routineId: string; stepId: string } | null {
    if (!entityId.startsWith('care:')) return null;
    const rest = entityId.slice(5);
    const sep = rest.indexOf(':');
    if (sep <= 0) return null;
    return { routineId: rest.slice(0, sep), stepId: rest.slice(sep + 1) };
  }

  return {
    pillar: 'self_care',

    async listItemsForDate(userId, dateKey) {
      const dailyStatus = await selfCareService.getDailyCareStatus(userId, dateKey);
      const items: SyncedPillarItem[] = [];

      let amIndex = 0;
      let anyIndex = 0;
      let pmIndex = 0;

      for (const routine of dailyStatus.routines) {
        for (const step of routine.steps) {
          let baseStart = '12:30';
          if (step.timeSlot === 'am') {
            baseStart = formatMinutes(parseMinutes('07:00') + amIndex * 15);
            amIndex += 1;
          } else if (step.timeSlot === 'pm') {
            baseStart = formatMinutes(parseMinutes('21:30') + pmIndex * 15);
            pmIndex += 1;
          } else {
            baseStart = formatMinutes(parseMinutes('12:30') + anyIndex * 15);
            anyIndex += 1;
          }
          const range = buildTimeRange(baseStart, 15);
          items.push({
            entityId: `care:${routine.id}:${step.id}`,
            linkedPillar: 'self_care',
            linkedAction: 'care',
            title: `${routine.title} — ${step.title}`,
            notes: null,
            defaultStartTime: range.startTime,
            defaultEndTime: range.endTime,
            hasExplicitTime: false,
            isCompleted: Boolean(step.completed),
            completedAt: null,
            sourceDateKey: dateKey,
          });
        }
      }

      return items;
    },

    async updateItem(userId, entityId, patch) {
      const parsed = parseCareEntityId(entityId);
      if (!parsed) return false;
      const routine = await selfCareRepo.findRoutineById(userId, parsed.routineId);
      if (!routine) return false;

      if (patch.title !== undefined) {
        const prefix = `${routine.title} — `;
        const nextStepTitle = patch.title.startsWith(prefix)
          ? patch.title.slice(prefix.length).trim() || patch.title
          : patch.title;

        const nextSteps = routine.steps.map((step) =>
          step.id === parsed.stepId ? { ...step, title: nextStepTitle } : step,
        );
        await selfCareRepo.updateRoutine(userId, routine.id, { steps: nextSteps });
      }
      return true;
    },

    async toggleItem(userId, entityId, dateKey, completed) {
      const parsed = parseCareEntityId(entityId);
      if (!parsed) return false;
      try {
        await selfCareService.toggleCareStep(userId, dateKey, {
          routineId: parsed.routineId,
          stepId: parsed.stepId,
          completed,
        });
        return true;
      } catch {
        return false;
      }
    },

    async deleteItem(userId, entityId) {
      const parsed = parseCareEntityId(entityId);
      if (!parsed) return false;
      const routine = await selfCareRepo.findRoutineById(userId, parsed.routineId);
      if (!routine) return false;

      const remainingSteps = routine.steps.filter((step) => step.id !== parsed.stepId);
      if (remainingSteps.length === routine.steps.length) return false;

      if (remainingSteps.length === 0) {
        return selfCareRepo.deleteRoutine(userId, routine.id);
      }

      await selfCareRepo.updateRoutine(userId, routine.id, { steps: remainingSteps });
      return true;
    },

    async createItemFromBlock(userId, _dateKey, input) {
      if (input.linkedAction !== 'care') return null;
      const hour = Number(input.startTime.slice(0, 2));
      const timeSlot = hour < 12 ? 'am' : hour >= 18 ? 'pm' : 'any';
      const stepId = crypto.randomUUID();
      const created = await selfCareRepo.createRoutine(userId, {
        category: 'skincare',
        title: input.title,
        frequency: 'daily',
        daysOfWeek: [],
        steps: [{ id: stepId, title: input.title, timeSlot, order: 0 }],
        isActive: true,
      });
      return `care:${created.id}:${stepId}`;
    },
  };
}

export function createCulturePillarAdapter(
  cultureRepo: CultureRepository,
  cultureService?: Pick<CultureService, 'updateBook' | 'updateArticle' | 'updatePodcast'>,
): PillarRoutineAdapter {
  function resolveKind(entityId: string): { kind: 'book' | 'article' | 'podcast'; id: string } {
    if (entityId.startsWith('book:')) return { kind: 'book', id: entityId.slice(5) };
    if (entityId.startsWith('article:')) return { kind: 'article', id: entityId.slice(8) };
    if (entityId.startsWith('podcast:')) return { kind: 'podcast', id: entityId.slice(8) };
    return { kind: 'podcast', id: entityId };
  }

  return {
    pillar: 'culture',

    async listItemsForDate(userId, dateKey, { todayDateKey, timezone }) {
      const [books, articles, podcasts] = await Promise.all([
        cultureRepo.listBooks(userId),
        cultureRepo.listArticles(userId),
        cultureRepo.listPodcasts(userId),
      ]);

      const items: SyncedPillarItem[] = [];
      const isTodayView = dateKey === todayDateKey;

      for (const book of books) {
        const finishedDateKey = book.finishedAt
          ? getTodayDateKey(timezone, book.finishedAt)
          : null;
        const belongs =
          (isTodayView && book.status !== 'completed') || finishedDateKey === dateKey;
        if (!belongs) continue;

        items.push({
          entityId: `book:${book.id}`,
          linkedPillar: 'culture',
          linkedAction: 'reading',
          title: book.title,
          notes: book.author,
          defaultStartTime: '20:30',
          defaultEndTime: '21:00',
          hasExplicitTime: false,
          isCompleted: book.status === 'completed',
          completedAt: book.finishedAt,
          sourceDateKey: finishedDateKey,
        });
      }

      for (const article of articles) {
        const completedDateKey = article.completedAt
          ? getTodayDateKey(timezone, article.completedAt)
          : null;
        const belongs =
          (isTodayView && article.status === 'want_to_read') || completedDateKey === dateKey;
        if (!belongs) continue;

        items.push({
          entityId: `article:${article.id}`,
          linkedPillar: 'culture',
          linkedAction: 'reading',
          title: article.title,
          notes: article.notes ?? article.source,
          defaultStartTime: '18:30',
          defaultEndTime: '18:50',
          hasExplicitTime: false,
          isCompleted: article.status === 'completed',
          completedAt: article.completedAt,
          sourceDateKey: completedDateKey,
        });
      }

      for (const podcast of podcasts) {
        const completedDateKey = podcast.completedAt
          ? getTodayDateKey(timezone, podcast.completedAt)
          : null;
        const belongs =
          (isTodayView && podcast.status === 'to_listen') || completedDateKey === dateKey;
        if (!belongs) continue;

        const range = buildTimeRange('19:00', podcast.durationMinutes ?? 30);
        items.push({
          entityId: `podcast:${podcast.id}`,
          linkedPillar: 'culture',
          linkedAction: 'podcast',
          title: podcast.episodeTitle,
          notes: podcast.takeaways ?? podcast.showName,
          defaultStartTime: range.startTime,
          defaultEndTime: range.endTime,
          hasExplicitTime: false,
          isCompleted: podcast.status === 'completed',
          completedAt: podcast.completedAt,
          sourceDateKey: completedDateKey,
        });
      }

      return items;
    },

    matchesLegacyEntityId(rawEntityId) {
      return !rawEntityId.includes(':');
    },

    async updateItem(userId, entityId, patch) {
      const { kind, id } = resolveKind(entityId);
      if (kind === 'book') {
        const bookPatch: Parameters<CultureRepository['updateBook']>[2] = {};
        if (patch.title !== undefined) bookPatch.title = patch.title;
        if (Object.keys(bookPatch).length === 0) return true;
        const updated = await cultureRepo.updateBook(userId, id, bookPatch);
        return Boolean(updated);
      }
      if (kind === 'article') {
        const articlePatch: Parameters<CultureRepository['updateArticle']>[2] = {};
        if (patch.title !== undefined) articlePatch.title = patch.title;
        if (patch.notes !== undefined) articlePatch.notes = patch.notes;
        if (Object.keys(articlePatch).length === 0) return true;
        const updated = await cultureRepo.updateArticle(userId, id, articlePatch);
        return Boolean(updated);
      }

      const podcastPatch: Parameters<CultureRepository['updatePodcast']>[2] = {};
      if (patch.title !== undefined) podcastPatch.episodeTitle = patch.title;
      if (patch.notes !== undefined) podcastPatch.takeaways = patch.notes;
      if (patch.startTime !== undefined && patch.endTime !== undefined) {
        podcastPatch.durationMinutes = computeDurationMinutes(patch.startTime, patch.endTime);
      }
      if (Object.keys(podcastPatch).length === 0) return true;
      const updated = await cultureRepo.updatePodcast(userId, id, podcastPatch);
      return Boolean(updated);
    },

    async toggleItem(userId, entityId, _dateKey, completed, now) {
      const { kind, id } = resolveKind(entityId);
      try {
        if (kind === 'book') {
          if (cultureService) {
            await cultureService.updateBook(userId, id, {
              status: completed ? 'completed' : 'reading',
            });
          } else {
            await cultureRepo.updateBook(userId, id, {
              status: completed ? 'completed' : 'reading',
              finishedAt: completed ? now : null,
            });
          }
          return true;
        }
        if (kind === 'article') {
          if (cultureService) {
            await cultureService.updateArticle(userId, id, {
              status: completed ? 'completed' : 'want_to_read',
            });
          } else {
            await cultureRepo.updateArticle(userId, id, {
              status: completed ? 'completed' : 'want_to_read',
              completedAt: completed ? now : null,
            });
          }
          return true;
        }
        if (cultureService) {
          await cultureService.updatePodcast(userId, id, {
            status: completed ? 'completed' : 'to_listen',
          });
        } else {
          await cultureRepo.updatePodcast(userId, id, {
            status: completed ? 'completed' : 'to_listen',
            completedAt: completed ? now : null,
          });
        }
        return true;
      } catch {
        return false;
      }
    },

    async deleteItem(userId, entityId) {
      const { kind, id } = resolveKind(entityId);
      if (kind === 'book') return cultureRepo.deleteBook(userId, id);
      if (kind === 'article') return cultureRepo.deleteArticle(userId, id);
      return cultureRepo.deletePodcast(userId, id);
    },

    async createItemFromBlock(userId, _dateKey, input) {
      if (input.linkedAction === 'podcast') {
        const created = await cultureRepo.createPodcast(userId, {
          showName: input.notes || 'Daily Routine',
          episodeTitle: input.title,
          episodeUrl: null,
          status: 'to_listen',
          durationMinutes: computeDurationMinutes(input.startTime, input.endTime),
          takeaways: input.notes,
          completedAt: null,
        });
        return `podcast:${created.id}`;
      }
      const created = await cultureRepo.createArticle(userId, {
        title: input.title,
        url: null,
        source: null,
        status: 'want_to_read',
        notes: input.notes,
        completedAt: null,
      });
      return `article:${created.id}`;
    },
  };
}

export function createSpiritualPillarAdapter(
  spiritualRepo: SpiritualRepository,
  spiritualService?: Pick<SpiritualService, 'updateAdhkarCounter'>,
): PillarRoutineAdapter {
  const ADHKAR_CATEGORIES: readonly AdhkarCategory[] = ['morning', 'evening', 'sleep'];

  return {
    pillar: 'spiritual',

    async listItemsForDate(userId, dateKey, { todayDateKey, language }) {
      const [quranEntries, adhkarLog] = await Promise.all([
        spiritualRepo.listQuranProgress(userId, {}),
        spiritualRepo.getAdhkarLog(userId, dateKey),
      ]);

      const items: SyncedPillarItem[] = [];
      const isTodayView = dateKey === todayDateKey;

      for (const entry of quranEntries) {
        const completed = Boolean(entry.completed);
        const belongs =
          entry.dateKey === dateKey ||
          (isTodayView && !completed && entry.dateKey <= todayDateKey);
        if (!belongs) continue;

        items.push({
          entityId: `quran:${entry.id}`,
          linkedPillar: 'spiritual',
          linkedAction: 'quran',
          title: `${entry.surahName} (${entry.fromAyah}–${entry.toAyah})`,
          notes: entry.notes,
          defaultStartTime: '05:30',
          defaultEndTime: '06:00',
          hasExplicitTime: false,
          isCompleted: completed,
          completedAt: null,
          sourceDateKey: entry.dateKey,
        });
      }

      if (adhkarLog) {
        for (const cat of ADHKAR_CATEGORIES) {
          const section = adhkarLog[cat];
          const hasActivity =
            section.completed || section.counters.some((counter) => counter.currentCount > 0);
          if (!hasActivity) continue;

          const config = ADHKAR_SLOT_CONFIG[cat];
          items.push({
            entityId: `adhkar:${cat}`,
            linkedPillar: 'spiritual',
            linkedAction: 'adhkar',
            title: language === 'ar' ? config.titleAr : config.titleEn,
            notes: null,
            defaultStartTime: config.startTime,
            defaultEndTime: config.endTime,
            hasExplicitTime: false,
            isCompleted: section.completed,
            completedAt: section.completedAt,
            sourceDateKey: dateKey,
          });
        }
      }

      return items;
    },

    async updateItem(userId, entityId, patch) {
      if (!entityId.startsWith('quran:')) return true;
      const quranId = entityId.slice(6);
      if (!spiritualRepo.updateQuranProgress) return false;
      const cleanSurah =
        patch.title !== undefined ? patch.title.replace(/\s*\(\d+–\d+\)\s*$/, '').trim() : undefined;
      const quranPatch: Parameters<NonNullable<SpiritualRepository['updateQuranProgress']>>[2] = {};
      if (cleanSurah) quranPatch.surahName = cleanSurah;
      if (patch.notes !== undefined) quranPatch.notes = patch.notes;
      if (Object.keys(quranPatch).length === 0) return true;
      const updated = await spiritualRepo.updateQuranProgress(userId, quranId, quranPatch);
      return Boolean(updated);
    },

    async toggleItem(userId, entityId, dateKey, completed) {
      if (entityId.startsWith('adhkar:')) {
        const category = entityId.slice(7) as AdhkarCategory;
        const adhkarLog = await spiritualRepo.getAdhkarLog(userId, dateKey);
        if (!adhkarLog) return false;
        const counters = adhkarLog[category].counters;
        if (spiritualService) {
          for (const counter of counters) {
            await spiritualService.updateAdhkarCounter(userId, dateKey, {
              category,
              dhikrId: counter.dhikrId,
              action: completed ? 'complete' : 'reset',
            });
          }
          return true;
        }
        return false;
      }

      if (entityId.startsWith('quran:')) {
        const quranId = entityId.slice(6);
        if (!spiritualRepo.updateQuranProgress) return false;
        const updated = await spiritualRepo.updateQuranProgress(userId, quranId, { completed });
        return Boolean(updated);
      }

      return false;
    },

    async deleteItem(userId, entityId, dateKey) {
      if (entityId.startsWith('quran:')) {
        return spiritualRepo.deleteQuranProgress(userId, entityId.slice(6));
      }
      if (entityId.startsWith('adhkar:') && spiritualService) {
        const category = entityId.slice(7) as AdhkarCategory;
        const adhkarLog = await spiritualRepo.getAdhkarLog(userId, dateKey);
        if (!adhkarLog) return false;
        for (const counter of adhkarLog[category].counters) {
          await spiritualService.updateAdhkarCounter(userId, dateKey, {
            category,
            dhikrId: counter.dhikrId,
            action: 'reset',
          });
        }
        return true;
      }
      return false;
    },

    async createItemFromBlock(userId, dateKey, input) {
      if (input.linkedAction === 'quran') {
        const created = await spiritualRepo.createQuranProgress(userId, {
          dateKey,
          monthKey: getMonthKeyFromDateKey(dateKey),
          surahNumber: 1,
          surahName: input.title,
          fromAyah: 1,
          toAyah: 7,
          dimensions: { read: true, memorized: false, understood: false },
          pagesCount: null,
          notes: input.notes,
          completed: false,
        });
        return `quran:${created.id}`;
      }
      return null;
    },
  };
}

export class PillarRoutineRegistry {
  private readonly adapterMap = new Map<PillarKey, PillarRoutineAdapter>();

  constructor(adapters: readonly PillarRoutineAdapter[]) {
    for (const adapter of adapters) {
      this.adapterMap.set(adapter.pillar, adapter);
    }
  }

  getAdapter(pillar: PillarKey): PillarRoutineAdapter | undefined {
    return this.adapterMap.get(pillar);
  }

  hasAdapter(pillar: PillarKey): boolean {
    return this.adapterMap.has(pillar);
  }

  async listAllForDate(
    userId: string,
    dateKey: string,
    context: PillarAdapterContext,
  ): Promise<SyncedPillarItem[]> {
    const results = await Promise.all(
      [...this.adapterMap.values()].map((adapter) =>
        adapter.listItemsForDate(userId, dateKey, context),
      ),
    );
    return results.flat();
  }
}

export function normalizeSyncedEntityId(
  pillar: PillarKey,
  linkedAction: LinkedAction,
  entityId: string | null,
): string | null {
  if (!entityId) return null;
  if (pillar === 'culture' && linkedAction === 'podcast' && !entityId.includes(':')) {
    return `podcast:${entityId}`;
  }
  return entityId;
}

export function resolveDayOfWeek(dateKey: string): number {
  return getDayOfWeekFromDateKey(dateKey);
}

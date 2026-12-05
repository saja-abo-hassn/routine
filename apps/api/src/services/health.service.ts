import type {
  CreateWeightLogInput,
  CreateWorkoutLogInput,
  MealSlotKey,
  UpdateWorkoutLogInput,
  UpsertDailyMealsInput,
  UpsertHealthProfileInput,
} from '@routine/shared';
import type {
  DailyMealsRecordMap,
  HealthProfileRecord,
  HealthRepository,
  MealSlotRecord,
} from '../repositories/health.repository.js';
import { ApiError } from '../utils/api-error.js';
import { getMonthKeyFromDateKey, getWeekBoundsForDateKey } from '../utils/date-key.js';

const MEAL_SLOTS: readonly MealSlotKey[] = ['breakfast', 'lunch', 'dinner', 'snack1', 'snack2'];

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function emptySlot(): MealSlotRecord {
  return { plannedItems: [], completed: false, notes: null, completedAt: null };
}

function emptyMealsMap(): DailyMealsRecordMap {
  return {
    breakfast: emptySlot(),
    lunch: emptySlot(),
    dinner: emptySlot(),
    snack1: emptySlot(),
    snack2: emptySlot(),
  };
}

export function computeBodyMetricsGuidance(
  heightCm: number,
  currentWeightKg: number,
  targetWeightKg: number,
) {
  const heightM = heightCm / 100;
  const heightM2 = heightM * heightM;
  const idealWeightMinKg = round1(18.5 * heightM2);
  const idealWeightMaxKg = round1(24.9 * heightM2);
  const idealWeightMidKg = round1(21.7 * heightM2);
  const currentBmi = round1(currentWeightKg / heightM2);
  const remainingToTargetKg = round1(targetWeightKg - currentWeightKg);

  return {
    idealWeightMinKg,
    idealWeightMaxKg,
    idealWeightMidKg,
    currentBmi,
    remainingToTargetKg,
  };
}

export class HealthService {
  constructor(private readonly healthRepo: HealthRepository) {}

  async getProfile(userId: string) {
    const profile = await this.healthRepo.getProfile(userId);
    if (!profile) {
      return {
        profile: null,
        metrics: null,
        defaults: { workoutDaysPerWeek: 3, preferredWorkoutTypes: ['walking', 'strength'] },
      };
    }
    return {
      profile,
      metrics: computeBodyMetricsGuidance(
        profile.heightCm,
        profile.currentWeightKg,
        profile.targetWeightKg,
      ),
    };
  }

  async upsertProfile(userId: string, input: UpsertHealthProfileInput) {
    const profile: HealthProfileRecord = await this.healthRepo.upsertProfile(userId, {
      heightCm: input.heightCm,
      currentWeightKg: input.currentWeightKg,
      targetWeightKg: input.targetWeightKg,
      workoutDaysPerWeek: input.workoutDaysPerWeek,
      preferredWorkoutTypes: input.preferredWorkoutTypes,
    });
    return {
      profile,
      metrics: computeBodyMetricsGuidance(
        profile.heightCm,
        profile.currentWeightKg,
        profile.targetWeightKg,
      ),
    };
  }

  async logWeight(userId: string, input: CreateWeightLogInput) {
    const entry = await this.healthRepo.createWeightLog(userId, {
      weightKg: input.weightKg,
      dateKey: input.dateKey,
      monthKey: getMonthKeyFromDateKey(input.dateKey),
      note: input.note ?? null,
      recordedAt: new Date(),
    });
    await this.healthRepo.updateCurrentWeightIfProfileExists(userId, input.weightKg);
    return entry;
  }

  async getWeightProgress(userId: string, monthKey: string) {
    const [entries, priorWeight, profile] = await Promise.all([
      this.healthRepo.listWeightLogs(userId, monthKey),
      this.healthRepo.findLatestWeightBeforeMonth(userId, monthKey),
      this.healthRepo.getProfile(userId),
    ]);

    const chronological = [...entries].sort((a, b) =>
      a.dateKey === b.dateKey
        ? a.recordedAt.getTime() - b.recordedAt.getTime()
        : a.dateKey.localeCompare(b.dateKey),
    );

    const firstInMonth = chronological[0] ?? null;
    const latestInMonth = chronological[chronological.length - 1] ?? null;
    const baselineWeightKg = priorWeight?.weightKg ?? firstInMonth?.weightKg ?? null;
    const currentWeightKg = latestInMonth?.weightKg ?? profile?.currentWeightKg ?? null;
    const monthlyDeltaKg =
      baselineWeightKg !== null && latestInMonth !== null
        ? round1(latestInMonth.weightKg - baselineWeightKg)
        : 0;

    return {
      entries,
      summary: {
        monthKey,
        baselineWeightKg,
        currentWeightKg,
        targetWeightKg: profile?.targetWeightKg ?? null,
        monthlyDeltaKg,
        trend: monthlyDeltaKg > 0 ? 'gain' : monthlyDeltaKg < 0 ? 'loss' : 'steady',
        entryCount: entries.length,
      },
    };
  }

  async deleteWeightLog(userId: string, id: string) {
    const deleted = await this.healthRepo.deleteWeightLog(userId, id);
    if (!deleted) {
      throw ApiError.notFound('Weight entry not found.', 'WEIGHT_LOG_NOT_FOUND');
    }
  }

  async getDailyMeals(userId: string, dateKey: string) {
    const existing = await this.healthRepo.getDailyMealLog(userId, dateKey);
    const meals = existing?.meals ?? emptyMealsMap();
    const completedSlots = MEAL_SLOTS.filter((slot) => meals[slot].completed).length;
    return {
      dateKey,
      meals,
      completedSlots,
      totalSlots: MEAL_SLOTS.length,
    };
  }

  async upsertDailyMeals(userId: string, dateKey: string, input: UpsertDailyMealsInput) {
    const existing = await this.healthRepo.getDailyMealLog(userId, dateKey);
    const merged: DailyMealsRecordMap = existing?.meals ?? emptyMealsMap();
    const now = new Date();

    for (const slotKey of MEAL_SLOTS) {
      const incoming = input[slotKey];
      if (!incoming) continue;
      merged[slotKey] = {
        plannedItems: incoming.plannedItems,
        completed: incoming.completed,
        notes: incoming.notes ?? null,
        completedAt: incoming.completed ? (merged[slotKey].completedAt ?? now) : null,
      };
    }

    const saved = await this.healthRepo.upsertDailyMealLog(userId, dateKey, merged);
    const completedSlots = MEAL_SLOTS.filter((slot) => saved.meals[slot].completed).length;
    return {
      dateKey: saved.dateKey,
      meals: saved.meals,
      completedSlots,
      totalSlots: MEAL_SLOTS.length,
    };
  }

  async listWorkouts(userId: string, monthKey: string, referenceDateKey: string) {
    const { startDateKey, endDateKey } = getWeekBoundsForDateKey(referenceDateKey);
    const [monthLogs, weekLogs, profile] = await Promise.all([
      this.healthRepo.listWorkoutLogs(userId, { monthKey }),
      this.healthRepo.listWorkoutLogs(userId, { startDateKey, endDateKey }),
      this.healthRepo.getProfile(userId),
    ]);

    const targetDaysPerWeek = profile?.workoutDaysPerWeek ?? 3;
    const completedWorkoutDays = new Set(
      weekLogs.filter((w) => w.completed).map((w) => w.dateKey),
    ).size;

    return {
      workouts: monthLogs,
      weeklySummary: {
        startDateKey,
        endDateKey,
        targetDaysPerWeek,
        completedDays: completedWorkoutDays,
        remainingDays: Math.max(0, targetDaysPerWeek - completedWorkoutDays),
        preferredWorkoutTypes: profile?.preferredWorkoutTypes ?? ['walking', 'strength'],
      },
    };
  }

  async createWorkout(userId: string, input: CreateWorkoutLogInput) {
    return this.healthRepo.createWorkoutLog(userId, {
      dateKey: input.dateKey,
      monthKey: getMonthKeyFromDateKey(input.dateKey),
      title: input.title,
      workoutType: input.workoutType,
      durationMinutes: input.durationMinutes,
      completed: input.completed,
      completedAt: input.completed ? new Date() : null,
      notes: input.notes ?? null,
      videoUrl: input.videoUrl ?? null,
    });
  }

  async updateWorkout(userId: string, id: string, input: UpdateWorkoutLogInput) {
    const existing = await this.healthRepo.findWorkoutLogById(userId, id);
    if (!existing) {
      throw ApiError.notFound('Workout log not found.', 'WORKOUT_NOT_FOUND');
    }

    const patch: Parameters<HealthRepository['updateWorkoutLog']>[2] = {};
    if (input.title !== undefined) patch.title = input.title;
    if (input.workoutType !== undefined) patch.workoutType = input.workoutType;
    if (input.durationMinutes !== undefined) patch.durationMinutes = input.durationMinutes;
    if (input.notes !== undefined) patch.notes = input.notes;
    if (input.videoUrl !== undefined) patch.videoUrl = input.videoUrl;
    if (input.completed !== undefined) {
      patch.completed = input.completed;
      patch.completedAt = input.completed ? (existing.completedAt ?? new Date()) : null;
    }

    const updated = await this.healthRepo.updateWorkoutLog(userId, id, patch);
    if (!updated) {
      throw ApiError.notFound('Workout log not found.', 'WORKOUT_NOT_FOUND');
    }
    return updated;
  }

  async deleteWorkout(userId: string, id: string) {
    const deleted = await this.healthRepo.deleteWorkoutLog(userId, id);
    if (!deleted) {
      throw ApiError.notFound('Workout log not found.', 'WORKOUT_NOT_FOUND');
    }
  }
}

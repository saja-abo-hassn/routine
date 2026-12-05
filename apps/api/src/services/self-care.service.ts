import crypto from 'node:crypto';
import type {
  CareCategory,
  CreateCareRoutineInput,
  LogWaterIntakeInput,
  ToggleCareStepInput,
  UpdateCareRoutineInput,
  UpdateWaterSettingsInput,
} from '@routine/shared';
import type { UserRepository } from '../repositories/auth.repository.js';
import type {
  CareStepRecord,
  SelfCareRepository,
} from '../repositories/self-care.repository.js';
import { ApiError } from '../utils/api-error.js';
import { getDayOfWeekFromDateKey } from '../utils/date-key.js';

function normalizeSteps(
  steps: { id?: string | undefined; title: string; timeSlot: 'am' | 'pm' | 'any'; order: number }[],
): CareStepRecord[] {
  return steps.map((step, index) => ({
    id: step.id ?? crypto.randomUUID(),
    title: step.title,
    timeSlot: step.timeSlot,
    order: step.order ?? index,
  }));
}

export class SelfCareService {
  constructor(
    private readonly selfCareRepo: SelfCareRepository,
    private readonly userRepo: Pick<UserRepository, 'findById' | 'updatePreferences'>,
  ) {}

  async listRoutines(userId: string, category?: CareCategory) {
    return this.selfCareRepo.listRoutines(userId, category);
  }

  async createRoutine(userId: string, input: CreateCareRoutineInput) {
    return this.selfCareRepo.createRoutine(userId, {
      category: input.category,
      title: input.title,
      frequency: input.frequency,
      daysOfWeek: input.frequency === 'daily' ? [] : [...new Set(input.daysOfWeek)],
      steps: normalizeSteps(input.steps),
      isActive: input.isActive,
    });
  }

  async updateRoutine(userId: string, id: string, input: UpdateCareRoutineInput) {
    const existing = await this.selfCareRepo.findRoutineById(userId, id);
    if (!existing) {
      throw ApiError.notFound('Care routine not found.', 'CARE_ROUTINE_NOT_FOUND');
    }

    const nextFrequency = input.frequency ?? existing.frequency;
    const nextDays =
      input.daysOfWeek !== undefined ? [...new Set(input.daysOfWeek)] : existing.daysOfWeek;
    if (nextFrequency === 'weekly' && nextDays.length === 0) {
      throw ApiError.badRequest(
        'Weekly routines require at least one scheduled day.',
        undefined,
        'MISSING_SCHEDULED_DAYS',
      );
    }

    const patch: Parameters<SelfCareRepository['updateRoutine']>[2] = {};
    if (input.title !== undefined) patch.title = input.title;
    if (input.frequency !== undefined) patch.frequency = input.frequency;
    if (input.daysOfWeek !== undefined || input.frequency === 'daily') {
      patch.daysOfWeek = nextFrequency === 'daily' ? [] : nextDays;
    }
    if (input.steps !== undefined) patch.steps = normalizeSteps(input.steps);
    if (input.isActive !== undefined) patch.isActive = input.isActive;

    const updated = await this.selfCareRepo.updateRoutine(userId, id, patch);
    if (!updated) {
      throw ApiError.notFound('Care routine not found.', 'CARE_ROUTINE_NOT_FOUND');
    }
    return updated;
  }

  async deleteRoutine(userId: string, id: string) {
    const deleted = await this.selfCareRepo.deleteRoutine(userId, id);
    if (!deleted) {
      throw ApiError.notFound('Care routine not found.', 'CARE_ROUTINE_NOT_FOUND');
    }
  }

  async getDailyCareStatus(userId: string, dateKey: string) {
    const dayOfWeek = getDayOfWeekFromDateKey(dateKey);
    const [routines, dailyLog] = await Promise.all([
      this.selfCareRepo.listRoutines(userId),
      this.selfCareRepo.getDailyCareLog(userId, dateKey),
    ]);

    const scheduledRoutines = routines.filter(
      (r) => r.isActive && (r.frequency === 'daily' || r.daysOfWeek.includes(dayOfWeek)),
    );

    const completedSet = new Set(
      (dailyLog?.completedSteps ?? []).map((entry) => `${entry.routineId}:${entry.stepId}`),
    );

    let totalSteps = 0;
    let completedCount = 0;

    const hydratedRoutines = scheduledRoutines.map((routine) => {
      const steps = routine.steps.map((step) => {
        totalSteps += 1;
        const isCompleted = completedSet.has(`${routine.id}:${step.id}`);
        if (isCompleted) completedCount += 1;
        return { ...step, completed: isCompleted };
      });
      return {
        ...routine,
        steps,
      };
    });

    return {
      dateKey,
      routines: hydratedRoutines,
      completedStepsCount: completedCount,
      totalStepsCount: totalSteps,
      progressPercent: totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0,
    };
  }

  async toggleCareStep(userId: string, dateKey: string, input: ToggleCareStepInput) {
    const routine = await this.selfCareRepo.findRoutineById(userId, input.routineId);
    if (!routine) {
      throw ApiError.notFound('Care routine not found.', 'CARE_ROUTINE_NOT_FOUND');
    }
    if (!routine.steps.some((step) => step.id === input.stepId)) {
      throw ApiError.notFound('Care routine step not found.', 'CARE_STEP_NOT_FOUND');
    }

    const dailyLog = await this.selfCareRepo.getDailyCareLog(userId, dateKey);
    const currentSteps = dailyLog?.completedSteps ?? [];
    const filtered = currentSteps.filter(
      (item) => !(item.routineId === input.routineId && item.stepId === input.stepId),
    );

    if (input.completed) {
      filtered.push({
        routineId: input.routineId,
        stepId: input.stepId,
        completedAt: new Date(),
      });
    }

    await this.selfCareRepo.upsertDailyCareLog(userId, dateKey, filtered);
    return this.getDailyCareStatus(userId, dateKey);
  }

  private async resolveDefaultWaterTarget(userId: string): Promise<number> {
    const user = await this.userRepo.findById(userId);
    return user?.dailyWaterTargetMl ?? 2500;
  }

  private formatWaterResponse(
    dateKey: string,
    targetMl: number,
    consumedMl: number,
    entries: { id: string; amountMl: number; loggedAt: Date }[],
  ) {
    const percentage = targetMl > 0 ? Math.min(100, Math.round((consumedMl / targetMl) * 100)) : 0;
    return {
      dateKey,
      targetMl,
      consumedMl,
      remainingMl: Math.max(0, targetMl - consumedMl),
      percentage,
      entries,
    };
  }

  async getWaterLog(userId: string, dateKey: string) {
    const existing = await this.selfCareRepo.getWaterLog(userId, dateKey);
    if (!existing) {
      const targetMl = await this.resolveDefaultWaterTarget(userId);
      return this.formatWaterResponse(dateKey, targetMl, 0, []);
    }
    return this.formatWaterResponse(
      existing.dateKey,
      existing.targetMl,
      existing.consumedMl,
      existing.entries,
    );
  }

  async logWaterIntake(userId: string, dateKey: string, input: LogWaterIntakeInput) {
    const existing = await this.selfCareRepo.getWaterLog(userId, dateKey);
    const targetMl = existing?.targetMl ?? (await this.resolveDefaultWaterTarget(userId));
    const entries = [
      ...(existing?.entries ?? []),
      {
        id: crypto.randomUUID(),
        amountMl: input.amountMl,
        loggedAt: new Date(),
      },
    ];
    const consumedMl = entries.reduce((sum, entry) => sum + entry.amountMl, 0);

    const saved = await this.selfCareRepo.upsertWaterLog(userId, dateKey, {
      targetMl,
      consumedMl,
      entries,
    });
    return this.formatWaterResponse(saved.dateKey, saved.targetMl, saved.consumedMl, saved.entries);
  }

  async updateWaterSettings(
    userId: string,
    dateKey: string,
    input: UpdateWaterSettingsInput,
  ) {
    const existing = await this.selfCareRepo.getWaterLog(userId, dateKey);
    let targetMl = existing?.targetMl ?? (await this.resolveDefaultWaterTarget(userId));
    let entries = [...(existing?.entries ?? [])];

    if (input.targetMl !== undefined) {
      targetMl = input.targetMl;
      await this.userRepo.updatePreferences(userId, { dailyWaterTargetMl: input.targetMl });
    }

    if (input.action === 'undo' && entries.length > 0) {
      entries = entries.slice(0, -1);
    }

    const consumedMl = entries.reduce((sum, entry) => sum + entry.amountMl, 0);
    const saved = await this.selfCareRepo.upsertWaterLog(userId, dateKey, {
      targetMl,
      consumedMl,
      entries,
    });
    return this.formatWaterResponse(saved.dateKey, saved.targetMl, saved.consumedMl, saved.entries);
  }
}

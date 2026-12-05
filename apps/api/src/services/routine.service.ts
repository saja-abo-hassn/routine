import crypto from 'node:crypto';
import type {
  CreateRoutineBlockInput,
  UpdateRoutineBlockInput,
  UpsertRoutineTemplateInput,
} from '@routine/shared';
import type { UserRepository } from '../repositories/auth.repository.js';
import type { CultureRepository } from '../repositories/culture.repository.js';
import type { HealthRepository } from '../repositories/health.repository.js';
import type {
  DailyRoutineRecord,
  RoutineBlockRecord,
  RoutineRepository,
  RoutineTemplateBlockRecord,
} from '../repositories/routine.repository.js';
import type { WorkRepository } from '../repositories/work.repository.js';
import type { SelfCareService } from './self-care.service.js';
import type { StreakService } from './streak.service.js';
import { ApiError } from '../utils/api-error.js';
import { getMonthKeyFromDateKey, getTodayDateKey } from '../utils/date-key.js';

function computeRoutineStats(routine: DailyRoutineRecord) {
  const totalBlocks = routine.blocks.length;
  const completedBlocks = routine.blocks.filter((b) => b.isCompleted).length;
  const completionPercent = totalBlocks > 0 ? Math.round((completedBlocks / totalBlocks) * 100) : 0;
  return {
    ...routine,
    completedBlocks,
    totalBlocks,
    completionPercent,
  };
}

function durationMinutesBetween(startTime: string, endTime: string): number {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  return Math.max(5, Math.min(360, eh! * 60 + em! - (sh! * 60 + sm!)));
}

export interface RoutinePillarBridge {
  healthRepo?: Pick<HealthRepository, 'createWorkoutLog'>;
  workRepo?: Pick<WorkRepository, 'findTaskById' | 'updateTask' | 'createTask'>;
  selfCareService?: Pick<SelfCareService, 'logWaterIntake'>;
  cultureRepo?: Pick<CultureRepository, 'findPodcastById' | 'updatePodcast'>;
}

export class RoutineService {
  constructor(
    private readonly routineRepo: RoutineRepository,
    private readonly streakService: StreakService,
    private readonly userRepo: Pick<UserRepository, 'findById'>,
    private readonly bridge: RoutinePillarBridge = {},
  ) {}

  private async resolveTodayDateKey(userId: string, now = new Date()): Promise<string> {
    const user = await this.userRepo.findById(userId);
    return getTodayDateKey(user?.timezone ?? 'UTC', now);
  }

  private templateToBlocks(blocks: RoutineTemplateBlockRecord[]): RoutineBlockRecord[] {
    return blocks.map((b, index) => ({
      id: crypto.randomUUID(),
      startTime: b.startTime,
      endTime: b.endTime,
      title: b.title,
      notes: b.notes,
      linkedPillar: b.linkedPillar,
      linkedAction: b.linkedAction,
      linkedEntityId: b.linkedEntityId,
      isCompleted: false,
      completedAt: null,
      pillarCredited: false,
      creditedAt: null,
      order: b.order ?? index,
    }));
  }

  async getTodayRoutine(userId: string, now = new Date()) {
    const dateKey = await this.resolveTodayDateKey(userId, now);
    const routine = await this.getOrInitializeDateRoutine(userId, dateKey, now);
    const streak = await this.streakService.getMonth(userId, routine.monthKey, now);
    return {
      routine: computeRoutineStats(routine),
      streak,
    };
  }

  async getRoutineByDate(userId: string, dateKey: string, now = new Date()) {
    const existing = await this.routineRepo.getDailyRoutine(userId, dateKey);
    if (existing) {
      return computeRoutineStats(existing);
    }
    const todayDateKey = await this.resolveTodayDateKey(userId, now);
    if (dateKey === todayDateKey) {
      const initialized = await this.getOrInitializeDateRoutine(userId, dateKey, now);
      return computeRoutineStats(initialized);
    }
    return computeRoutineStats({
      id: `empty:${dateKey}`,
      userId,
      dateKey,
      monthKey: getMonthKeyFromDateKey(dateKey),
      blocks: [],
    });
  }

  private async getOrInitializeDateRoutine(
    userId: string,
    dateKey: string,
    now = new Date(),
  ): Promise<DailyRoutineRecord> {
    const existing = await this.routineRepo.getDailyRoutine(userId, dateKey);
    if (existing) return existing;

    const template = await this.routineRepo.getTemplate(userId);
    const blocks = template ? this.templateToBlocks(template.blocks) : [];
    const saved = await this.routineRepo.saveDailyRoutine(
      userId,
      dateKey,
      getMonthKeyFromDateKey(dateKey),
      blocks,
    );
    await this.streakService.syncRoutineDay(userId, saved, now);
    return saved;
  }

  async addBlock(
    userId: string,
    dateKey: string,
    input: CreateRoutineBlockInput,
    now = new Date(),
  ) {
    const existing = await this.routineRepo.getDailyRoutine(userId, dateKey);
    const blocks = [...(existing?.blocks ?? [])];
    const newBlock: RoutineBlockRecord = {
      id: crypto.randomUUID(),
      startTime: input.startTime,
      endTime: input.endTime,
      title: input.title,
      notes: input.notes ?? null,
      linkedPillar: input.linkedPillar,
      linkedAction: input.linkedAction,
      linkedEntityId: input.linkedEntityId ?? null,
      isCompleted: false,
      completedAt: null,
      pillarCredited: false,
      creditedAt: null,
      order: blocks.length,
    };
    blocks.push(newBlock);

    const saved = await this.routineRepo.saveDailyRoutine(
      userId,
      dateKey,
      getMonthKeyFromDateKey(dateKey),
      blocks,
    );
    const streak = await this.streakService.syncRoutineDay(userId, saved, now);
    return {
      routine: computeRoutineStats(saved),
      block: saved.blocks.find((b) => b.id === newBlock.id) ?? newBlock,
      streak,
    };
  }

  async updateBlock(
    userId: string,
    dateKey: string,
    blockId: string,
    input: UpdateRoutineBlockInput,
    now = new Date(),
  ) {
    const existing = await this.routineRepo.getDailyRoutine(userId, dateKey);
    if (!existing) {
      throw ApiError.notFound('Daily routine not found.', 'ROUTINE_NOT_FOUND');
    }

    const index = existing.blocks.findIndex((b) => b.id === blockId);
    if (index === -1) {
      throw ApiError.notFound('Routine block not found.', 'ROUTINE_BLOCK_NOT_FOUND');
    }

    const target = existing.blocks[index]!;
    const nextStart = input.startTime ?? target.startTime;
    const nextEnd = input.endTime ?? target.endTime;
    if (nextEnd <= nextStart) {
      throw ApiError.badRequest(
        'End time must be after start time.',
        undefined,
        'INVALID_TIME_RANGE',
      );
    }

    const updatedBlock: RoutineBlockRecord = {
      ...target,
      startTime: nextStart,
      endTime: nextEnd,
      title: input.title ?? target.title,
      notes: input.notes !== undefined ? input.notes : target.notes,
      linkedPillar: input.linkedPillar ?? target.linkedPillar,
      linkedAction: input.linkedAction ?? target.linkedAction,
      linkedEntityId:
        input.linkedEntityId !== undefined ? input.linkedEntityId : target.linkedEntityId,
    };

    const nextBlocks = [...existing.blocks];
    nextBlocks[index] = updatedBlock;

    const saved = await this.routineRepo.saveDailyRoutine(
      userId,
      dateKey,
      existing.monthKey,
      nextBlocks,
    );
    const streak = await this.streakService.syncRoutineDay(userId, saved, now);
    return {
      routine: computeRoutineStats(saved),
      block: updatedBlock,
      streak,
    };
  }

  async deleteBlock(userId: string, dateKey: string, blockId: string, now = new Date()) {
    const existing = await this.routineRepo.getDailyRoutine(userId, dateKey);
    if (!existing) {
      throw ApiError.notFound('Daily routine not found.', 'ROUTINE_NOT_FOUND');
    }
    const nextBlocks = existing.blocks.filter((b) => b.id !== blockId);
    if (nextBlocks.length === existing.blocks.length) {
      throw ApiError.notFound('Routine block not found.', 'ROUTINE_BLOCK_NOT_FOUND');
    }

    const saved = await this.routineRepo.saveDailyRoutine(
      userId,
      dateKey,
      existing.monthKey,
      nextBlocks,
    );
    const streak = await this.streakService.syncRoutineDay(userId, saved, now);
    return {
      routine: computeRoutineStats(saved),
      streak,
    };
  }

  private async creditLinkedPillar(
    userId: string,
    dateKey: string,
    block: RoutineBlockRecord,
    now: Date,
  ): Promise<void> {
    const sourceId = `${dateKey}:${block.id}`;

    if (block.linkedPillar === 'health' && this.bridge.healthRepo) {
      if (block.linkedAction === 'workout' || block.linkedAction === 'general') {
        await this.bridge.healthRepo.createWorkoutLog(userId, {
          dateKey,
          monthKey: getMonthKeyFromDateKey(dateKey),
          title: block.title,
          workoutType: 'other',
          durationMinutes: durationMinutesBetween(block.startTime, block.endTime),
          completed: true,
          completedAt: now,
          notes: 'Credited from Daily Routine',
          sourceRoutineBlockId: sourceId,
        });
      }
      return;
    }

    if (block.linkedPillar === 'work' && this.bridge.workRepo) {
      if (block.linkedEntityId) {
        const task = await this.bridge.workRepo.findTaskById(userId, block.linkedEntityId);
        if (task) {
          await this.bridge.workRepo.updateTask(userId, task.id, {
            status: 'completed',
            completedAt: now,
          });
          return;
        }
      }
      await this.bridge.workRepo.createTask(userId, {
        title: block.title,
        description: block.notes ?? 'Completed from Daily Routine',
        dateKey,
        monthKey: getMonthKeyFromDateKey(dateKey),
        dueTime: block.startTime,
        priority: 'medium',
        status: 'completed',
        completedAt: now,
        sourceRoutineBlockId: sourceId,
      });
      return;
    }

    if (block.linkedPillar === 'self_care' && this.bridge.selfCareService) {
      if (block.linkedAction === 'water') {
        await this.bridge.selfCareService.logWaterIntake(userId, dateKey, { amountMl: 250 });
      }
      return;
    }

    if (block.linkedPillar === 'culture' && this.bridge.cultureRepo && block.linkedEntityId) {
      if (block.linkedAction === 'podcast') {
        const podcast = await this.bridge.cultureRepo.findPodcastById(
          userId,
          block.linkedEntityId,
        );
        if (podcast && podcast.status !== 'completed') {
          await this.bridge.cultureRepo.updatePodcast(userId, podcast.id, {
            status: 'completed',
            completedAt: now,
          });
        }
      }
    }
  }

  async toggleBlock(
    userId: string,
    dateKey: string,
    blockId: string,
    isCompleted: boolean,
    now = new Date(),
  ) {
    const existing = await this.routineRepo.getDailyRoutine(userId, dateKey);
    if (!existing) {
      throw ApiError.notFound('Daily routine not found.', 'ROUTINE_NOT_FOUND');
    }

    const index = existing.blocks.findIndex((b) => b.id === blockId);
    if (index === -1) {
      throw ApiError.notFound('Routine block not found.', 'ROUTINE_BLOCK_NOT_FOUND');
    }

    const target = existing.blocks[index]!;
    let pillarCreditedNow = false;
    let pillarCredited = target.pillarCredited;
    let creditedAt = target.creditedAt;

    if (isCompleted && target.linkedPillar !== 'none' && !target.pillarCredited) {
      await this.creditLinkedPillar(userId, dateKey, target, now);
      pillarCredited = true;
      creditedAt = now;
      pillarCreditedNow = true;
    }

    const updatedBlock: RoutineBlockRecord = {
      ...target,
      isCompleted,
      completedAt: isCompleted ? (target.completedAt ?? now) : null,
      pillarCredited,
      creditedAt,
    };

    const nextBlocks = [...existing.blocks];
    nextBlocks[index] = updatedBlock;

    const saved = await this.routineRepo.saveDailyRoutine(
      userId,
      dateKey,
      existing.monthKey,
      nextBlocks,
    );
    const streak = await this.streakService.syncRoutineDay(userId, saved, now);

    return {
      routine: computeRoutineStats(saved),
      block: updatedBlock,
      streak,
      pillarCreditedNow,
      creditedPillar: pillarCreditedNow ? updatedBlock.linkedPillar : null,
    };
  }

  async getTemplate(userId: string) {
    const template = await this.routineRepo.getTemplate(userId);
    return template ?? { id: 'default-template', userId, blocks: [] };
  }

  async upsertTemplate(userId: string, input: UpsertRoutineTemplateInput) {
    const normalized: RoutineTemplateBlockRecord[] = input.blocks.map((b, index) => ({
      id: crypto.randomUUID(),
      startTime: b.startTime,
      endTime: b.endTime,
      title: b.title,
      notes: b.notes ?? null,
      linkedPillar: b.linkedPillar,
      linkedAction: b.linkedAction,
      linkedEntityId: b.linkedEntityId ?? null,
      order: index,
    }));
    return this.routineRepo.upsertTemplate(userId, normalized);
  }
}

import crypto from 'node:crypto';
import type {
  CreateRoutineBlockInput,
  PillarKey,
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
import type { SelfCareRepository } from '../repositories/self-care.repository.js';
import type { SpiritualRepository } from '../repositories/spiritual.repository.js';
import type { WorkRepository } from '../repositories/work.repository.js';
import type { CultureService } from './culture.service.js';
import type { HealthService } from './health.service.js';
import {
  buildTimeRange,
  computeDurationMinutes,
  createCulturePillarAdapter,
  createHealthPillarAdapter,
  createSelfCarePillarAdapter,
  createSpiritualPillarAdapter,
  createWorkPillarAdapter,
  normalizeSyncedEntityId,
  PillarRoutineRegistry,
  type PillarAdapterContext,
  type PillarItemUpdatePatch,
  type PillarRoutineAdapter,
  type SyncedPillarItem,
} from './pillar-task-registry.js';
import type { SelfCareService } from './self-care.service.js';
import type { SpiritualService } from './spiritual.service.js';
import type { StreakService } from './streak.service.js';
import type { WorkService } from './work.service.js';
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

function sortAndNormalizeBlocks(blocks: RoutineBlockRecord[]): RoutineBlockRecord[] {
  return [...blocks]
    .sort((a, b) => a.startTime.localeCompare(b.startTime) || a.order - b.order)
    .map((block, index) => ({
      ...block,
      order: index,
    }));
}

function makeSyncedKey(pillar: PillarKey, entityId: string): string {
  return `${pillar}::${entityId}`;
}

export interface RoutinePillarBridge {
  healthRepo?: HealthRepository;
  healthService?: Pick<HealthService, 'upsertDailyMeals'>;
  workRepo?: WorkRepository;
  workService?: Pick<WorkService, 'createAppointment' | 'updateAppointment'>;
  selfCareRepo?: SelfCareRepository;
  selfCareService?: Pick<SelfCareService, 'logWaterIntake'> &
    Partial<Pick<SelfCareService, 'getDailyCareStatus' | 'toggleCareStep'>>;
  cultureRepo?: CultureRepository;
  cultureService?: Pick<CultureService, 'updateBook' | 'updateArticle' | 'updatePodcast'>;
  spiritualRepo?: SpiritualRepository;
  spiritualService?: Pick<SpiritualService, 'updateAdhkarCounter'>;
  adapters?: readonly PillarRoutineAdapter[];
}

export class RoutineService {
  private readonly registry: PillarRoutineRegistry;

  constructor(
    private readonly routineRepo: RoutineRepository,
    private readonly streakService: StreakService,
    private readonly userRepo: Pick<UserRepository, 'findById'>,
    private readonly bridge: RoutinePillarBridge = {},
  ) {
    if (bridge.adapters) {
      this.registry = new PillarRoutineRegistry(bridge.adapters);
    } else {
      const adapters: PillarRoutineAdapter[] = [];
      if (bridge.workRepo) {
        adapters.push(createWorkPillarAdapter(bridge.workRepo, bridge.workService));
      }
      if (bridge.healthRepo) {
        adapters.push(createHealthPillarAdapter(bridge.healthRepo, bridge.healthService));
      }
      if (
        bridge.selfCareRepo &&
        bridge.selfCareService?.getDailyCareStatus &&
        bridge.selfCareService?.toggleCareStep
      ) {
        adapters.push(
          createSelfCarePillarAdapter(bridge.selfCareRepo, {
            getDailyCareStatus: bridge.selfCareService.getDailyCareStatus.bind(bridge.selfCareService),
            toggleCareStep: bridge.selfCareService.toggleCareStep.bind(bridge.selfCareService),
          }),
        );
      }
      if (bridge.cultureRepo) {
        adapters.push(createCulturePillarAdapter(bridge.cultureRepo, bridge.cultureService));
      }
      if (bridge.spiritualRepo) {
        adapters.push(createSpiritualPillarAdapter(bridge.spiritualRepo, bridge.spiritualService));
      }
      this.registry = new PillarRoutineRegistry(adapters);
    }
  }

  private async getAdapterContext(userId: string, now = new Date()): Promise<PillarAdapterContext> {
    const user = await this.userRepo.findById(userId);
    const timezone = user?.timezone ?? 'UTC';
    const language = user?.preferredLanguage ?? 'ar';
    return {
      todayDateKey: getTodayDateKey(timezone, now),
      timezone,
      language,
    };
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

  private reconcileBlocks(
    dateKey: string,
    baseBlocks: RoutineBlockRecord[],
    syncedItems: SyncedPillarItem[],
    now: Date,
  ): { blocks: RoutineBlockRecord[]; changed: boolean } {
    const syncedByKey = new Map<string, SyncedPillarItem>();
    const syncedByLegacyBlockId = new Map<string, SyncedPillarItem>();

    for (const item of syncedItems) {
      syncedByKey.set(makeSyncedKey(item.linkedPillar, item.entityId), item);
      if (item.legacySourceRoutineBlockId) {
        syncedByLegacyBlockId.set(item.legacySourceRoutineBlockId, item);
      }
    }

    const consumedKeys = new Set<string>();
    const reconciled: RoutineBlockRecord[] = [];
    let changed = false;

    for (const block of baseBlocks) {
      let matchedItem: SyncedPillarItem | undefined;

      if (block.linkedPillar !== 'none') {
        const normalizedId = normalizeSyncedEntityId(
          block.linkedPillar,
          block.linkedAction,
          block.linkedEntityId,
        );

        if (normalizedId && this.registry.hasAdapter(block.linkedPillar)) {
          matchedItem = syncedByKey.get(makeSyncedKey(block.linkedPillar, normalizedId));
          if (!matchedItem) {
            // The source entity was deleted, cancelled, or moved off this date.
            changed = true;
            continue;
          }
        } else if (!normalizedId) {
          matchedItem = syncedByLegacyBlockId.get(`${dateKey}:${block.id}`);
        }
      }

      if (!matchedItem) {
        reconciled.push(block);
        continue;
      }

      const key = makeSyncedKey(matchedItem.linkedPillar, matchedItem.entityId);
      if (consumedKeys.has(key)) {
        // Deduplicate multiple routine blocks pointing to the same pillar entity.
        changed = true;
        continue;
      }
      consumedKeys.add(key);

      let nextStartTime = block.startTime;
      let nextEndTime = block.endTime;

      if (matchedItem.hasExplicitTime) {
        if (matchedItem.linkedAction === 'appointment') {
          nextStartTime = matchedItem.defaultStartTime;
          nextEndTime = matchedItem.defaultEndTime;
        } else if (block.startTime !== matchedItem.defaultStartTime) {
          const range = buildTimeRange(
            matchedItem.defaultStartTime,
            computeDurationMinutes(block.startTime, block.endTime),
          );
          nextStartTime = range.startTime;
          nextEndTime = range.endTime;
        }
      } else if (matchedItem.linkedAction === 'workout') {
        const syncedDuration = computeDurationMinutes(
          matchedItem.defaultStartTime,
          matchedItem.defaultEndTime,
        );
        if (computeDurationMinutes(block.startTime, block.endTime) !== syncedDuration) {
          const range = buildTimeRange(block.startTime, syncedDuration);
          nextStartTime = range.startTime;
          nextEndTime = range.endTime;
        }
      }

      const nextCompleted = matchedItem.isCompleted;
      const nextCompletedAt = nextCompleted
        ? (block.completedAt ?? matchedItem.completedAt ?? now)
        : null;
      const nextCredited = block.pillarCredited || nextCompleted;
      const nextCreditedAt = nextCredited ? (block.creditedAt ?? nextCompletedAt ?? now) : null;

      if (
        block.title !== matchedItem.title ||
        block.notes !== matchedItem.notes ||
        block.linkedEntityId !== matchedItem.entityId ||
        block.linkedAction !== matchedItem.linkedAction ||
        block.startTime !== nextStartTime ||
        block.endTime !== nextEndTime ||
        block.isCompleted !== nextCompleted ||
        block.pillarCredited !== nextCredited
      ) {
        changed = true;
      }

      reconciled.push({
        ...block,
        title: matchedItem.title,
        notes: matchedItem.notes,
        linkedEntityId: matchedItem.entityId,
        linkedAction: matchedItem.linkedAction,
        startTime: nextStartTime,
        endTime: nextEndTime,
        isCompleted: nextCompleted,
        completedAt: nextCompletedAt,
        pillarCredited: nextCredited,
        creditedAt: nextCreditedAt,
      });
    }

    for (const item of syncedItems) {
      const key = makeSyncedKey(item.linkedPillar, item.entityId);
      if (consumedKeys.has(key)) continue;
      consumedKeys.add(key);

      reconciled.push({
        id: crypto.randomUUID(),
        startTime: item.defaultStartTime,
        endTime: item.defaultEndTime,
        title: item.title,
        notes: item.notes,
        linkedPillar: item.linkedPillar,
        linkedAction: item.linkedAction,
        linkedEntityId: item.entityId,
        isCompleted: item.isCompleted,
        completedAt: item.isCompleted ? (item.completedAt ?? now) : null,
        pillarCredited: item.isCompleted,
        creditedAt: item.isCompleted ? (item.completedAt ?? now) : null,
        order: reconciled.length,
      });
      changed = true;
    }

    const sorted = sortAndNormalizeBlocks(reconciled);
    return { blocks: sorted, changed };
  }

  private async hydrateDailyRoutine(
    userId: string,
    dateKey: string,
    context: PillarAdapterContext,
    now: Date,
    forceInitialize: boolean,
    readOnly = false,
  ): Promise<DailyRoutineRecord> {
    const [existing, syncedItems] = await Promise.all([
      this.routineRepo.getDailyRoutine(userId, dateKey),
      this.registry.listAllForDate(userId, dateKey, context),
    ]);

    const shouldInitialize = forceInitialize || dateKey === context.todayDateKey;
    if (!existing && !shouldInitialize && syncedItems.length === 0) {
      return {
        id: `empty:${dateKey}`,
        userId,
        dateKey,
        monthKey: getMonthKeyFromDateKey(dateKey),
        blocks: [],
      };
    }

    let baseBlocks: RoutineBlockRecord[];
    if (existing) {
      baseBlocks = [...existing.blocks];
    } else if (shouldInitialize) {
      const template = await this.routineRepo.getTemplate(userId);
      baseBlocks = template ? this.templateToBlocks(template.blocks) : [];
    } else {
      baseBlocks = [];
    }

    const { blocks, changed } = this.reconcileBlocks(dateKey, baseBlocks, syncedItems, now);
    if (readOnly) {
      return {
        id: existing?.id ?? `readonly:${dateKey}`,
        userId,
        dateKey,
        monthKey: existing?.monthKey ?? getMonthKeyFromDateKey(dateKey),
        blocks,
      };
    }
    if (!existing || changed) {
      const saved = await this.routineRepo.saveDailyRoutine(
        userId,
        dateKey,
        getMonthKeyFromDateKey(dateKey),
        blocks,
      );
      await this.streakService.syncRoutineDay(userId, saved, now);
      return saved;
    }

    return existing;
  }

  async getTodayRoutine(userId: string, now = new Date()) {
    const context = await this.getAdapterContext(userId, now);
    const routine = await this.hydrateDailyRoutine(
      userId,
      context.todayDateKey,
      context,
      now,
      true,
    );
    const streak = await this.streakService.getMonth(userId, routine.monthKey, now);
    return {
      routine: computeRoutineStats(routine),
      streak,
    };
  }

  async getRoutineByDate(
    userId: string,
    dateKey: string,
    now = new Date(),
    options: { readOnly?: boolean } = {},
  ) {
    const context = await this.getAdapterContext(userId, now);
    const routine = await this.hydrateDailyRoutine(
      userId,
      dateKey,
      context,
      now,
      false,
      options.readOnly === true,
    );
    return computeRoutineStats(routine);
  }

  async addBlock(
    userId: string,
    dateKey: string,
    input: CreateRoutineBlockInput,
    now = new Date(),
  ) {
    const context = await this.getAdapterContext(userId, now);
    const hydrated = await this.hydrateDailyRoutine(userId, dateKey, context, now, true);
    const blocks = [...hydrated.blocks];

    const normalizedRequestedId =
      input.linkedPillar !== 'none'
        ? normalizeSyncedEntityId(
            input.linkedPillar,
            input.linkedAction,
            input.linkedEntityId ?? null,
          )
        : (input.linkedEntityId ?? null);

    if (normalizedRequestedId && input.linkedPillar !== 'none') {
      const existingIndex = blocks.findIndex(
        (b) =>
          b.linkedPillar !== 'none' &&
          b.linkedPillar === input.linkedPillar &&
          normalizeSyncedEntityId(b.linkedPillar, b.linkedAction, b.linkedEntityId) ===
            normalizedRequestedId,
      );

      if (existingIndex !== -1) {
        const current = blocks[existingIndex]!;
        const adapter = this.registry.getAdapter(input.linkedPillar);
        if (adapter) {
          const patch: PillarItemUpdatePatch = {};
          if (input.title !== current.title) patch.title = input.title;
          const nextNotes = input.notes ?? current.notes;
          if (nextNotes !== current.notes) patch.notes = nextNotes;
          if (input.startTime !== current.startTime) patch.startTime = input.startTime;
          if (input.endTime !== current.endTime) patch.endTime = input.endTime;
          if (Object.keys(patch).length > 0) {
            await adapter.updateItem(userId, normalizedRequestedId, patch, dateKey);
          }
        }

        const updatedExisting: RoutineBlockRecord = {
          ...current,
          startTime: input.startTime,
          endTime: input.endTime,
          title: input.title,
          notes: input.notes ?? current.notes,
          linkedAction: input.linkedAction,
          linkedEntityId: normalizedRequestedId,
        };
        blocks[existingIndex] = updatedExisting;

        const sorted = sortAndNormalizeBlocks(blocks);
        const saved = await this.routineRepo.saveDailyRoutine(
          userId,
          dateKey,
          getMonthKeyFromDateKey(dateKey),
          sorted,
        );
        const streak = await this.streakService.syncRoutineDay(userId, saved, now);
        return {
          routine: computeRoutineStats(saved),
          block: saved.blocks.find((b) => b.id === updatedExisting.id) ?? updatedExisting,
          streak,
        };
      }
    }

    let linkedEntityId = normalizedRequestedId;
    if (!linkedEntityId && input.linkedPillar !== 'none') {
      const adapter = this.registry.getAdapter(input.linkedPillar);
      if (adapter?.createItemFromBlock) {
        linkedEntityId = await adapter.createItemFromBlock(userId, dateKey, {
          title: input.title,
          notes: input.notes ?? null,
          startTime: input.startTime,
          endTime: input.endTime,
          linkedAction: input.linkedAction,
        });
      }
    }

    const newBlock: RoutineBlockRecord = {
      id: crypto.randomUUID(),
      startTime: input.startTime,
      endTime: input.endTime,
      title: input.title,
      notes: input.notes ?? null,
      linkedPillar: input.linkedPillar,
      linkedAction: input.linkedAction,
      linkedEntityId: linkedEntityId ?? null,
      isCompleted: false,
      completedAt: null,
      pillarCredited: false,
      creditedAt: null,
      order: blocks.length,
    };
    blocks.push(newBlock);

    const sorted = sortAndNormalizeBlocks(blocks);
    const saved = await this.routineRepo.saveDailyRoutine(
      userId,
      dateKey,
      getMonthKeyFromDateKey(dateKey),
      sorted,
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
    const context = await this.getAdapterContext(userId, now);
    const existing = await this.hydrateDailyRoutine(userId, dateKey, context, now, false);
    if (existing.id.startsWith('empty:')) {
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

    const hasLockedEntity = target.linkedPillar !== 'none' && Boolean(target.linkedEntityId);
    const updatedBlock: RoutineBlockRecord = {
      ...target,
      startTime: nextStart,
      endTime: nextEnd,
      title: input.title ?? target.title,
      notes: input.notes !== undefined ? input.notes : target.notes,
      linkedPillar: hasLockedEntity ? target.linkedPillar : (input.linkedPillar ?? target.linkedPillar),
      linkedAction: hasLockedEntity ? target.linkedAction : (input.linkedAction ?? target.linkedAction),
      linkedEntityId: hasLockedEntity
        ? target.linkedEntityId
        : (input.linkedEntityId !== undefined ? input.linkedEntityId : target.linkedEntityId),
    };

    if (hasLockedEntity && target.linkedPillar !== 'none' && target.linkedEntityId) {
      const adapter = this.registry.getAdapter(target.linkedPillar);
      const normalizedId = normalizeSyncedEntityId(
        target.linkedPillar,
        target.linkedAction,
        target.linkedEntityId,
      );
      if (adapter && normalizedId) {
        const patch: PillarItemUpdatePatch = {};
        if (input.title !== undefined) patch.title = updatedBlock.title;
        if (input.notes !== undefined) patch.notes = updatedBlock.notes;
        if (input.startTime !== undefined) patch.startTime = updatedBlock.startTime;
        if (input.endTime !== undefined) patch.endTime = updatedBlock.endTime;
        if (Object.keys(patch).length > 0) {
          await adapter.updateItem(userId, normalizedId, patch, dateKey);
        }
      }
    }

    const nextBlocks = [...existing.blocks];
    nextBlocks[index] = updatedBlock;
    const sorted = sortAndNormalizeBlocks(nextBlocks);

    const saved = await this.routineRepo.saveDailyRoutine(
      userId,
      dateKey,
      existing.monthKey,
      sorted,
    );
    const streak = await this.streakService.syncRoutineDay(userId, saved, now);
    return {
      routine: computeRoutineStats(saved),
      block: saved.blocks.find((b) => b.id === updatedBlock.id) ?? updatedBlock,
      streak,
    };
  }

  async deleteBlock(userId: string, dateKey: string, blockId: string, now = new Date()) {
    const context = await this.getAdapterContext(userId, now);
    const existing = await this.hydrateDailyRoutine(userId, dateKey, context, now, false);
    if (existing.id.startsWith('empty:')) {
      throw ApiError.notFound('Daily routine not found.', 'ROUTINE_NOT_FOUND');
    }

    const target = existing.blocks.find((b) => b.id === blockId);
    if (!target) {
      throw ApiError.notFound('Routine block not found.', 'ROUTINE_BLOCK_NOT_FOUND');
    }

    if (target.linkedPillar !== 'none' && target.linkedEntityId) {
      const adapter = this.registry.getAdapter(target.linkedPillar);
      const normalizedId = normalizeSyncedEntityId(
        target.linkedPillar,
        target.linkedAction,
        target.linkedEntityId,
      );
      if (adapter && normalizedId) {
        await adapter.deleteItem(userId, normalizedId, dateKey);
      }
    }

    const nextBlocks = sortAndNormalizeBlocks(existing.blocks.filter((b) => b.id !== blockId));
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
  ): Promise<string | null> {
    const sourceId = `${dateKey}:${block.id}`;

    if (block.linkedPillar === 'health' && this.bridge.healthRepo) {
      if (block.linkedAction === 'workout' || block.linkedAction === 'general') {
        const created = await this.bridge.healthRepo.createWorkoutLog(userId, {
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
        return created.id;
      }
      return null;
    }

    if (block.linkedPillar === 'work' && this.bridge.workRepo) {
      if (block.linkedEntityId) {
        const task = await this.bridge.workRepo.findTaskById(userId, block.linkedEntityId);
        if (task) {
          await this.bridge.workRepo.updateTask(userId, task.id, {
            status: 'completed',
            completedAt: now,
          });
          return task.id;
        }
      }
      const created = await this.bridge.workRepo.createTask(userId, {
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
      return created.id;
    }

    if (block.linkedPillar === 'self_care' && this.bridge.selfCareService) {
      if (block.linkedAction === 'water') {
        await this.bridge.selfCareService.logWaterIntake(userId, dateKey, { amountMl: 250 });
      }
      return null;
    }

    if (block.linkedPillar === 'culture' && this.bridge.cultureRepo && block.linkedEntityId) {
      if (block.linkedAction === 'podcast') {
        const cleanId = block.linkedEntityId.startsWith('podcast:')
          ? block.linkedEntityId.slice(8)
          : block.linkedEntityId;
        const podcast = await this.bridge.cultureRepo.findPodcastById(userId, cleanId);
        if (podcast && podcast.status !== 'completed') {
          await this.bridge.cultureRepo.updatePodcast(userId, podcast.id, {
            status: 'completed',
            completedAt: now,
          });
        }
        return `podcast:${cleanId}`;
      }
    }

    return null;
  }

  async toggleBlock(
    userId: string,
    dateKey: string,
    blockId: string,
    isCompleted: boolean,
    now = new Date(),
  ) {
    const context = await this.getAdapterContext(userId, now);
    const existing = await this.hydrateDailyRoutine(userId, dateKey, context, now, false);
    if (existing.id.startsWith('empty:')) {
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
    let nextLinkedEntityId = target.linkedEntityId;

    if (target.linkedPillar !== 'none') {
      const normalizedId = normalizeSyncedEntityId(
        target.linkedPillar,
        target.linkedAction,
        target.linkedEntityId,
      );
      const adapter = this.registry.getAdapter(target.linkedPillar);

      if (normalizedId && adapter) {
        await adapter.toggleItem(userId, normalizedId, dateKey, isCompleted, now);
        nextLinkedEntityId = normalizedId;
        if (isCompleted && !target.pillarCredited) {
          pillarCredited = true;
          creditedAt = now;
          pillarCreditedNow = true;
        }
      } else if (isCompleted && !target.pillarCredited) {
        const createdId = await this.creditLinkedPillar(userId, dateKey, target, now);
        if (createdId) {
          nextLinkedEntityId = createdId;
        }
        pillarCredited = true;
        creditedAt = now;
        pillarCreditedNow = true;
      }
    }

    const updatedBlock: RoutineBlockRecord = {
      ...target,
      linkedEntityId: nextLinkedEntityId,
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

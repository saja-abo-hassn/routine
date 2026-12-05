import type { PillarKey } from '@routine/shared';
import type { UserRepository } from '../repositories/auth.repository.js';
import {
  sumMonthPillarCredits,
  type DailyRoutineRecord,
  type MonthlyStreakRecord,
  type StreakDayRecord,
  type StreakRepository,
} from '../repositories/routine.repository.js';
import { getMonthKeyFromDateKey, getTodayDateKey } from '../utils/date-key.js';

export function getDaysInMonth(monthKey: string): number {
  const [year, month] = monthKey.split('-').map(Number);
  return new Date(Date.UTC(year!, month!, 0)).getUTCDate();
}

function emptyPillarCredits(): Record<PillarKey, number> {
  return { health: 0, work: 0, spiritual: 0, self_care: 0, culture: 0 };
}

export function buildEmptyMonthDays(monthKey: string): StreakDayRecord[] {
  const daysInMonth = getDaysInMonth(monthKey);
  const days: StreakDayRecord[] = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    const dayStr = String(day).padStart(2, '0');
    days.push({
      day,
      dateKey: `${monthKey}-${dayStr}`,
      completedCount: 0,
      totalCount: 0,
      isLit: false,
      litAt: null,
      pillarCredits: emptyPillarCredits(),
    });
  }
  return days;
}

export function computeChainMetrics(
  days: StreakDayRecord[],
  monthKey: string,
  todayDateKey: string,
) {
  let totalLitDays = 0;
  let longestChainInMonth = 0;
  let running = 0;

  for (const day of days) {
    if (day.isLit) {
      totalLitDays += 1;
      running += 1;
      if (running > longestChainInMonth) {
        longestChainInMonth = running;
      }
    } else {
      running = 0;
    }
  }

  const currentMonthKey = getMonthKeyFromDateKey(todayDateKey);
  let anchorIndex = days.length - 1;

  if (monthKey === currentMonthKey) {
    const todayDay = Number(todayDateKey.slice(8, 10));
    const idx = Math.min(days.length - 1, Math.max(0, todayDay - 1));
    // If today isn't lit yet, keep yesterday's active chain intact until midnight.
    anchorIndex = days[idx]?.isLit ? idx : idx - 1;
  }

  let currentChainLength = 0;
  for (let i = anchorIndex; i >= 0; i -= 1) {
    if (days[i]?.isLit) {
      currentChainLength += 1;
    } else {
      break;
    }
  }

  return {
    totalLitDays,
    longestChainInMonth,
    currentChainLength,
  };
}

export class StreakService {
  constructor(
    private readonly streakRepo: StreakRepository,
    private readonly userRepo: Pick<UserRepository, 'findById'>,
  ) {}

  private async resolveTodayContext(userId: string, now = new Date()) {
    const user = await this.userRepo.findById(userId);
    const timezone = user?.timezone ?? 'UTC';
    const todayDateKey = getTodayDateKey(timezone, now);
    const currentMonthKey = getMonthKeyFromDateKey(todayDateKey);
    return { timezone, todayDateKey, currentMonthKey };
  }

  async getMonth(userId: string, monthKey: string, now = new Date()): Promise<MonthlyStreakRecord> {
    const { todayDateKey, currentMonthKey } = await this.resolveTodayContext(userId, now);
    await this.streakRepo.archivePastMonths(userId, currentMonthKey);

    const existing = await this.streakRepo.getMonth(userId, monthKey);
    const isArchived = monthKey < currentMonthKey;

    if (!existing) {
      const days = buildEmptyMonthDays(monthKey);
      const emptyMonth: Omit<MonthlyStreakRecord, 'id' | 'userId'> = {
        monthKey,
        daysInMonth: days.length,
        isArchived,
        days,
        currentChainLength: 0,
        longestChainInMonth: 0,
        totalLitDays: 0,
      };
      if (monthKey === currentMonthKey) {
        return this.streakRepo.saveMonth(userId, emptyMonth);
      }
      return { id: `synthetic:${monthKey}`, userId, ...emptyMonth };
    }

    const metrics = computeChainMetrics(existing.days, monthKey, todayDateKey);
    if (
      existing.isArchived !== isArchived ||
      existing.currentChainLength !== metrics.currentChainLength
    ) {
      return this.streakRepo.saveMonth(userId, {
        monthKey: existing.monthKey,
        daysInMonth: existing.daysInMonth,
        isArchived,
        days: existing.days,
        ...metrics,
      });
    }

    return existing;
  }

  async listMonths(userId: string, now = new Date()) {
    const { todayDateKey, currentMonthKey } = await this.resolveTodayContext(userId, now);
    await this.getMonth(userId, currentMonthKey, now);
    const months = await this.streakRepo.listMonths(userId);

    return months.map((month) => {
      const metrics = computeChainMetrics(month.days, month.monthKey, todayDateKey);
      return {
        monthKey: month.monthKey,
        daysInMonth: month.daysInMonth,
        isArchived: month.monthKey < currentMonthKey,
        totalLitDays: metrics.totalLitDays,
        currentChainLength: metrics.currentChainLength,
        longestChainInMonth: metrics.longestChainInMonth,
        pillarTotals: sumMonthPillarCredits(month),
      };
    });
  }

  async syncRoutineDay(
    userId: string,
    routine: DailyRoutineRecord,
    now = new Date(),
  ): Promise<MonthlyStreakRecord> {
    const { todayDateKey, currentMonthKey } = await this.resolveTodayContext(userId, now);
    await this.streakRepo.archivePastMonths(userId, currentMonthKey);

    const existing = await this.streakRepo.getMonth(userId, routine.monthKey);
    const days = existing?.days ? [...existing.days] : buildEmptyMonthDays(routine.monthKey);

    const dayIndex = Number(routine.dateKey.slice(8, 10)) - 1;
    if (dayIndex >= 0 && dayIndex < days.length) {
      const completedBlocks = routine.blocks.filter((b) => b.isCompleted);
      const pillarCredits = emptyPillarCredits();
      for (const block of completedBlocks) {
        if (block.linkedPillar !== 'none') {
          pillarCredits[block.linkedPillar] += 1;
        }
      }

      const isLit = completedBlocks.length > 0;
      const previous = days[dayIndex]!;
      days[dayIndex] = {
        day: previous.day,
        dateKey: previous.dateKey,
        completedCount: completedBlocks.length,
        totalCount: routine.blocks.length,
        isLit,
        litAt: isLit ? (previous.litAt ?? now) : null,
        pillarCredits,
      };
    }

    const metrics = computeChainMetrics(days, routine.monthKey, todayDateKey);
    return this.streakRepo.saveMonth(userId, {
      monthKey: routine.monthKey,
      daysInMonth: days.length,
      isArchived: routine.monthKey < currentMonthKey,
      days,
      ...metrics,
    });
  }
}

import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import type { UserRepository } from '../repositories/auth.repository.js';
import type { MonthlyStreakRecord, StreakRepository } from '../repositories/routine.repository.js';
import {
  buildEmptyMonthDays,
  computeChainMetrics,
  getDaysInMonth,
  StreakService,
} from './streak.service.js';

class InMemoryStreakRepo implements StreakRepository {
  private readonly store = new Map<string, MonthlyStreakRecord>();

  async getMonth(userId: string, monthKey: string) {
    return this.store.get(`${userId}:${monthKey}`) ?? null;
  }

  async listMonths(userId: string) {
    return [...this.store.values()]
      .filter((m) => m.userId === userId)
      .sort((a, b) => b.monthKey.localeCompare(a.monthKey));
  }

  async saveMonth(userId: string, data: Omit<MonthlyStreakRecord, 'id' | 'userId'>) {
    const key = `${userId}:${data.monthKey}`;
    const record: MonthlyStreakRecord = {
      id: this.store.get(key)?.id ?? crypto.randomUUID(),
      userId,
      ...data,
    };
    this.store.set(key, record);
    return record;
  }

  async archivePastMonths(userId: string, currentMonthKey: string) {
    for (const record of this.store.values()) {
      if (record.userId === userId && record.monthKey < currentMonthKey) {
        record.isArchived = true;
      }
    }
  }
}

describe('StreakService & month rollover', () => {
  const userRepo: Pick<UserRepository, 'findById'> = {
    async findById(id) {
      return {
        id,
        fullName: 'Test User',
        email: 'test@routine.dev',
        preferredLanguage: 'en',
        timezone: 'UTC',
        dailyWaterTargetMl: 2500,
        lastLoginAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    },
  };

  it('calculates days per month including leap years', () => {
    expect(getDaysInMonth('2024-02')).toBe(29);
    expect(getDaysInMonth('2026-02')).toBe(28);
    expect(getDaysInMonth('2026-12')).toBe(31);
    expect(getDaysInMonth('2026-11')).toBe(30);
  });

  it('keeps yesterday active chain until today completes and breaks if yesterday missed', () => {
    const days = buildEmptyMonthDays('2026-12');
    days[0]!.isLit = true;
    days[1]!.isLit = true;
    days[2]!.isLit = true;

    // On Dec 4 before completing Dec 4 routine: chain from Dec 1..3 is 3.
    expect(computeChainMetrics(days, '2026-12', '2026-12-04')).toMatchObject({
      totalLitDays: 3,
      longestChainInMonth: 3,
      currentChainLength: 3,
    });

    // On Dec 5 if Dec 4 remained unlit: current chain resets to 0 while longest stays 3.
    expect(computeChainMetrics(days, '2026-12', '2026-12-05')).toMatchObject({
      totalLitDays: 3,
      longestChainInMonth: 3,
      currentChainLength: 0,
    });
  });

  it('archives past month automatically on the 1st of a new month and starts a fresh chain', async () => {
    const streakRepo = new InMemoryStreakRepo();
    const streakService = new StreakService(streakRepo, userRepo);
    const userId = 'u1';

    // Complete routine on Nov 30, 2026.
    const nov30 = new Date('2026-11-30T10:00:00.000Z');
    await streakService.syncRoutineDay(
      userId,
      {
        id: 'r1',
        userId,
        dateKey: '2026-11-30',
        monthKey: '2026-11',
        blocks: [
          {
            id: 'b1',
            startTime: '08:00',
            endTime: '09:00',
            title: 'Focus',
            notes: null,
            linkedPillar: 'work',
            linkedAction: 'task',
            linkedEntityId: null,
            isCompleted: true,
            completedAt: nov30,
            pillarCredited: true,
            creditedAt: nov30,
            order: 0,
          },
        ],
      },
      nov30,
    );

    const novBefore = await streakService.getMonth(userId, '2026-11', nov30);
    expect(novBefore.isArchived).toBe(false);
    expect(novBefore.totalLitDays).toBe(1);
    expect(novBefore.currentChainLength).toBe(1);

    // Roll over to Dec 1, 2026 -> November is archived, December starts fresh!
    const dec1 = new Date('2026-12-01T08:00:00.000Z');
    const decFresh = await streakService.getMonth(userId, '2026-12', dec1);
    expect(decFresh.isArchived).toBe(false);
    expect(decFresh.daysInMonth).toBe(31);
    expect(decFresh.totalLitDays).toBe(0);
    expect(decFresh.currentChainLength).toBe(0);

    const months = await streakService.listMonths(userId, dec1);
    const archivedNov = months.find((m) => m.monthKey === '2026-11');
    expect(archivedNov?.isArchived).toBe(true);
    expect(archivedNov?.totalLitDays).toBe(1);
  });
});

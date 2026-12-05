import { Types } from 'mongoose';
import { describe, expect, it } from 'vitest';
import { DailyRoutineModel, MonthlyStreakModel, RoutineTemplateModel } from './routine.models.js';

describe('Routine & Streak Mongoose models', () => {
  const userId = new Types.ObjectId();

  it('validates DailyRoutine and RoutineTemplate schemas and unique indexes', () => {
    const routine = new DailyRoutineModel({
      userId,
      dateKey: '2026-12-05',
      monthKey: '2026-12',
      blocks: [
        {
          id: 'blk-1',
          startTime: '07:00',
          endTime: '08:00',
          title: 'Morning Walk',
          linkedPillar: 'health',
          linkedAction: 'workout',
        },
      ],
    });
    expect(routine.validateSync()).toBeUndefined();
    expect(routine.blocks[0]?.pillarCredited).toBe(false);

    const template = new RoutineTemplateModel({ userId, blocks: [] });
    expect(template.validateSync()).toBeUndefined();

    expect(
      DailyRoutineModel.schema
        .indexes()
        .some(([fields, opts]) => fields.userId === 1 && fields.dateKey === 1 && opts?.unique),
    ).toBe(true);
  });

  it('validates MonthlyStreak bounds and userId + monthKey uniqueness', () => {
    const streak = new MonthlyStreakModel({
      userId,
      monthKey: '2026-12',
      daysInMonth: 31,
      days: [{ day: 1, dateKey: '2026-12-01', isLit: true, completedCount: 2, totalCount: 3 }],
    });
    expect(streak.validateSync()).toBeUndefined();
    expect(streak.isArchived).toBe(false);

    expect(
      MonthlyStreakModel.schema
        .indexes()
        .some(([fields, opts]) => fields.userId === 1 && fields.monthKey === 1 && opts?.unique),
    ).toBe(true);
  });
});

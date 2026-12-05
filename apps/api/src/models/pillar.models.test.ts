import { Types } from 'mongoose';
import { describe, expect, it } from 'vitest';
import { BookModel } from './culture.models.js';
import { DailyMealLogModel, HealthProfileModel, WorkoutLogModel } from './health.models.js';
import { CareRoutineModel, WaterLogModel } from './self-care.models.js';
import { AdhkarDailyLogModel, QuranProgressModel } from './spiritual.models.js';
import { WorkAppointmentModel, WorkTaskModel } from './work.models.js';

describe('Pillar Mongoose models', () => {
  const userId = new Types.ObjectId();

  it('enforces defaults and validation on Health models', () => {
    const profile = new HealthProfileModel({
      userId,
      heightCm: 168,
      currentWeightKg: 68,
      targetWeightKg: 62,
    });
    expect(profile.validateSync()).toBeUndefined();
    expect(profile.workoutDaysPerWeek).toBe(3);

    const mealLog = new DailyMealLogModel({ userId, dateKey: '2026-12-05' });
    expect(mealLog.validateSync()).toBeUndefined();
    expect(mealLog.meals.breakfast.completed).toBe(false);
    expect(mealLog.meals.snack2.completed).toBe(false);

    const badWorkout = new WorkoutLogModel({
      userId,
      dateKey: '2026-12-05',
      monthKey: '2026-12',
      title: 'Run',
      workoutType: 'swimming',
      durationMinutes: 30,
    });
    expect(badWorkout.validateSync()?.errors.workoutType).toBeDefined();

    const workoutWithVideo = new WorkoutLogModel({
      userId,
      dateKey: '2026-12-05',
      monthKey: '2026-12',
      title: 'Yoga Flow',
      workoutType: 'yoga',
      durationMinutes: 25,
      videoUrl: 'https://youtu.be/yoga-flow',
    });
    expect(workoutWithVideo.validateSync()).toBeUndefined();
    expect(workoutWithVideo.videoUrl).toBe('https://youtu.be/yoga-flow');
  });

  it('defines userId + dateKey unique compound indexes where required', () => {
    const mealIndexes = DailyMealLogModel.schema.indexes();
    const adhkarIndexes = AdhkarDailyLogModel.schema.indexes();
    const waterIndexes = WaterLogModel.schema.indexes();

    for (const indexes of [mealIndexes, adhkarIndexes, waterIndexes]) {
      expect(
        indexes.some(
          ([fields, opts]) =>
            fields.userId === 1 && fields.dateKey === 1 && opts?.unique === true,
        ),
      ).toBe(true);
    }
  });

  it('validates Work, Spiritual, Self-Care, and Culture model bounds', () => {
    const task = new WorkTaskModel({
      userId,
      title: 'Prepare roadmap',
      dateKey: '2026-12-05',
      monthKey: '2026-12',
    });
    expect(task.validateSync()).toBeUndefined();
    expect(task.priority).toBe('medium');

    const appt = new WorkAppointmentModel({
      userId,
      title: 'Client sync',
      dateKey: '2026-12-05',
      monthKey: '2026-12',
      startTime: '10:00',
      endTime: '11:00',
      startAt: new Date(),
      endAt: new Date(),
      remindAt: new Date(),
    });
    expect(appt.validateSync()).toBeUndefined();
    expect(appt.reminderMinutesBefore).toBe(15);

    const invalidQuran = new QuranProgressModel({
      userId,
      dateKey: '2026-12-05',
      monthKey: '2026-12',
      surahNumber: 120,
      surahName: 'Invalid',
      fromAyah: 1,
      toAyah: 5,
    });
    expect(invalidQuran.validateSync()?.errors.surahNumber).toBeDefined();

    const routine = new CareRoutineModel({
      userId,
      category: 'skincare',
      title: 'AM Glow',
      steps: [{ id: 's1', title: 'Cleanser', timeSlot: 'am', order: 0 }],
    });
    expect(routine.validateSync()).toBeUndefined();

    const book = new BookModel({
      userId,
      title: 'Deep Work',
      author: 'Cal Newport',
      totalPages: 296,
      currentPage: 120,
    });
    expect(book.validateSync()).toBeUndefined();
  });
});

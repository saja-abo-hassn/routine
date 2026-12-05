import { describe, expect, it } from 'vitest';
import {
  CreateAppointmentSchema,
  CreateBookSchema,
  CreateCareRoutineSchema,
  CreateQuranProgressSchema,
  CreateWorkoutLogSchema,
  DateKeySchema,
  UpdateWorkoutLogSchema,
  UpsertHealthProfileSchema,
  WorkoutLogResponseSchema,
} from './index.js';

describe('Pillar schemas', () => {
  it('validates real calendar date keys', () => {
    expect(DateKeySchema.safeParse('2026-12-05').success).toBe(true);
    expect(DateKeySchema.safeParse('2026-02-30').success).toBe(false);
    expect(DateKeySchema.safeParse('2026-13-01').success).toBe(false);
  });

  it('applies default 3 workout days per week on Health profile', () => {
    const parsed = UpsertHealthProfileSchema.parse({
      heightCm: 170,
      currentWeightKg: 72,
      targetWeightKg: 66,
    });
    expect(parsed.workoutDaysPerWeek).toBe(3);
  });

  it('rejects appointments ending before or at start time', () => {
    expect(
      CreateAppointmentSchema.safeParse({
        title: 'Design sync',
        dateKey: '2026-12-06',
        startTime: '14:00',
        endTime: '13:30',
      }).success,
    ).toBe(false);
  });

  it('requires at least one Quran dimension and valid ayah range', () => {
    expect(
      CreateQuranProgressSchema.safeParse({
        dateKey: '2026-12-05',
        surahNumber: 2,
        surahName: 'Al-Baqarah',
        fromAyah: 10,
        toAyah: 5,
        dimensions: { read: true, memorized: false, understood: false },
      }).success,
    ).toBe(false);

    expect(
      CreateQuranProgressSchema.safeParse({
        dateKey: '2026-12-05',
        surahNumber: 2,
        surahName: 'Al-Baqarah',
        fromAyah: 1,
        toAyah: 10,
        dimensions: { read: false, memorized: false, understood: false },
      }).success,
    ).toBe(false);
  });

  it('requires scheduled days for weekly self-care routines and valid book pages', () => {
    expect(
      CreateCareRoutineSchema.safeParse({
        category: 'haircare',
        title: 'Weekly Hair Mask',
        frequency: 'weekly',
        daysOfWeek: [],
        steps: [{ title: 'Apply serum', timeSlot: 'pm', order: 0 }],
      }).success,
    ).toBe(false);

    expect(
      CreateBookSchema.safeParse({
        title: 'Atomic Habits',
        author: 'James Clear',
        totalPages: 300,
        currentPage: 350,
      }).success,
    ).toBe(false);
  });

  it('validates optional workout videoUrl across create, update, and response schemas', () => {
    expect(
      CreateWorkoutLogSchema.parse({
        dateKey: '2026-12-05',
        title: 'Full Body Mobility',
        workoutType: 'yoga',
        durationMinutes: 25,
        videoUrl: '',
      }).videoUrl,
    ).toBeUndefined();

    expect(
      CreateWorkoutLogSchema.parse({
        dateKey: '2026-12-05',
        title: 'HIIT Cardio',
        workoutType: 'hiit',
        durationMinutes: 20,
        videoUrl: 'https://www.youtube.com/watch?v=abc123',
      }).videoUrl,
    ).toBe('https://www.youtube.com/watch?v=abc123');

    expect(
      CreateWorkoutLogSchema.safeParse({
        dateKey: '2026-12-05',
        title: 'Bad link',
        workoutType: 'cardio',
        durationMinutes: 20,
        videoUrl: 'javascript:alert(1)',
      }).success,
    ).toBe(false);

    expect(UpdateWorkoutLogSchema.parse({ videoUrl: '' }).videoUrl).toBeNull();
    expect(
      WorkoutLogResponseSchema.parse({
        id: 'w1',
        dateKey: '2026-12-05',
        monthKey: '2026-12',
        title: 'HIIT Cardio',
        workoutType: 'hiit',
        durationMinutes: 20,
        completed: true,
        notes: null,
        videoUrl: 'https://youtu.be/abc',
      }).videoUrl,
    ).toBe('https://youtu.be/abc');
  });
});

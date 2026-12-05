import crypto from 'node:crypto';
import type {
  AdhkarCategory,
  ArticleStatus,
  BookStatus,
  CareCategory,
  PodcastStatus,
  UpdatePreferencesRequest,
  WorkoutType,
} from '@routine/shared';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { createAuthenticateMiddleware } from '../middleware/authenticate.js';
import type { UserRecord, UserRepository } from '../repositories/auth.repository.js';
import type {
  ArticleRecord,
  BookRecord,
  CultureRepository,
  PodcastRecord,
} from '../repositories/culture.repository.js';
import type {
  DailyMealLogRecord,
  DailyMealsRecordMap,
  HealthProfileRecord,
  HealthRepository,
  WeightLogRecord,
  WorkoutLogRecord,
} from '../repositories/health.repository.js';
import type {
  DailyRoutineRecord,
  MonthlyStreakRecord,
  RoutineBlockRecord,
  RoutineRepository,
  RoutineTemplateBlockRecord,
  RoutineTemplateRecord,
  StreakRepository,
} from '../repositories/routine.repository.js';
import type {
  CareCompletedStepRecord,
  CareDailyLogRecord,
  CareRoutineRecord,
  SelfCareRepository,
  WaterEntryRecord,
  WaterLogRecord,
} from '../repositories/self-care.repository.js';
import type {
  AdhkarDailyLogRecord,
  AdhkarSectionRecord,
  AyahReflectionRecord,
  QuranProgressRecord,
  SpiritualRepository,
} from '../repositories/spiritual.repository.js';
import type {
  WorkAppointmentRecord,
  WorkRepository,
  WorkTaskRecord,
} from '../repositories/work.repository.js';
import { CultureService } from '../services/culture.service.js';
import { DashboardService } from '../services/dashboard.service.js';
import { HealthService } from '../services/health.service.js';
import { RoutineService } from '../services/routine.service.js';
import { SelfCareService } from '../services/self-care.service.js';
import { SpiritualService } from '../services/spiritual.service.js';
import { StreakService } from '../services/streak.service.js';
import { WorkService } from '../services/work.service.js';
import { getTodayDateKey } from '../utils/date-key.js';
import { signAccessToken } from '../utils/jwt.js';

function setupFullTestApp() {
  const accessSecret = 'test_access_secret_minimum_32_characters_long';
  const authenticate = createAuthenticateMiddleware(accessSecret);

  const users = new Map<string, UserRecord>();
  const userAId = 'routine-user-a';
  const userBId = 'routine-user-b';
  users.set(userAId, {
    id: userAId,
    fullName: 'Saja',
    email: 'saja@routine.dev',
    preferredLanguage: 'en',
    timezone: 'UTC',
    dailyWaterTargetMl: 2500,
    lastLoginAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  users.set(userBId, {
    id: userBId,
    fullName: 'Other User',
    email: 'other@routine.dev',
    preferredLanguage: 'ar',
    timezone: 'UTC',
    dailyWaterTargetMl: 2500,
    lastLoginAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const userRepo: Pick<UserRepository, 'findById' | 'updatePreferences'> = {
    async findById(id) {
      return users.get(id) ?? null;
    },
    async updatePreferences(id, patch: UpdatePreferencesRequest) {
      const found = users.get(id);
      if (!found) return null;
      Object.assign(found, patch);
      return found;
    },
  };

  const routines = new Map<string, DailyRoutineRecord>();
  const templates = new Map<string, RoutineTemplateRecord>();
  const routineRepo: RoutineRepository = {
    async getDailyRoutine(userId, dateKey) {
      return routines.get(`${userId}:${dateKey}`) ?? null;
    },
    async saveDailyRoutine(userId, dateKey, monthKey, blocks: RoutineBlockRecord[]) {
      const sorted = [...blocks].sort(
        (a, b) => a.startTime.localeCompare(b.startTime) || a.order - b.order,
      );
      const record: DailyRoutineRecord = {
        id: routines.get(`${userId}:${dateKey}`)?.id ?? crypto.randomUUID(),
        userId,
        dateKey,
        monthKey,
        blocks: sorted,
      };
      routines.set(`${userId}:${dateKey}`, record);
      return record;
    },
    async getTemplate(userId) {
      return templates.get(userId) ?? null;
    },
    async upsertTemplate(userId, blocks: RoutineTemplateBlockRecord[]) {
      const record: RoutineTemplateRecord = {
        id: templates.get(userId)?.id ?? crypto.randomUUID(),
        userId,
        blocks,
      };
      templates.set(userId, record);
      return record;
    },
  };

  const streaks = new Map<string, MonthlyStreakRecord>();
  const streakRepo: StreakRepository = {
    async getMonth(userId, monthKey) {
      return streaks.get(`${userId}:${monthKey}`) ?? null;
    },
    async listMonths(userId) {
      return [...streaks.values()]
        .filter((s) => s.userId === userId)
        .sort((a, b) => b.monthKey.localeCompare(a.monthKey));
    },
    async saveMonth(userId, data) {
      const key = `${userId}:${data.monthKey}`;
      const record: MonthlyStreakRecord = {
        id: streaks.get(key)?.id ?? crypto.randomUUID(),
        userId,
        ...data,
      };
      streaks.set(key, record);
      return record;
    },
    async archivePastMonths(userId, currentMonthKey) {
      for (const s of streaks.values()) {
        if (s.userId === userId && s.monthKey < currentMonthKey) s.isArchived = true;
      }
    },
  };

  const workouts: WorkoutLogRecord[] = [];
  const weights: WeightLogRecord[] = [];
  const profiles = new Map<string, HealthProfileRecord>();
  const meals = new Map<string, DailyMealLogRecord>();
  const healthRepo: HealthRepository = {
    async getProfile(userId) {
      return profiles.get(userId) ?? null;
    },
    async upsertProfile(userId, data) {
      const rec: HealthProfileRecord = { id: 'hp1', userId, ...data, updatedAt: new Date() };
      profiles.set(userId, rec);
      return rec;
    },
    async updateCurrentWeightIfProfileExists() {},
    async createWeightLog(userId, data) {
      const rec: WeightLogRecord = { id: crypto.randomUUID(), userId, ...data };
      weights.push(rec);
      return rec;
    },
    async listWeightLogs(userId, monthKey) {
      return weights.filter((w) => w.userId === userId && (!monthKey || w.monthKey === monthKey));
    },
    async findLatestWeightBeforeMonth() {
      return null;
    },
    async deleteWeightLog() {
      return false;
    },
    async getDailyMealLog(userId, dateKey) {
      return meals.get(`${userId}:${dateKey}`) ?? null;
    },
    async upsertDailyMealLog(userId, dateKey, mealMap: DailyMealsRecordMap) {
      const rec: DailyMealLogRecord = { id: 'dm1', userId, dateKey, meals: mealMap };
      meals.set(`${userId}:${dateKey}`, rec);
      return rec;
    },
    async createWorkoutLog(
      userId,
      data: {
        dateKey: string;
        monthKey: string;
        title: string;
        workoutType: WorkoutType;
        durationMinutes: number;
        completed: boolean;
        completedAt: Date | null;
        notes: string | null;
        videoUrl?: string | null;
      },
    ) {
      const rec: WorkoutLogRecord = {
        id: crypto.randomUUID(),
        userId,
        ...data,
        videoUrl: data.videoUrl ?? null,
      };
      workouts.push(rec);
      return rec;
    },
    async listWorkoutLogs(userId, filter) {
      return workouts.filter(
        (w) =>
          w.userId === userId &&
          (!filter.monthKey || w.monthKey === filter.monthKey) &&
          (!filter.startDateKey || w.dateKey >= filter.startDateKey) &&
          (!filter.endDateKey || w.dateKey <= filter.endDateKey),
      );
    },
    async findWorkoutLogById(userId, id) {
      return workouts.find((w) => w.userId === userId && w.id === id) ?? null;
    },
    async updateWorkoutLog() {
      return null;
    },
    async deleteWorkoutLog() {
      return false;
    },
  };

  const tasks: WorkTaskRecord[] = [];
  const appointments: WorkAppointmentRecord[] = [];
  const workRepo: WorkRepository = {
    async createTask(userId, data) {
      const rec: WorkTaskRecord = {
        id: crypto.randomUUID(),
        userId,
        title: data.title,
        description: data.description,
        dateKey: data.dateKey,
        monthKey: data.monthKey,
        dueTime: data.dueTime,
        priority: data.priority,
        status: data.status ?? 'pending',
        completedAt: data.completedAt ?? null,
        createdAt: new Date(),
      };
      tasks.push(rec);
      return rec;
    },
    async listTasks(userId, filter) {
      return tasks.filter(
        (t) =>
          t.userId === userId &&
          (!filter.dateKey || t.dateKey === filter.dateKey) &&
          (!filter.monthKey || t.monthKey === filter.monthKey),
      );
    },
    async findTaskById(userId, id) {
      return tasks.find((t) => t.userId === userId && t.id === id) ?? null;
    },
    async updateTask(userId, id, patch) {
      const found = tasks.find((t) => t.userId === userId && t.id === id);
      if (!found) return null;
      Object.assign(found, patch);
      return found;
    },
    async deleteTask() {
      return false;
    },
    async createAppointment(userId, data) {
      const rec: WorkAppointmentRecord = { id: crypto.randomUUID(), userId, ...data };
      appointments.push(rec);
      return rec;
    },
    async listAppointments(userId, filter) {
      return appointments.filter(
        (a) =>
          a.userId === userId &&
          (!filter.dateKey || a.dateKey === filter.dateKey) &&
          (!filter.monthKey || a.monthKey === filter.monthKey),
      );
    },
    async findAppointmentById() {
      return null;
    },
    async updateAppointment() {
      return null;
    },
    async deleteAppointment() {
      return false;
    },
    async listDueReminders() {
      return [];
    },
  };

  const adhkar = new Map<string, AdhkarDailyLogRecord>();
  const quran: QuranProgressRecord[] = [];
  const reflections: AyahReflectionRecord[] = [];
  const spiritualRepo: SpiritualRepository = {
    async getAdhkarLog(userId, dateKey) {
      return adhkar.get(`${userId}:${dateKey}`) ?? null;
    },
    async upsertAdhkarLog(
      userId,
      dateKey,
      sections: Record<AdhkarCategory, AdhkarSectionRecord>,
    ) {
      const rec: AdhkarDailyLogRecord = { id: 'ad1', userId, dateKey, ...sections };
      adhkar.set(`${userId}:${dateKey}`, rec);
      return rec;
    },
    async createQuranProgress(userId, data) {
      const rec: QuranProgressRecord = { id: crypto.randomUUID(), userId, ...data, createdAt: new Date() };
      quran.push(rec);
      return rec;
    },
    async listQuranProgress(userId, filter) {
      return quran.filter(
        (q) => q.userId === userId && (!filter.dateKey || q.dateKey === filter.dateKey),
      );
    },
    async deleteQuranProgress() {
      return false;
    },
    async createReflection(userId, data) {
      const rec: AyahReflectionRecord = {
        id: crypto.randomUUID(),
        userId,
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      reflections.push(rec);
      return rec;
    },
    async listReflections(userId) {
      return reflections.filter((r) => r.userId === userId);
    },
    async updateReflection() {
      return null;
    },
    async deleteReflection() {
      return false;
    },
  };

  const careRoutines: CareRoutineRecord[] = [];
  const careLogs = new Map<string, CareDailyLogRecord>();
  const waterLogs = new Map<string, WaterLogRecord>();
  const selfCareRepo: SelfCareRepository = {
    async createRoutine(userId, data) {
      const rec: CareRoutineRecord = { id: crypto.randomUUID(), userId, ...data };
      careRoutines.push(rec);
      return rec;
    },
    async listRoutines(userId, category?: CareCategory) {
      return careRoutines.filter(
        (r) => r.userId === userId && (!category || r.category === category),
      );
    },
    async findRoutineById() {
      return null;
    },
    async updateRoutine() {
      return null;
    },
    async deleteRoutine() {
      return false;
    },
    async getDailyCareLog(userId, dateKey) {
      return careLogs.get(`${userId}:${dateKey}`) ?? null;
    },
    async upsertDailyCareLog(userId, dateKey, completedSteps: CareCompletedStepRecord[]) {
      const rec: CareDailyLogRecord = { id: 'cl1', userId, dateKey, completedSteps };
      careLogs.set(`${userId}:${dateKey}`, rec);
      return rec;
    },
    async getWaterLog(userId, dateKey) {
      return waterLogs.get(`${userId}:${dateKey}`) ?? null;
    },
    async upsertWaterLog(
      userId,
      dateKey,
      data: { targetMl: number; consumedMl: number; entries: WaterEntryRecord[] },
    ) {
      const rec: WaterLogRecord = { id: 'wl1', userId, dateKey, ...data };
      waterLogs.set(`${userId}:${dateKey}`, rec);
      return rec;
    },
  };

  const books: BookRecord[] = [];
  const articles: ArticleRecord[] = [];
  const podcasts: PodcastRecord[] = [];
  const cultureRepo: CultureRepository = {
    async createBook(userId, data) {
      const rec: BookRecord = {
        id: crypto.randomUUID(),
        userId,
        ...data,
        takeaways: [],
        updatedAt: new Date(),
      };
      books.push(rec);
      return rec;
    },
    async listBooks(userId, status?: BookStatus) {
      return books.filter((b) => b.userId === userId && (!status || b.status === status));
    },
    async findBookById() {
      return null;
    },
    async updateBook() {
      return null;
    },
    async deleteBook() {
      return false;
    },
    async createArticle(userId, data) {
      const rec: ArticleRecord = { id: crypto.randomUUID(), userId, ...data, createdAt: new Date() };
      articles.push(rec);
      return rec;
    },
    async listArticles(userId, status?: ArticleStatus) {
      return articles.filter((a) => a.userId === userId && (!status || a.status === status));
    },
    async findArticleById() {
      return null;
    },
    async updateArticle() {
      return null;
    },
    async deleteArticle() {
      return false;
    },
    async createPodcast(userId, data) {
      const rec: PodcastRecord = { id: crypto.randomUUID(), userId, ...data, createdAt: new Date() };
      podcasts.push(rec);
      return rec;
    },
    async listPodcasts(userId, status?: PodcastStatus) {
      return podcasts.filter((p) => p.userId === userId && (!status || p.status === status));
    },
    async findPodcastById(userId, id) {
      return podcasts.find((p) => p.userId === userId && p.id === id) ?? null;
    },
    async updatePodcast(userId, id, patch) {
      const found = podcasts.find((p) => p.userId === userId && p.id === id);
      if (!found) return null;
      Object.assign(found, patch);
      return found;
    },
    async deletePodcast() {
      return false;
    },
  };

  const healthService = new HealthService(healthRepo);
  const workService = new WorkService(workRepo, userRepo);
  const spiritualService = new SpiritualService(spiritualRepo);
  const selfCareService = new SelfCareService(selfCareRepo, userRepo);
  const cultureService = new CultureService(cultureRepo);
  const streakService = new StreakService(streakRepo, userRepo);
  const routineService = new RoutineService(routineRepo, streakService, userRepo, {
    healthRepo,
    workRepo,
    selfCareService,
    cultureRepo,
  });
  const dashboardService = new DashboardService({
    userRepo,
    healthService,
    workService,
    spiritualService,
    selfCareService,
    cultureService,
    routineService,
    streakService,
  });

  const app = createApp({
    webOrigin: 'http://localhost:5173',
    enableRequestLogger: false,
    pillars: {
      work: { workService, authenticate },
      health: { healthService, authenticate },
      selfCare: { selfCareService, authenticate },
    },
    routine: { routineService, authenticate },
    streaks: { streakService, userRepo, authenticate },
    dashboard: { dashboardService, authenticate },
  });

  const tokenA = signAccessToken({ sub: userAId, email: 'saja@routine.dev' }, accessSecret, '15m');
  const tokenB = signAccessToken({ sub: userBId, email: 'other@routine.dev' }, accessSecret, '15m');

  return { app, tokenA, tokenB, workouts };
}

describe('Routine Smart Pillar Linking, Streaks & Dashboard API', () => {
  it('requires authentication on routine, streak, and dashboard routes', async () => {
    const { app } = setupFullTestApp();
    expect((await request(app).get('/api/v1/routine/today')).status).toBe(401);
    expect((await request(app).get('/api/v1/streaks/current')).status).toBe(401);
    expect((await request(app).get('/api/v1/dashboard/summary')).status).toBe(401);
  });

  it('auto-initializes today from template, credits linked pillars idempotently, and lights streak chain', async () => {
    const { app, tokenA, tokenB, workouts } = setupFullTestApp();
    const today = getTodayDateKey('UTC');

    // Save a recurring routine template first.
    const tplRes = await request(app)
      .put('/api/v1/routine/template')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        blocks: [
          {
            startTime: '07:00',
            endTime: '07:45',
            title: 'Morning Strength',
            linkedPillar: 'health',
            linkedAction: 'workout',
          },
          {
            startTime: '08:00',
            endTime: '08:15',
            title: 'Hydration Break',
            linkedPillar: 'self_care',
            linkedAction: 'water',
          },
        ],
      });
    expect(tplRes.status).toBe(200);

    // Fetch today's routine -> initialized automatically from template!
    const todayRes = await request(app)
      .get('/api/v1/routine/today')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(todayRes.status).toBe(200);
    expect(todayRes.body.routine.dateKey).toBe(today);
    expect(todayRes.body.routine.blocks).toHaveLength(2);

    const workoutBlockId = todayRes.body.routine.blocks[0].id;
    const waterBlockId = todayRes.body.routine.blocks[1].id;

    // Also create a Work task and link a new routine block directly to it.
    const workTaskRes = await request(app)
      .post('/api/v1/pillars/work/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Publish API release', dateKey: today, priority: 'high' });
    const workTaskId = workTaskRes.body.task.id;

    const addWorkBlock = await request(app)
      .post(`/api/v1/routine/${today}/blocks`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        startTime: '10:00',
        endTime: '11:30',
        title: 'Release session',
        linkedPillar: 'work',
        linkedAction: 'task',
        linkedEntityId: workTaskId,
      });
    expect(addWorkBlock.status).toBe(201);
    const workBlockId = addWorkBlock.body.block.id;

    // Toggle workout block completed -> credits Health workout + lights streak.
    const toggleWorkout = await request(app)
      .patch(`/api/v1/routine/${today}/blocks/${workoutBlockId}/toggle`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ isCompleted: true });
    expect(toggleWorkout.status).toBe(200);
    expect(toggleWorkout.body.pillarCreditedNow).toBe(true);
    expect(toggleWorkout.body.creditedPillar).toBe('health');
    expect(toggleWorkout.body.streak.totalLitDays).toBe(1);
    expect(toggleWorkout.body.streak.currentChainLength).toBe(1);
    expect(workouts).toHaveLength(1);

    // Toggle false then true again -> MUST NOT double-create workouts or double-credit!
    await request(app)
      .patch(`/api/v1/routine/${today}/blocks/${workoutBlockId}/toggle`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ isCompleted: false });
    const reToggle = await request(app)
      .patch(`/api/v1/routine/${today}/blocks/${workoutBlockId}/toggle`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ isCompleted: true });
    expect(reToggle.body.pillarCreditedNow).toBe(false);
    expect(workouts).toHaveLength(1);

    // Complete water block (+250ml) & linked Work task block.
    await request(app)
      .patch(`/api/v1/routine/${today}/blocks/${waterBlockId}/toggle`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ isCompleted: true });
    await request(app)
      .patch(`/api/v1/routine/${today}/blocks/${workBlockId}/toggle`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ isCompleted: true });

    // Dashboard summary aggregates everything cleanly!
    const summary = await request(app)
      .get(`/api/v1/dashboard/summary?date=${today}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(summary.status).toBe(200);
    expect(summary.body.routine.completionPercent).toBe(100);
    expect(summary.body.streak.totalLitDays).toBe(1);
    expect(summary.body.pillars.health.weeklyWorkoutsCompleted).toBe(1);
    expect(summary.body.pillars.health.routineCreditsThisMonth).toBe(1);
    expect(summary.body.pillars.work.tasksCompletedToday).toBe(1);
    expect(summary.body.pillars.work.routineCreditsThisMonth).toBe(1);
    expect(summary.body.pillars.self_care.waterConsumedMl).toBe(250);
    expect(summary.body.pillars.self_care.routineCreditsThisMonth).toBe(1);

    // User B cannot toggle User A's block.
    const isoToggle = await request(app)
      .patch(`/api/v1/routine/${today}/blocks/${workoutBlockId}/toggle`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ isCompleted: false });
    expect(isoToggle.status).toBe(404);
  });
});

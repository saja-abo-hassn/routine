import crypto from 'node:crypto';
import type {
  AdhkarCategory,
  ArticleStatus,
  BookStatus,
  CareCategory,
  PodcastStatus,
  UpdatePreferencesRequest,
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
import type { PillarRoutineAdapter, SyncedPillarItem } from '../services/pillar-task-registry.js';
import { RoutineService } from '../services/routine.service.js';
import { SelfCareService } from '../services/self-care.service.js';
import { SpiritualService } from '../services/spiritual.service.js';
import { StreakService } from '../services/streak.service.js';
import { WorkService } from '../services/work.service.js';
import { getTodayDateKey } from '../utils/date-key.js';
import { signAccessToken } from '../utils/jwt.js';

function createFullSyncTestApp() {
  const user: UserRecord = {
    id: 'user-sync-1',
    fullName: 'Saja Test',
    email: 'sync@routine.dev',
    preferredLanguage: 'ar',
    timezone: 'UTC',
    dailyWaterTargetMl: 2500,
    lastLoginAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const userRepo: Pick<UserRepository, 'findById' | 'updatePreferences'> = {
    async findById(id) {
      return id === user.id ? { ...user } : null;
    },
    async updatePreferences(id, patch: UpdatePreferencesRequest) {
      if (id !== user.id) return null;
      if (patch.dailyWaterTargetMl !== undefined) user.dailyWaterTargetMl = patch.dailyWaterTargetMl;
      if (patch.preferredLanguage !== undefined) user.preferredLanguage = patch.preferredLanguage;
      if (patch.timezone !== undefined) user.timezone = patch.timezone;
      if (patch.fullName !== undefined) user.fullName = patch.fullName;
      return { ...user };
    },
  };

  const routines = new Map<string, DailyRoutineRecord>();
  const templates = new Map<string, RoutineTemplateRecord>();
  const routineRepo: RoutineRepository = {
    async getDailyRoutine(userId, dateKey) {
      return routines.get(`${userId}:${dateKey}`) ?? null;
    },
    async saveDailyRoutine(userId, dateKey, monthKey, blocks: RoutineBlockRecord[]) {
      const key = `${userId}:${dateKey}`;
      const record: DailyRoutineRecord = {
        id: routines.get(key)?.id ?? crypto.randomUUID(),
        userId,
        dateKey,
        monthKey,
        blocks: blocks.map((b) => ({ ...b })),
      };
      routines.set(key, record);
      return record;
    },
    async getTemplate(userId) {
      return templates.get(userId) ?? null;
    },
    async upsertTemplate(userId, blocks: RoutineTemplateBlockRecord[]) {
      const record: RoutineTemplateRecord = {
        id: templates.get(userId)?.id ?? crypto.randomUUID(),
        userId,
        blocks: blocks.map((b) => ({ ...b })),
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
      return [...streaks.values()].filter((s) => s.userId === userId);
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
    async createWorkoutLog(userId, data) {
      const rec: WorkoutLogRecord = {
        id: crypto.randomUUID(),
        userId,
        ...data,
        videoUrl: data.videoUrl ?? null,
        sourceRoutineBlockId: data.sourceRoutineBlockId ?? null,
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
    async updateWorkoutLog(userId, id, patch) {
      const found = workouts.find((w) => w.userId === userId && w.id === id);
      if (!found) return null;
      Object.assign(found, patch);
      return { ...found };
    },
    async deleteWorkoutLog(userId, id) {
      const idx = workouts.findIndex((w) => w.userId === userId && w.id === id);
      if (idx === -1) return false;
      workouts.splice(idx, 1);
      return true;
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
        sourceRoutineBlockId: data.sourceRoutineBlockId ?? null,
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
      return { ...found };
    },
    async deleteTask(userId, id) {
      const idx = tasks.findIndex((t) => t.userId === userId && t.id === id);
      if (idx === -1) return false;
      tasks.splice(idx, 1);
      return true;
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
    async findAppointmentById(userId, id) {
      return appointments.find((a) => a.userId === userId && a.id === id) ?? null;
    },
    async updateAppointment(userId, id, patch) {
      const found = appointments.find((a) => a.userId === userId && a.id === id);
      if (!found) return null;
      Object.assign(found, patch);
      return { ...found };
    },
    async deleteAppointment(userId, id) {
      const idx = appointments.findIndex((a) => a.userId === userId && a.id === id);
      if (idx === -1) return false;
      appointments.splice(idx, 1);
      return true;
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
    async upsertAdhkarLog(userId, dateKey, sections: Record<AdhkarCategory, AdhkarSectionRecord>) {
      const rec: AdhkarDailyLogRecord = { id: 'ad1', userId, dateKey, ...sections };
      adhkar.set(`${userId}:${dateKey}`, rec);
      return rec;
    },
    async createQuranProgress(userId, data) {
      const rec: QuranProgressRecord = {
        id: crypto.randomUUID(),
        userId,
        ...data,
        completed: data.completed ?? false,
        createdAt: new Date(),
      };
      quran.push(rec);
      return rec;
    },
    async listQuranProgress(userId, filter) {
      return quran.filter(
        (q) =>
          q.userId === userId &&
          (!filter.dateKey || q.dateKey === filter.dateKey) &&
          (!filter.monthKey || q.monthKey === filter.monthKey) &&
          (!filter.dimension || q.dimensions[filter.dimension]),
      );
    },
    async findQuranProgressById(userId, id) {
      return quran.find((q) => q.userId === userId && q.id === id) ?? null;
    },
    async updateQuranProgress(userId, id, patch) {
      const found = quran.find((q) => q.userId === userId && q.id === id);
      if (!found) return null;
      Object.assign(found, patch);
      return { ...found };
    },
    async deleteQuranProgress(userId, id) {
      const idx = quran.findIndex((q) => q.userId === userId && q.id === id);
      if (idx === -1) return false;
      quran.splice(idx, 1);
      return true;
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
    async findRoutineById(userId, id) {
      return careRoutines.find((r) => r.userId === userId && r.id === id) ?? null;
    },
    async updateRoutine(userId, id, patch) {
      const found = careRoutines.find((r) => r.userId === userId && r.id === id);
      if (!found) return null;
      Object.assign(found, patch);
      return { ...found };
    },
    async deleteRoutine(userId, id) {
      const idx = careRoutines.findIndex((r) => r.userId === userId && r.id === id);
      if (idx === -1) return false;
      careRoutines.splice(idx, 1);
      return true;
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
    async findBookById(userId, id) {
      return books.find((b) => b.userId === userId && b.id === id) ?? null;
    },
    async updateBook(userId, id, patch) {
      const found = books.find((b) => b.userId === userId && b.id === id);
      if (!found) return null;
      Object.assign(found, patch, { updatedAt: new Date() });
      return { ...found };
    },
    async deleteBook(userId, id) {
      const idx = books.findIndex((b) => b.userId === userId && b.id === id);
      if (idx === -1) return false;
      books.splice(idx, 1);
      return true;
    },
    async createArticle(userId, data) {
      const rec: ArticleRecord = { id: crypto.randomUUID(), userId, ...data, createdAt: new Date() };
      articles.push(rec);
      return rec;
    },
    async listArticles(userId, status?: ArticleStatus) {
      return articles.filter((a) => a.userId === userId && (!status || a.status === status));
    },
    async findArticleById(userId, id) {
      return articles.find((a) => a.userId === userId && a.id === id) ?? null;
    },
    async updateArticle(userId, id, patch) {
      const found = articles.find((a) => a.userId === userId && a.id === id);
      if (!found) return null;
      Object.assign(found, patch);
      return { ...found };
    },
    async deleteArticle(userId, id) {
      const idx = articles.findIndex((a) => a.userId === userId && a.id === id);
      if (idx === -1) return false;
      articles.splice(idx, 1);
      return true;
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
      return { ...found };
    },
    async deletePodcast(userId, id) {
      const idx = podcasts.findIndex((p) => p.userId === userId && p.id === id);
      if (idx === -1) return false;
      podcasts.splice(idx, 1);
      return true;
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
    healthService,
    workRepo,
    workService,
    selfCareRepo,
    selfCareService,
    cultureRepo,
    cultureService,
    spiritualRepo,
    spiritualService,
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

  const secret = 'test-access-secret-12345678901234567890';
  const authenticate = createAuthenticateMiddleware(secret);
  const token = signAccessToken({ sub: user.id, email: user.email }, secret, '15m');

  const app = createApp({
    webOrigin: 'http://localhost:5173',
    enableRequestLogger: false,
    healthCheck: (_req, res) => res.status(200).json({ ok: true }),
    pillars: {
      health: { healthService, authenticate },
      work: { workService, authenticate },
      spiritual: { spiritualService, authenticate },
      selfCare: { selfCareService, authenticate },
      culture: { cultureService, authenticate },
    },
    routine: { routineService, authenticate },
    streaks: { streakService, userRepo, authenticate },
    dashboard: { dashboardService, authenticate },
  });

  return {
    app,
    userId: user.id,
    authHeader: `Bearer ${token}`,
    routineRepo,
    streakService,
    userRepo,
    workRepo,
  };
}

describe('Single-source bidirectional pillar <-> routine synchronization', () => {
  it('auto-syncs items from all 5 pillars without duplicates and includes pre-existing/rollover items', async () => {
    const { app, authHeader } = createFullSyncTestApp();
    const todayKey = getTodayDateKey('UTC');

    // Create pre-existing Work task (older incomplete date -> rolls over to today!) and today's appointment
    const oldTaskRes = await request(app)
      .post('/api/v1/pillars/work/tasks')
      .set('Authorization', authHeader)
      .send({
        title: 'Finish Q2 Architecture',
        description: 'Review system diagram',
        dateKey: '2026-01-15',
        dueTime: '09:30',
        priority: 'high',
      });
    expect(oldTaskRes.status).toBe(201);

    const apptRes = await request(app)
      .post('/api/v1/pillars/work/appointments')
      .set('Authorization', authHeader)
      .send({
        title: 'Design Sync Meeting',
        dateKey: todayKey,
        startTime: '14:00',
        endTime: '15:00',
        reminderMinutesBefore: 15,
        reminderChannel: 'in_app',
      });
    expect(apptRes.status).toBe(201);

    // Health workout & planned meal
    const workoutRes = await request(app)
      .post('/api/v1/pillars/health/workouts')
      .set('Authorization', authHeader)
      .send({
        dateKey: todayKey,
        title: 'Evening Strength Training',
        workoutType: 'strength',
        durationMinutes: 45,
      });
    expect(workoutRes.status).toBe(201);

    const mealRes = await request(app)
      .put(`/api/v1/pillars/health/meals/${todayKey}`)
      .set('Authorization', authHeader)
      .send({
        breakfast: { plannedItems: ['Oatmeal', 'Eggs'], completed: false },
      });
    expect(mealRes.status).toBe(200);

    // Self-care daily routine step
    const careRes = await request(app)
      .post('/api/v1/pillars/self-care/routines')
      .set('Authorization', authHeader)
      .send({
        category: 'skincare',
        title: 'Morning Glow',
        frequency: 'daily',
        steps: [{ id: 's1', title: 'Sunscreen SPF50', timeSlot: 'am', order: 0 }],
      });
    expect(careRes.status).toBe(201);

    // Culture book, article, podcast
    expect(
      (
        await request(app)
          .post('/api/v1/pillars/culture/books')
          .set('Authorization', authHeader)
          .send({
            title: 'Atomic Habits',
            author: 'James Clear',
            status: 'reading',
            totalPages: 300,
            currentPage: 50,
          })
      ).status,
    ).toBe(201);

    expect(
      (
        await request(app)
          .post('/api/v1/pillars/culture/articles')
          .set('Authorization', authHeader)
          .send({ title: 'Clean Sync Patterns', status: 'want_to_read' })
      ).status,
    ).toBe(201);

    expect(
      (
        await request(app)
          .post('/api/v1/pillars/culture/podcasts')
          .set('Authorization', authHeader)
          .send({
            showName: 'Tech Talk',
            episodeTitle: 'Event Driven Design',
            status: 'to_listen',
            durationMinutes: 25,
          })
      ).status,
    ).toBe(201);

    // Spiritual Quran entry + increment one morning dhikr counter
    expect(
      (
        await request(app)
          .post('/api/v1/pillars/spiritual/quran')
          .set('Authorization', authHeader)
          .send({
            dateKey: todayKey,
            surahNumber: 18,
            surahName: 'الكهف',
            fromAyah: 1,
            toAyah: 10,
            dimensions: { read: true, memorized: false, understood: false },
          })
      ).status,
    ).toBe(201);

    const catalogRes = await request(app)
      .get('/api/v1/pillars/spiritual/adhkar/catalog')
      .set('Authorization', authHeader);
    const firstMorningDhikrId = catalogRes.body.categories.morning[0].id as string;

    expect(
      (
        await request(app)
          .patch(`/api/v1/pillars/spiritual/adhkar/${todayKey}`)
          .set('Authorization', authHeader)
          .send({ category: 'morning', dhikrId: firstMorningDhikrId, action: 'increment' })
      ).status,
    ).toBe(200);

    // Fetching Daily Routine initializes and includes every single pillar item automatically!
    const routineRes = await request(app)
      .get('/api/v1/routine/today')
      .set('Authorization', authHeader);
    expect(routineRes.status).toBe(200);
    const blocks = routineRes.body.routine.blocks as {
      id: string;
      title: string;
      linkedPillar: string;
      linkedAction: string;
      linkedEntityId: string;
      startTime: string;
      endTime: string;
    }[];

    expect(blocks.some((b) => b.linkedPillar === 'work' && b.title === 'Finish Q2 Architecture')).toBe(
      true,
    );
    expect(
      blocks.some(
        (b) =>
          b.linkedPillar === 'work' &&
          b.linkedAction === 'appointment' &&
          b.title === 'Design Sync Meeting' &&
          b.startTime === '14:00',
      ),
    ).toBe(true);
    expect(
      blocks.some((b) => b.linkedPillar === 'health' && b.title === 'Evening Strength Training'),
    ).toBe(true);
    expect(
      blocks.some(
        (b) =>
          b.linkedPillar === 'health' &&
          b.linkedAction === 'meal' &&
          b.title.includes('Oatmeal'),
      ),
    ).toBe(true);
    expect(
      blocks.some((b) => b.linkedPillar === 'self_care' && b.title.includes('Sunscreen SPF50')),
    ).toBe(true);
    expect(blocks.some((b) => b.linkedPillar === 'culture' && b.title === 'Atomic Habits')).toBe(
      true,
    );
    expect(
      blocks.some((b) => b.linkedPillar === 'culture' && b.title === 'Clean Sync Patterns'),
    ).toBe(true);
    expect(
      blocks.some((b) => b.linkedPillar === 'culture' && b.title === 'Event Driven Design'),
    ).toBe(true);
    expect(
      blocks.some((b) => b.linkedPillar === 'spiritual' && b.linkedAction === 'quran'),
    ).toBe(true);
    expect(
      blocks.some((b) => b.linkedPillar === 'spiritual' && b.linkedAction === 'adhkar'),
    ).toBe(true);

    // Reloading routine or manually adding the already-synced workTaskId does NOT create duplicates
    const taskBlock = blocks.find((b) => b.title === 'Finish Q2 Architecture')!;
    const duplicateAttempt = await request(app)
      .post(`/api/v1/routine/${todayKey}/blocks`)
      .set('Authorization', authHeader)
      .send({
        startTime: '10:00',
        endTime: '11:00',
        title: 'Finish Q2 Architecture Updated',
        linkedPillar: 'work',
        linkedAction: 'task',
        linkedEntityId: taskBlock.linkedEntityId,
      });
    expect(duplicateAttempt.status).toBe(201);

    const routineReload = await request(app)
      .get('/api/v1/routine/today')
      .set('Authorization', authHeader);
    expect(routineReload.body.routine.blocks.length).toBe(blocks.length);
  });

  it('propagates edits, completion toggles, and deletions bidirectionally in single source', async () => {
    const { app, authHeader } = createFullSyncTestApp();
    const todayKey = getTodayDateKey('UTC');
    const monthKey = todayKey.slice(0, 7);

    // 1. Create a workout in Health -> edit & complete it in Routine -> verify Health updates!
    const createdWorkout = await request(app)
      .post('/api/v1/pillars/health/workouts')
      .set('Authorization', authHeader)
      .send({
        dateKey: todayKey,
        title: 'Morning Run',
        workoutType: 'cardio',
        durationMinutes: 30,
      });
    const workoutId = createdWorkout.body.workout.id as string;

    // 2. Create a Work task directly FROM Routine (`linkedEntityId: null`) -> creates WorkTask automatically!
    const createdRoutineWork = await request(app)
      .post(`/api/v1/routine/${todayKey}/blocks`)
      .set('Authorization', authHeader)
      .send({
        startTime: '11:00',
        endTime: '12:00',
        title: 'Write API Docs',
        linkedPillar: 'work',
        linkedAction: 'task',
      });
    expect(createdRoutineWork.status).toBe(201);
    const createdWorkTaskId = createdRoutineWork.body.block.linkedEntityId as string;
    expect(createdWorkTaskId).toBeTruthy();

    // 3. Create Quran entry and edit it via PATCH /quran/:id + toggle in Routine
    const createdQuran = await request(app)
      .post('/api/v1/pillars/spiritual/quran')
      .set('Authorization', authHeader)
      .send({
        dateKey: todayKey,
        surahNumber: 1,
        surahName: 'الفاتحة',
        fromAyah: 1,
        toAyah: 7,
        dimensions: { read: true, memorized: false, understood: false },
      });
    const quranId = createdQuran.body.entry.id as string;

    const updatedQuran = await request(app)
      .patch(`/api/v1/pillars/spiritual/quran/${quranId}`)
      .set('Authorization', authHeader)
      .send({ surahName: 'سورة الفاتحة', completed: true });
    expect(updatedQuran.status).toBe(200);
    expect(updatedQuran.body.entry.completed).toBe(true);

    const routineRes = await request(app)
      .get('/api/v1/routine/today')
      .set('Authorization', authHeader);
    const workoutBlock = (
      routineRes.body.routine.blocks as {
        id: string;
        linkedEntityId: string;
      }[]
    ).find((b) => b.linkedEntityId === workoutId)!;

    const quranBlock = (
      routineRes.body.routine.blocks as {
        id: string;
        linkedEntityId: string;
        title: string;
        isCompleted: boolean;
      }[]
    ).find((b) => b.linkedEntityId === `quran:${quranId}`)!;
    expect(quranBlock.title).toContain('سورة الفاتحة');
    expect(quranBlock.isCompleted).toBe(true);

    // Edit workout in Routine (rename + duration 30->60 mins)
    const editWorkoutRes = await request(app)
      .patch(`/api/v1/routine/${todayKey}/blocks/${workoutBlock.id}`)
      .set('Authorization', authHeader)
      .send({ title: 'Long Trail Run', startTime: '07:00', endTime: '08:00' });
    expect(editWorkoutRes.status).toBe(200);

    // Toggle workout completed in Routine
    const toggleWorkoutRes = await request(app)
      .patch(`/api/v1/routine/${todayKey}/blocks/${workoutBlock.id}/toggle`)
      .set('Authorization', authHeader)
      .send({ isCompleted: true });
    expect(toggleWorkoutRes.status).toBe(200);
    expect(toggleWorkoutRes.body.streak.totalLitDays).toBe(1);

    const healthList = await request(app)
      .get(`/api/v1/pillars/health/workouts?month=${monthKey}&weekOf=${todayKey}`)
      .set('Authorization', authHeader);
    expect(healthList.body.workouts).toHaveLength(1);
    expect(healthList.body.workouts[0].title).toBe('Long Trail Run');
    expect(healthList.body.workouts[0].durationMinutes).toBe(60);
    expect(healthList.body.workouts[0].completed).toBe(true);

    // Toggle Work task completed inside Work Pillar -> reflects in Routine!
    await request(app)
      .patch(`/api/v1/pillars/work/tasks/${createdWorkTaskId}`)
      .set('Authorization', authHeader)
      .send({ title: 'Publish API Docs', status: 'completed' });

    const dashboardAfterEdit = await request(app)
      .get('/api/v1/dashboard/summary')
      .set('Authorization', authHeader);
    expect(dashboardAfterEdit.status).toBe(200);
    const workBlockAfter = (
      dashboardAfterEdit.body.routine.blocks as {
        id: string;
        linkedEntityId: string;
        title: string;
        isCompleted: boolean;
      }[]
    ).find((b) => b.linkedEntityId === createdWorkTaskId)!;
    expect(workBlockAfter.title).toBe('Publish API Docs');
    expect(workBlockAfter.isCompleted).toBe(true);
    expect(dashboardAfterEdit.body.routine.completionPercent).toBe(100);

    // Delete Work task from Routine -> removed from Work Pillar!
    await request(app)
      .delete(`/api/v1/routine/${todayKey}/blocks/${workBlockAfter.id}`)
      .set('Authorization', authHeader);

    const workTasksAfterDelete = await request(app)
      .get(`/api/v1/pillars/work/tasks?date=${todayKey}`)
      .set('Authorization', authHeader);
    expect(workTasksAfterDelete.body.tasks).toHaveLength(0);

    // Delete Workout from Health Pillar + Quran from Spiritual -> removed from Routine on next load!
    await request(app)
      .delete(`/api/v1/pillars/health/workouts/${workoutId}`)
      .set('Authorization', authHeader);
    await request(app)
      .delete(`/api/v1/pillars/spiritual/quran/${quranId}`)
      .set('Authorization', authHeader);

    const routineAfterHealthDelete = await request(app)
      .get('/api/v1/routine/today')
      .set('Authorization', authHeader);
    expect(routineAfterHealthDelete.body.routine.blocks).toHaveLength(0);
    expect(routineAfterHealthDelete.body.streak.totalLitDays).toBe(0);
  });

  it('supports adding future pillar adapters cleanly through PillarRoutineAdapter contract', async () => {
    const { userId, routineRepo, streakService, userRepo } = createFullSyncTestApp();
    const todayKey = getTodayDateKey('UTC');

    const customItems: SyncedPillarItem[] = [
      {
        entityId: 'future-1',
        linkedPillar: 'culture',
        linkedAction: 'general',
        title: 'Custom Extensible Section Task',
        notes: null,
        defaultStartTime: '16:00',
        defaultEndTime: '16:30',
        hasExplicitTime: false,
        isCompleted: false,
        completedAt: null,
        sourceDateKey: todayKey,
      },
    ];

    const customAdapter: PillarRoutineAdapter = {
      pillar: 'culture',
      async listItemsForDate() {
        return customItems;
      },
      async updateItem(_uid, entityId, patch) {
        const target = customItems.find((i) => i.entityId === entityId);
        if (!target) return false;
        if (patch.title) target.title = patch.title;
        return true;
      },
      async toggleItem(_uid, entityId, _dk, completed) {
        const target = customItems.find((i) => i.entityId === entityId);
        if (!target) return false;
        target.isCompleted = completed;
        return true;
      },
      async deleteItem(_uid, entityId) {
        const idx = customItems.findIndex((i) => i.entityId === entityId);
        if (idx === -1) return false;
        customItems.splice(idx, 1);
        return true;
      },
    };

    const extensibleRoutineService = new RoutineService(routineRepo, streakService, userRepo, {
      adapters: [customAdapter],
    });

    const initial = await extensibleRoutineService.getTodayRoutine(userId);
    expect(initial.routine.blocks).toHaveLength(1);
    expect(initial.routine.blocks[0]?.title).toBe('Custom Extensible Section Task');

    await extensibleRoutineService.toggleBlock(userId, todayKey, initial.routine.blocks[0]!.id, true);
    expect(customItems[0]?.isCompleted).toBe(true);
  });
});

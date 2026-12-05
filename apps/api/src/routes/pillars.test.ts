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
import { HealthService } from '../services/health.service.js';
import { SelfCareService } from '../services/self-care.service.js';
import { SpiritualService } from '../services/spiritual.service.js';
import { WorkService } from '../services/work.service.js';
import { signAccessToken } from '../utils/jwt.js';

class InMemoryUserStubRepo implements Pick<UserRepository, 'findById' | 'updatePreferences'> {
  private readonly users = new Map<string, UserRecord>();

  seed(user: UserRecord) {
    this.users.set(user.id, { ...user });
  }

  async findById(id: string): Promise<UserRecord | null> {
    const found = this.users.get(id);
    return found ? { ...found } : null;
  }

  async updatePreferences(id: string, patch: UpdatePreferencesRequest): Promise<UserRecord | null> {
    const found = this.users.get(id);
    if (!found) return null;
    if (patch.dailyWaterTargetMl !== undefined) found.dailyWaterTargetMl = patch.dailyWaterTargetMl;
    if (patch.preferredLanguage !== undefined) found.preferredLanguage = patch.preferredLanguage;
    if (patch.timezone !== undefined) found.timezone = patch.timezone;
    if (patch.fullName !== undefined) found.fullName = patch.fullName;
    return { ...found };
  }
}

class InMemoryHealthRepo implements HealthRepository {
  private readonly profiles = new Map<string, HealthProfileRecord>();
  private readonly weights: WeightLogRecord[] = [];
  private readonly meals = new Map<string, DailyMealLogRecord>();
  private readonly workouts: WorkoutLogRecord[] = [];

  async getProfile(userId: string) {
    return this.profiles.get(userId) ?? null;
  }

  async upsertProfile(
    userId: string,
    data: Omit<HealthProfileRecord, 'id' | 'userId' | 'updatedAt'>,
  ) {
    const record: HealthProfileRecord = {
      id: this.profiles.get(userId)?.id ?? crypto.randomUUID(),
      userId,
      ...data,
      updatedAt: new Date(),
    };
    this.profiles.set(userId, record);
    return record;
  }

  async updateCurrentWeightIfProfileExists(userId: string, weightKg: number) {
    const found = this.profiles.get(userId);
    if (found) found.currentWeightKg = weightKg;
  }

  async createWeightLog(
    userId: string,
    data: { weightKg: number; dateKey: string; monthKey: string; note: string | null; recordedAt: Date },
  ) {
    const entry: WeightLogRecord = { id: crypto.randomUUID(), userId, ...data };
    this.weights.push(entry);
    return entry;
  }

  async listWeightLogs(userId: string, monthKey?: string) {
    return this.weights
      .filter((w) => w.userId === userId && (!monthKey || w.monthKey === monthKey))
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }

  async findLatestWeightBeforeMonth(userId: string, monthKey: string) {
    const prior = this.weights
      .filter((w) => w.userId === userId && w.monthKey < monthKey)
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
    return prior[0] ?? null;
  }

  async deleteWeightLog(userId: string, id: string) {
    const idx = this.weights.findIndex((w) => w.userId === userId && w.id === id);
    if (idx === -1) return false;
    this.weights.splice(idx, 1);
    return true;
  }

  async getDailyMealLog(userId: string, dateKey: string) {
    return this.meals.get(`${userId}:${dateKey}`) ?? null;
  }

  async upsertDailyMealLog(userId: string, dateKey: string, meals: DailyMealsRecordMap) {
    const key = `${userId}:${dateKey}`;
    const record: DailyMealLogRecord = {
      id: this.meals.get(key)?.id ?? crypto.randomUUID(),
      userId,
      dateKey,
      meals,
    };
    this.meals.set(key, record);
    return record;
  }

  async createWorkoutLog(
    userId: string,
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
    const record: WorkoutLogRecord = {
      id: crypto.randomUUID(),
      userId,
      ...data,
      videoUrl: data.videoUrl ?? null,
    };
    this.workouts.push(record);
    return record;
  }

  async listWorkoutLogs(
    userId: string,
    filter: { monthKey?: string; startDateKey?: string; endDateKey?: string },
  ) {
    return this.workouts.filter(
      (w) =>
        w.userId === userId &&
        (!filter.monthKey || w.monthKey === filter.monthKey) &&
        (!filter.startDateKey || w.dateKey >= filter.startDateKey) &&
        (!filter.endDateKey || w.dateKey <= filter.endDateKey),
    );
  }

  async findWorkoutLogById(userId: string, id: string) {
    return this.workouts.find((w) => w.userId === userId && w.id === id) ?? null;
  }

  async updateWorkoutLog(
    userId: string,
    id: string,
    patch: Partial<Omit<WorkoutLogRecord, 'id' | 'userId' | 'dateKey' | 'monthKey'>>,
  ) {
    const found = this.workouts.find((w) => w.userId === userId && w.id === id);
    if (!found) return null;
    Object.assign(found, patch);
    return { ...found };
  }

  async deleteWorkoutLog(userId: string, id: string) {
    const idx = this.workouts.findIndex((w) => w.userId === userId && w.id === id);
    if (idx === -1) return false;
    this.workouts.splice(idx, 1);
    return true;
  }
}

class InMemoryWorkRepo implements WorkRepository {
  private readonly tasks: WorkTaskRecord[] = [];
  private readonly appointments: WorkAppointmentRecord[] = [];

  async createTask(
    userId: string,
    data: Omit<WorkTaskRecord, 'id' | 'userId' | 'status' | 'completedAt' | 'createdAt'>,
  ) {
    const record: WorkTaskRecord = {
      id: crypto.randomUUID(),
      userId,
      ...data,
      status: 'pending',
      completedAt: null,
      createdAt: new Date(),
    };
    this.tasks.push(record);
    return record;
  }

  async listTasks(userId: string, filter: { dateKey?: string; monthKey?: string }) {
    return this.tasks.filter(
      (t) =>
        t.userId === userId &&
        (!filter.dateKey || t.dateKey === filter.dateKey) &&
        (!filter.monthKey || t.monthKey === filter.monthKey),
    );
  }

  async findTaskById(userId: string, id: string) {
    return this.tasks.find((t) => t.userId === userId && t.id === id) ?? null;
  }

  async updateTask(userId: string, id: string, patch: Partial<WorkTaskRecord>) {
    const found = this.tasks.find((t) => t.userId === userId && t.id === id);
    if (!found) return null;
    Object.assign(found, patch);
    return { ...found };
  }

  async deleteTask(userId: string, id: string) {
    const idx = this.tasks.findIndex((t) => t.userId === userId && t.id === id);
    if (idx === -1) return false;
    this.tasks.splice(idx, 1);
    return true;
  }

  async createAppointment(userId: string, data: Omit<WorkAppointmentRecord, 'id' | 'userId'>) {
    const record: WorkAppointmentRecord = { id: crypto.randomUUID(), userId, ...data };
    this.appointments.push(record);
    return record;
  }

  async listAppointments(userId: string, filter: { dateKey?: string; monthKey?: string }) {
    return this.appointments.filter(
      (a) =>
        a.userId === userId &&
        (!filter.dateKey || a.dateKey === filter.dateKey) &&
        (!filter.monthKey || a.monthKey === filter.monthKey),
    );
  }

  async findAppointmentById(userId: string, id: string) {
    return this.appointments.find((a) => a.userId === userId && a.id === id) ?? null;
  }

  async updateAppointment(userId: string, id: string, patch: Partial<WorkAppointmentRecord>) {
    const found = this.appointments.find((a) => a.userId === userId && a.id === id);
    if (!found) return null;
    Object.assign(found, patch);
    return { ...found };
  }

  async deleteAppointment(userId: string, id: string) {
    const idx = this.appointments.findIndex((a) => a.userId === userId && a.id === id);
    if (idx === -1) return false;
    this.appointments.splice(idx, 1);
    return true;
  }

  async listDueReminders(userId: string, now: Date) {
    const graceStart = new Date(now.getTime() - 15 * 60 * 1000);
    return this.appointments.filter(
      (a) =>
        a.userId === userId &&
        a.status === 'scheduled' &&
        !a.reminderAcknowledged &&
        a.remindAt <= now &&
        a.endAt >= graceStart,
    );
  }
}

class InMemorySpiritualRepo implements SpiritualRepository {
  private readonly adhkar = new Map<string, AdhkarDailyLogRecord>();
  private readonly quran: QuranProgressRecord[] = [];
  private readonly reflections: AyahReflectionRecord[] = [];

  async getAdhkarLog(userId: string, dateKey: string) {
    return this.adhkar.get(`${userId}:${dateKey}`) ?? null;
  }

  async upsertAdhkarLog(
    userId: string,
    dateKey: string,
    sections: Record<AdhkarCategory, AdhkarSectionRecord>,
  ) {
    const key = `${userId}:${dateKey}`;
    const record: AdhkarDailyLogRecord = {
      id: this.adhkar.get(key)?.id ?? crypto.randomUUID(),
      userId,
      dateKey,
      ...sections,
    };
    this.adhkar.set(key, record);
    return record;
  }

  async createQuranProgress(
    userId: string,
    data: Omit<QuranProgressRecord, 'id' | 'userId' | 'createdAt'>,
  ) {
    const record: QuranProgressRecord = {
      id: crypto.randomUUID(),
      userId,
      ...data,
      createdAt: new Date(),
    };
    this.quran.push(record);
    return record;
  }

  async listQuranProgress(
    userId: string,
    filter: { dateKey?: string; monthKey?: string; dimension?: 'read' | 'memorized' | 'understood' },
  ) {
    return this.quran.filter(
      (q) =>
        q.userId === userId &&
        (!filter.dateKey || q.dateKey === filter.dateKey) &&
        (!filter.monthKey || q.monthKey === filter.monthKey) &&
        (!filter.dimension || q.dimensions[filter.dimension]),
    );
  }

  async deleteQuranProgress(userId: string, id: string) {
    const idx = this.quran.findIndex((q) => q.userId === userId && q.id === id);
    if (idx === -1) return false;
    this.quran.splice(idx, 1);
    return true;
  }

  async createReflection(
    userId: string,
    data: Omit<AyahReflectionRecord, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
  ) {
    const now = new Date();
    const record: AyahReflectionRecord = {
      id: crypto.randomUUID(),
      userId,
      ...data,
      createdAt: now,
      updatedAt: now,
    };
    this.reflections.push(record);
    return record;
  }

  async listReflections(userId: string, filter: { favoriteOnly?: boolean }) {
    return this.reflections.filter(
      (r) => r.userId === userId && (!filter.favoriteOnly || r.isFavorite),
    );
  }

  async updateReflection(userId: string, id: string, patch: Partial<AyahReflectionRecord>) {
    const found = this.reflections.find((r) => r.userId === userId && r.id === id);
    if (!found) return null;
    Object.assign(found, patch, { updatedAt: new Date() });
    return { ...found };
  }

  async deleteReflection(userId: string, id: string) {
    const idx = this.reflections.findIndex((r) => r.userId === userId && r.id === id);
    if (idx === -1) return false;
    this.reflections.splice(idx, 1);
    return true;
  }
}

class InMemorySelfCareRepo implements SelfCareRepository {
  private readonly routines: CareRoutineRecord[] = [];
  private readonly logs = new Map<string, CareDailyLogRecord>();
  private readonly water = new Map<string, WaterLogRecord>();

  async createRoutine(userId: string, data: Omit<CareRoutineRecord, 'id' | 'userId'>) {
    const record: CareRoutineRecord = { id: crypto.randomUUID(), userId, ...data };
    this.routines.push(record);
    return record;
  }

  async listRoutines(userId: string, category?: CareCategory) {
    return this.routines.filter(
      (r) => r.userId === userId && (!category || r.category === category),
    );
  }

  async findRoutineById(userId: string, id: string) {
    return this.routines.find((r) => r.userId === userId && r.id === id) ?? null;
  }

  async updateRoutine(userId: string, id: string, patch: Partial<CareRoutineRecord>) {
    const found = this.routines.find((r) => r.userId === userId && r.id === id);
    if (!found) return null;
    Object.assign(found, patch);
    return { ...found };
  }

  async deleteRoutine(userId: string, id: string) {
    const idx = this.routines.findIndex((r) => r.userId === userId && r.id === id);
    if (idx === -1) return false;
    this.routines.splice(idx, 1);
    return true;
  }

  async getDailyCareLog(userId: string, dateKey: string) {
    return this.logs.get(`${userId}:${dateKey}`) ?? null;
  }

  async upsertDailyCareLog(
    userId: string,
    dateKey: string,
    completedSteps: CareCompletedStepRecord[],
  ) {
    const key = `${userId}:${dateKey}`;
    const record: CareDailyLogRecord = {
      id: this.logs.get(key)?.id ?? crypto.randomUUID(),
      userId,
      dateKey,
      completedSteps,
    };
    this.logs.set(key, record);
    return record;
  }

  async getWaterLog(userId: string, dateKey: string) {
    return this.water.get(`${userId}:${dateKey}`) ?? null;
  }

  async upsertWaterLog(
    userId: string,
    dateKey: string,
    data: { targetMl: number; consumedMl: number; entries: WaterEntryRecord[] },
  ) {
    const key = `${userId}:${dateKey}`;
    const record: WaterLogRecord = {
      id: this.water.get(key)?.id ?? crypto.randomUUID(),
      userId,
      dateKey,
      ...data,
    };
    this.water.set(key, record);
    return record;
  }
}

class InMemoryCultureRepo implements CultureRepository {
  private readonly books: BookRecord[] = [];
  private readonly articles: ArticleRecord[] = [];
  private readonly podcasts: PodcastRecord[] = [];

  async createBook(
    userId: string,
    data: Omit<BookRecord, 'id' | 'userId' | 'takeaways' | 'updatedAt'>,
  ) {
    const record: BookRecord = {
      id: crypto.randomUUID(),
      userId,
      ...data,
      takeaways: [],
      updatedAt: new Date(),
    };
    this.books.push(record);
    return record;
  }

  async listBooks(userId: string, status?: BookStatus) {
    return this.books.filter((b) => b.userId === userId && (!status || b.status === status));
  }

  async findBookById(userId: string, id: string) {
    return this.books.find((b) => b.userId === userId && b.id === id) ?? null;
  }

  async updateBook(userId: string, id: string, patch: Partial<BookRecord>) {
    const found = this.books.find((b) => b.userId === userId && b.id === id);
    if (!found) return null;
    Object.assign(found, patch, { updatedAt: new Date() });
    return { ...found };
  }

  async deleteBook(userId: string, id: string) {
    const idx = this.books.findIndex((b) => b.userId === userId && b.id === id);
    if (idx === -1) return false;
    this.books.splice(idx, 1);
    return true;
  }

  async createArticle(userId: string, data: Omit<ArticleRecord, 'id' | 'userId' | 'createdAt'>) {
    const record: ArticleRecord = {
      id: crypto.randomUUID(),
      userId,
      ...data,
      createdAt: new Date(),
    };
    this.articles.push(record);
    return record;
  }

  async listArticles(userId: string, status?: ArticleStatus) {
    return this.articles.filter((a) => a.userId === userId && (!status || a.status === status));
  }

  async findArticleById(userId: string, id: string) {
    return this.articles.find((a) => a.userId === userId && a.id === id) ?? null;
  }

  async updateArticle(userId: string, id: string, patch: Partial<ArticleRecord>) {
    const found = this.articles.find((a) => a.userId === userId && a.id === id);
    if (!found) return null;
    Object.assign(found, patch);
    return { ...found };
  }

  async deleteArticle(userId: string, id: string) {
    const idx = this.articles.findIndex((a) => a.userId === userId && a.id === id);
    if (idx === -1) return false;
    this.articles.splice(idx, 1);
    return true;
  }

  async createPodcast(userId: string, data: Omit<PodcastRecord, 'id' | 'userId' | 'createdAt'>) {
    const record: PodcastRecord = {
      id: crypto.randomUUID(),
      userId,
      ...data,
      createdAt: new Date(),
    };
    this.podcasts.push(record);
    return record;
  }

  async listPodcasts(userId: string, status?: PodcastStatus) {
    return this.podcasts.filter((p) => p.userId === userId && (!status || p.status === status));
  }

  async findPodcastById(userId: string, id: string) {
    return this.podcasts.find((p) => p.userId === userId && p.id === id) ?? null;
  }

  async updatePodcast(userId: string, id: string, patch: Partial<PodcastRecord>) {
    const found = this.podcasts.find((p) => p.userId === userId && p.id === id);
    if (!found) return null;
    Object.assign(found, patch);
    return { ...found };
  }

  async deletePodcast(userId: string, id: string) {
    const idx = this.podcasts.findIndex((p) => p.userId === userId && p.id === id);
    if (idx === -1) return false;
    this.podcasts.splice(idx, 1);
    return true;
  }
}

function setupPillarTestApp() {
  const accessSecret = 'test_access_secret_minimum_32_characters_long';
  const authenticate = createAuthenticateMiddleware(accessSecret);

  const userRepo = new InMemoryUserStubRepo();
  const userAId = 'user-a-id';
  const userBId = 'user-b-id';
  userRepo.seed({
    id: userAId,
    fullName: 'User A',
    email: 'a@routine.dev',
    preferredLanguage: 'en',
    timezone: 'UTC',
    dailyWaterTargetMl: 2500,
    lastLoginAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  userRepo.seed({
    id: userBId,
    fullName: 'User B',
    email: 'b@routine.dev',
    preferredLanguage: 'ar',
    timezone: 'UTC',
    dailyWaterTargetMl: 3000,
    lastLoginAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const tokenA = signAccessToken({ sub: userAId, email: 'a@routine.dev' }, accessSecret, '15m');
  const tokenB = signAccessToken({ sub: userBId, email: 'b@routine.dev' }, accessSecret, '15m');

  const app = createApp({
    webOrigin: 'http://localhost:5173',
    enableRequestLogger: false,
    pillars: {
      health: { healthService: new HealthService(new InMemoryHealthRepo()), authenticate },
      work: { workService: new WorkService(new InMemoryWorkRepo(), userRepo), authenticate },
      spiritual: {
        spiritualService: new SpiritualService(new InMemorySpiritualRepo()),
        authenticate,
      },
      selfCare: {
        selfCareService: new SelfCareService(new InMemorySelfCareRepo(), userRepo),
        authenticate,
      },
      culture: { cultureService: new CultureService(new InMemoryCultureRepo()), authenticate },
    },
  });

  return { app, tokenA, tokenB };
}

describe('5 Life-Pillar APIs & Data Isolation', () => {
  it('blocks unauthenticated requests across all pillar namespaces', async () => {
    const { app } = setupPillarTestApp();
    for (const path of [
      '/api/v1/pillars/health/profile',
      '/api/v1/pillars/work/tasks',
      '/api/v1/pillars/spiritual/adhkar/catalog',
      '/api/v1/pillars/self-care/routines',
      '/api/v1/pillars/culture/books',
    ]) {
      const res = await request(app).get(path);
      expect(res.status).toBe(401);
    }
  });

  it('supports Health metrics, 3+2 meals, monthly weight delta, and workout weekly target', async () => {
    const { app, tokenA, tokenB } = setupPillarTestApp();

    const profileRes = await request(app)
      .put('/api/v1/pillars/health/profile')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        heightCm: 170,
        currentWeightKg: 74,
        targetWeightKg: 66,
      });
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.profile.workoutDaysPerWeek).toBe(3);
    expect(profileRes.body.metrics.idealWeightMinKg).toBe(53.5);
    expect(profileRes.body.metrics.idealWeightMaxKg).toBe(72);

    await request(app)
      .post('/api/v1/pillars/health/weights')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ weightKg: 74.5, dateKey: '2026-11-28' });

    const decWeight = await request(app)
      .post('/api/v1/pillars/health/weights')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ weightKg: 72.5, dateKey: '2026-12-05', note: 'Morning check-in' });
    expect(decWeight.status).toBe(201);

    const progress = await request(app)
      .get('/api/v1/pillars/health/weights?month=2026-12')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(progress.status).toBe(200);
    expect(progress.body.summary).toMatchObject({
      baselineWeightKg: 74.5,
      currentWeightKg: 72.5,
      monthlyDeltaKg: -2,
      trend: 'loss',
    });

    const meals = await request(app)
      .put('/api/v1/pillars/health/meals/2026-12-05')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        breakfast: { plannedItems: ['Oatmeal', 'Berries'], completed: true },
        snack1: { plannedItems: ['Almonds'], completed: true },
      });
    expect(meals.status).toBe(200);
    expect(meals.body.completedSlots).toBe(2);
    expect(meals.body.totalSlots).toBe(5);

    const workout = await request(app)
      .post('/api/v1/pillars/health/workouts')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        dateKey: '2026-12-05',
        title: 'Upper Body Strength',
        workoutType: 'strength',
        durationMinutes: 45,
        completed: true,
        videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      });
    expect(workout.status).toBe(201);
    expect(workout.body.workout.videoUrl).toBe('https://www.youtube.com/watch?v=dQw4w9WgXcQ');

    const badWorkout = await request(app)
      .post('/api/v1/pillars/health/workouts')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        dateKey: '2026-12-05',
        title: 'Bad link workout',
        workoutType: 'cardio',
        durationMinutes: 20,
        videoUrl: 'javascript:alert(1)',
      });
    expect(badWorkout.status).toBe(400);

    const workoutsList = await request(app)
      .get('/api/v1/pillars/health/workouts?month=2026-12&weekOf=2026-12-05')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(workoutsList.body.weeklySummary).toMatchObject({
      targetDaysPerWeek: 3,
      completedDays: 1,
      remainingDays: 2,
    });

    // User B cannot delete User A's workout or weight log.
    const isoDelete = await request(app)
      .delete(`/api/v1/pillars/health/workouts/${workout.body.workout.id}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(isoDelete.status).toBe(404);
  });

  it('supports Work calendar, tasks, appointments, reminders, and user isolation', async () => {
    const { app, tokenA, tokenB } = setupPillarTestApp();

    const task = await request(app)
      .post('/api/v1/pillars/work/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Finalize sprint board',
        dateKey: '2026-12-05',
        dueTime: '11:00',
        priority: 'high',
      });
    expect(task.status).toBe(201);

    await request(app)
      .patch(`/api/v1/pillars/work/tasks/${task.body.task.id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'completed' });

    const now = new Date();
    const soonStart = new Date(now.getTime() + 10 * 60 * 1000);
    const soonEnd = new Date(now.getTime() + 50 * 60 * 1000);
    const dateKey = now.toISOString().slice(0, 10);
    const startTime = soonStart.toISOString().slice(11, 16);
    const endTime = soonEnd.toISOString().slice(11, 16);

    if (endTime > startTime) {
      const appt = await request(app)
        .post('/api/v1/pillars/work/appointments')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          title: 'Architecture Review',
          dateKey,
          startTime,
          endTime,
          reminderMinutesBefore: 30,
          reminderChannel: 'in_app',
        });
      expect(appt.status).toBe(201);

      const due = await request(app)
        .get('/api/v1/pillars/work/reminders/due')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(due.status).toBe(200);
      expect(due.body.reminders).toHaveLength(1);

      const dueB = await request(app)
        .get('/api/v1/pillars/work/reminders/due')
        .set('Authorization', `Bearer ${tokenB}`);
      expect(dueB.body.reminders).toHaveLength(0);
    }

    const calendar = await request(app)
      .get('/api/v1/pillars/work/calendar?month=2026-12')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(calendar.status).toBe(200);
    expect(calendar.body.days.some((d: { dateKey: string }) => d.dateKey === '2026-12-05')).toBe(
      true,
    );

    const isoUpdate = await request(app)
      .patch(`/api/v1/pillars/work/tasks/${task.body.task.id}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ title: 'Tampered' });
    expect(isoUpdate.status).toBe(404);
  });

  it('supports Spiritual Adhkar counters, Quran 3-dimension log, and Ayah reflections', async () => {
    const { app, tokenA, tokenB } = setupPillarTestApp();

    const catalog = await request(app)
      .get('/api/v1/pillars/spiritual/adhkar/catalog')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(catalog.status).toBe(200);
    expect(catalog.body.categories.morning.length).toBeGreaterThan(0);
    expect(catalog.body.categories.evening.length).toBeGreaterThan(0);
    expect(catalog.body.categories.sleep.length).toBeGreaterThan(0);

    // Complete all morning adhkar items.
    for (const item of catalog.body.categories.morning as { id: string }[]) {
      await request(app)
        .patch('/api/v1/pillars/spiritual/adhkar/2026-12-05')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ category: 'morning', dhikrId: item.id, action: 'complete' });
    }

    const dailyAdhkar = await request(app)
      .get('/api/v1/pillars/spiritual/adhkar/2026-12-05')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(dailyAdhkar.body.sections.morning.completed).toBe(true);
    expect(dailyAdhkar.body.completedSections).toBe(1);

    const quran = await request(app)
      .post('/api/v1/pillars/spiritual/quran')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        dateKey: '2026-12-05',
        surahNumber: 18,
        surahName: 'Al-Kahf',
        fromAyah: 1,
        toAyah: 10,
        dimensions: { read: true, memorized: true, understood: false },
      });
    expect(quran.status).toBe(201);

    const reflection = await request(app)
      .post('/api/v1/pillars/spiritual/reflections')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        surahNumber: 94,
        surahName: 'Ash-Sharh',
        ayahNumber: 6,
        reflection: 'Every hardship brings paired ease and calm.',
        isFavorite: true,
      });
    expect(reflection.status).toBe(201);

    const isoReflection = await request(app)
      .delete(`/api/v1/pillars/spiritual/reflections/${reflection.body.reflection.id}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(isoReflection.status).toBe(404);
  });

  it('supports Self-Care modular routines and daily Water intake tracking', async () => {
    const { app, tokenA, tokenB } = setupPillarTestApp();

    const routine = await request(app)
      .post('/api/v1/pillars/self-care/routines')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        category: 'skincare',
        title: 'Evening Barrier Routine',
        frequency: 'daily',
        steps: [
          { title: 'Gentle Cleanser', timeSlot: 'pm', order: 0 },
          { title: 'Ceramide Moisturizer', timeSlot: 'pm', order: 1 },
        ],
      });
    expect(routine.status).toBe(201);
    const stepId = routine.body.routine.steps[0].id;

    const toggled = await request(app)
      .post('/api/v1/pillars/self-care/logs/2026-12-05/toggle')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ routineId: routine.body.routine.id, stepId, completed: true });
    expect(toggled.status).toBe(200);
    expect(toggled.body.completedStepsCount).toBe(1);
    expect(toggled.body.totalStepsCount).toBe(2);
    expect(toggled.body.progressPercent).toBe(50);

    const waterAdd = await request(app)
      .post('/api/v1/pillars/self-care/water/2026-12-05')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ amountMl: 500 });
    expect(waterAdd.status).toBe(200);
    expect(waterAdd.body).toMatchObject({
      targetMl: 2500,
      consumedMl: 500,
      percentage: 20,
    });

    const waterTarget = await request(app)
      .patch('/api/v1/pillars/self-care/water/2026-12-05')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ targetMl: 2000 });
    expect(waterTarget.body.percentage).toBe(25);

    const isoToggle = await request(app)
      .post('/api/v1/pillars/self-care/logs/2026-12-05/toggle')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ routineId: routine.body.routine.id, stepId, completed: true });
    expect(isoToggle.status).toBe(404);
  });

  it('supports Culture books, progress, takeaways, articles wishlist, and podcasts hub', async () => {
    const { app, tokenA, tokenB } = setupPillarTestApp();

    const book = await request(app)
      .post('/api/v1/pillars/culture/books')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Clean Architecture',
        author: 'Robert C. Martin',
        status: 'reading',
        totalPages: 400,
        currentPage: 100,
      });
    expect(book.status).toBe(201);
    expect(book.body.book.progressPercent).toBe(25);

    const takeaway = await request(app)
      .post(`/api/v1/pillars/culture/books/${book.body.book.id}/takeaways`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ content: 'Dependencies point inward toward policies.', pageNumber: 102 });
    expect(takeaway.status).toBe(201);
    expect(takeaway.body.book.takeaways).toHaveLength(1);

    const article = await request(app)
      .post('/api/v1/pillars/culture/articles')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Designing Bilingual RTL Interfaces',
        url: 'https://example.com/rtl',
        status: 'want_to_read',
      });
    expect(article.status).toBe(201);

    const podcast = await request(app)
      .post('/api/v1/pillars/culture/podcasts')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        showName: 'Syntax',
        episodeTitle: 'Modern TypeScript Patterns',
        status: 'to_listen',
        durationMinutes: 42,
      });
    expect(podcast.status).toBe(201);

    const podcastDone = await request(app)
      .patch(`/api/v1/pillars/culture/podcasts/${podcast.body.podcast.id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'completed', takeaways: 'Prefer discriminated unions.' });
    expect(podcastDone.status).toBe(200);
    expect(podcastDone.body.podcast.completedAt).toBeTruthy();

    // User B cannot access or modify User A's books, takeaways, articles, or podcasts.
    expect(
      (
        await request(app)
          .post(`/api/v1/pillars/culture/books/${book.body.book.id}/takeaways`)
          .set('Authorization', `Bearer ${tokenB}`)
          .send({ content: 'Unauthorized note' })
      ).status,
    ).toBe(404);
    expect(
      (
        await request(app)
          .delete(`/api/v1/pillars/culture/articles/${article.body.article.id}`)
          .set('Authorization', `Bearer ${tokenB}`)
      ).status,
    ).toBe(404);
  });
});

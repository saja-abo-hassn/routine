import type {
  AddBookTakeawayInput,
  AdhkarCategory,
  AppointmentStatus,
  ArticleStatus,
  BookStatus,
  CareCategory,
  CreateAppointmentInput,
  CreateArticleInput,
  CreateAyahReflectionInput,
  CreateBookInput,
  CreateCareRoutineInput,
  CreatePodcastInput,
  CreateQuranProgressInput,
  CreateWeightLogInput,
  CreateWorkTaskInput,
  CreateWorkoutLogInput,
  MealSlotKey,
  PodcastStatus,
  ReminderChannel,
  TaskPriority,
  TaskStatus,
  ToggleCareStepInput,
  UpdateAdhkarCounterInput,
  UpdateAppointmentInput,
  UpdateArticleInput,
  UpdateAyahReflectionInput,
  UpdateBookInput,
  UpdateCareRoutineInput,
  UpdatePodcastInput,
  UpdateQuranProgressInput,
  UpdateWorkTaskInput,
  UpdateWorkoutLogInput,
  UpsertDailyMealsInput,
  UpsertHealthProfileInput,
  WorkoutType,
} from '@routine/shared';
import { apiClient } from '../../lib/apiClient';

// --- Health & Fitness ---
export interface HealthProfileResponse {
  profile: {
    id: string;
    heightCm: number;
    currentWeightKg: number;
    targetWeightKg: number;
    workoutDaysPerWeek: number;
    preferredWorkoutTypes: WorkoutType[];
  } | null;
  metrics: {
    idealWeightMinKg: number;
    idealWeightMaxKg: number;
    idealWeightMidKg: number;
    currentBmi: number;
    remainingToTargetKg: number;
  } | null;
}

export interface WeightLogItem {
  id: string;
  weightKg: number;
  dateKey: string;
  monthKey: string;
  note: string | null;
}

export interface WeightProgressResponse {
  entries: WeightLogItem[];
  summary: {
    monthKey: string;
    baselineWeightKg: number | null;
    currentWeightKg: number | null;
    targetWeightKg: number | null;
    monthlyDeltaKg: number;
    trend: 'gain' | 'loss' | 'steady';
    entryCount: number;
  };
}

export interface MealSlotDto {
  plannedItems: string[];
  completed: boolean;
  notes: string | null;
}

export interface DailyMealsResponse {
  dateKey: string;
  meals: Record<MealSlotKey, MealSlotDto>;
  completedSlots: number;
  totalSlots: number;
}

export interface WorkoutItem {
  id: string;
  dateKey: string;
  monthKey: string;
  title: string;
  workoutType: WorkoutType;
  durationMinutes: number;
  completed: boolean;
  notes: string | null;
  videoUrl: string | null;
}

export interface WorkoutsResponse {
  workouts: WorkoutItem[];
  weeklySummary: {
    startDateKey: string;
    endDateKey: string;
    targetDaysPerWeek: number;
    completedDays: number;
    remainingDays: number;
    preferredWorkoutTypes: WorkoutType[];
  };
}

export const healthApi = {
  getProfile: async () => (await apiClient.get<HealthProfileResponse>('/api/v1/pillars/health/profile')).data,
  upsertProfile: async (payload: UpsertHealthProfileInput) =>
    (await apiClient.put<HealthProfileResponse>('/api/v1/pillars/health/profile', payload)).data,
  getWeights: async (month: string) =>
    (await apiClient.get<WeightProgressResponse>('/api/v1/pillars/health/weights', { params: { month } })).data,
  logWeight: async (payload: CreateWeightLogInput) =>
    (await apiClient.post<{ entry: WeightLogItem }>('/api/v1/pillars/health/weights', payload)).data,
  deleteWeight: async (id: string) => apiClient.delete(`/api/v1/pillars/health/weights/${id}`),
  getMeals: async (dateKey: string) =>
    (await apiClient.get<DailyMealsResponse>(`/api/v1/pillars/health/meals/${dateKey}`)).data,
  upsertMeals: async (dateKey: string, payload: UpsertDailyMealsInput) =>
    (await apiClient.put<DailyMealsResponse>(`/api/v1/pillars/health/meals/${dateKey}`, payload)).data,
  listWorkouts: async (month: string, weekOf: string) =>
    (
      await apiClient.get<WorkoutsResponse>('/api/v1/pillars/health/workouts', {
        params: { month, weekOf },
      })
    ).data,
  createWorkout: async (payload: CreateWorkoutLogInput) =>
    (await apiClient.post<{ workout: WorkoutItem }>('/api/v1/pillars/health/workouts', payload)).data,
  updateWorkout: async (id: string, payload: UpdateWorkoutLogInput) =>
    (await apiClient.patch<{ workout: WorkoutItem }>(`/api/v1/pillars/health/workouts/${id}`, payload)).data,
  deleteWorkout: async (id: string) => apiClient.delete(`/api/v1/pillars/health/workouts/${id}`),
};

// --- Work & Focus ---
export interface WorkTaskItem {
  id: string;
  title: string;
  description: string | null;
  dateKey: string;
  dueTime: string | null;
  priority: TaskPriority;
  status: TaskStatus;
}

export interface WorkAppointmentItem {
  id: string;
  title: string;
  dateKey: string;
  startTime: string;
  endTime: string;
  locationOrLink: string | null;
  notes: string | null;
  reminderMinutesBefore: number;
  reminderChannel: ReminderChannel;
  reminderAcknowledged: boolean;
  status: AppointmentStatus;
}

export interface WorkCalendarResponse {
  monthKey: string;
  days: {
    dateKey: string;
    totalTasks: number;
    completedTasks: number;
    appointmentsCount: number;
  }[];
}

export const workApi = {
  getCalendar: async (month: string) =>
    (await apiClient.get<WorkCalendarResponse>('/api/v1/pillars/work/calendar', { params: { month } })).data,
  listTasks: async (date: string) =>
    (await apiClient.get<{ tasks: WorkTaskItem[] }>('/api/v1/pillars/work/tasks', { params: { date } })).data.tasks,
  createTask: async (payload: CreateWorkTaskInput) =>
    (await apiClient.post<{ task: WorkTaskItem }>('/api/v1/pillars/work/tasks', payload)).data.task,
  updateTask: async (id: string, payload: UpdateWorkTaskInput) =>
    (await apiClient.patch<{ task: WorkTaskItem }>(`/api/v1/pillars/work/tasks/${id}`, payload)).data.task,
  deleteTask: async (id: string) => apiClient.delete(`/api/v1/pillars/work/tasks/${id}`),
  listAppointments: async (date: string) =>
    (
      await apiClient.get<{ appointments: WorkAppointmentItem[] }>('/api/v1/pillars/work/appointments', {
        params: { date },
      })
    ).data.appointments,
  createAppointment: async (payload: CreateAppointmentInput) =>
    (await apiClient.post<{ appointment: WorkAppointmentItem }>('/api/v1/pillars/work/appointments', payload)).data
      .appointment,
  updateAppointment: async (id: string, payload: UpdateAppointmentInput) =>
    (
      await apiClient.patch<{ appointment: WorkAppointmentItem }>(
        `/api/v1/pillars/work/appointments/${id}`,
        payload,
      )
    ).data.appointment,
  deleteAppointment: async (id: string) => apiClient.delete(`/api/v1/pillars/work/appointments/${id}`),
  getDueReminders: async () =>
    (await apiClient.get<{ reminders: WorkAppointmentItem[] }>('/api/v1/pillars/work/reminders/due')).data.reminders,
};

// --- Spiritual Space ---
export interface AdhkarCatalogItemDto {
  id: string;
  category: AdhkarCategory;
  hisnId?: number;
  titleAr: string;
  titleEn: string;
  arabicText: string;
  englishTranslation: string;
  targetCount: number;
  sourceAr: string;
  sourceEn: string;
  virtueAr?: string;
  virtueEn?: string;
}

export interface AdhkarSectionState {
  completed: boolean;
  counters: { dhikrId: string; currentCount: number; targetCount: number }[];
}

export interface DailyAdhkarResponse {
  dateKey: string;
  sections: Record<AdhkarCategory, AdhkarSectionState>;
  completedSections: number;
  totalSections: number;
}

export interface QuranEntryDto {
  id: string;
  dateKey: string;
  surahNumber: number;
  surahName: string;
  fromAyah: number;
  toAyah: number;
  dimensions: { read: boolean; memorized: boolean; understood: boolean };
  notes: string | null;
  completed?: boolean;
}

export interface AyahReflectionDto {
  id: string;
  surahNumber: number | null;
  surahName: string;
  ayahNumber: number;
  ayahText: string | null;
  reflection: string;
  tags: string[];
  isFavorite: boolean;
  createdAt: string;
}

export const spiritualApi = {
  getCatalog: async () =>
    (
      await apiClient.get<{ categories: Record<AdhkarCategory, AdhkarCatalogItemDto[]> }>(
        '/api/v1/pillars/spiritual/adhkar/catalog',
      )
    ).data.categories,
  getDailyAdhkar: async (dateKey: string) =>
    (await apiClient.get<DailyAdhkarResponse>(`/api/v1/pillars/spiritual/adhkar/${dateKey}`)).data,
  updateAdhkarCounter: async (dateKey: string, payload: UpdateAdhkarCounterInput) =>
    (await apiClient.patch<DailyAdhkarResponse>(`/api/v1/pillars/spiritual/adhkar/${dateKey}`, payload)).data,
  listQuran: async (dimension?: 'read' | 'memorized' | 'understood') =>
    (
      await apiClient.get<{
        entries: QuranEntryDto[];
        summary: { readCount: number; memorizedCount: number; understoodCount: number };
      }>('/api/v1/pillars/spiritual/quran', { params: dimension ? { dimension } : undefined })
    ).data,
  createQuran: async (payload: CreateQuranProgressInput) =>
    (await apiClient.post<{ entry: QuranEntryDto }>('/api/v1/pillars/spiritual/quran', payload)).data.entry,
  updateQuran: async (id: string, payload: UpdateQuranProgressInput) =>
    (await apiClient.patch<{ entry: QuranEntryDto }>(`/api/v1/pillars/spiritual/quran/${id}`, payload)).data.entry,
  deleteQuran: async (id: string) => apiClient.delete(`/api/v1/pillars/spiritual/quran/${id}`),
  listReflections: async (favoriteOnly = false) =>
    (
      await apiClient.get<{ reflections: AyahReflectionDto[] }>(
        '/api/v1/pillars/spiritual/reflections',
        { params: favoriteOnly ? { favorite: 'true' } : undefined },
      )
    ).data.reflections,
  createReflection: async (payload: CreateAyahReflectionInput) =>
    (
      await apiClient.post<{ reflection: AyahReflectionDto }>(
        '/api/v1/pillars/spiritual/reflections',
        payload,
      )
    ).data.reflection,
  updateReflection: async (id: string, payload: UpdateAyahReflectionInput) =>
    (
      await apiClient.patch<{ reflection: AyahReflectionDto }>(
        `/api/v1/pillars/spiritual/reflections/${id}`,
        payload,
      )
    ).data.reflection,
  deleteReflection: async (id: string) =>
    apiClient.delete(`/api/v1/pillars/spiritual/reflections/${id}`),
};

// --- Self-Care ---
export interface CareStepDto {
  id: string;
  title: string;
  timeSlot: 'am' | 'pm' | 'any';
  order: number;
  completed?: boolean;
}

export interface CareRoutineDto {
  id: string;
  category: CareCategory;
  title: string;
  frequency: 'daily' | 'weekly';
  daysOfWeek: number[];
  steps: CareStepDto[];
  isActive: boolean;
}

export interface CareDailyStatusResponse {
  dateKey: string;
  routines: CareRoutineDto[];
  completedStepsCount: number;
  totalStepsCount: number;
  progressPercent: number;
}

export interface WaterResponse {
  dateKey: string;
  targetMl: number;
  consumedMl: number;
  remainingMl: number;
  percentage: number;
  entries: { id: string; amountMl: number; loggedAt: string }[];
}

export const selfCareApi = {
  listRoutines: async (category?: CareCategory) =>
    (
      await apiClient.get<{ routines: CareRoutineDto[] }>('/api/v1/pillars/self-care/routines', {
        params: category ? { category } : undefined,
      })
    ).data.routines,
  createRoutine: async (payload: CreateCareRoutineInput) =>
    (await apiClient.post<{ routine: CareRoutineDto }>('/api/v1/pillars/self-care/routines', payload)).data
      .routine,
  updateRoutine: async (id: string, payload: UpdateCareRoutineInput) =>
    (await apiClient.patch<{ routine: CareRoutineDto }>(`/api/v1/pillars/self-care/routines/${id}`, payload))
      .data.routine,
  deleteRoutine: async (id: string) => apiClient.delete(`/api/v1/pillars/self-care/routines/${id}`),
  getDailyLogs: async (dateKey: string) =>
    (await apiClient.get<CareDailyStatusResponse>(`/api/v1/pillars/self-care/logs/${dateKey}`)).data,
  toggleStep: async (dateKey: string, payload: ToggleCareStepInput) =>
    (await apiClient.post<CareDailyStatusResponse>(`/api/v1/pillars/self-care/logs/${dateKey}/toggle`, payload))
      .data,
  getWater: async (dateKey: string) =>
    (await apiClient.get<WaterResponse>(`/api/v1/pillars/self-care/water/${dateKey}`)).data,
  logWater: async (dateKey: string, amountMl: number) =>
    (await apiClient.post<WaterResponse>(`/api/v1/pillars/self-care/water/${dateKey}`, { amountMl })).data,
  updateWater: async (dateKey: string, payload: { targetMl?: number; action?: 'undo' }) =>
    (await apiClient.patch<WaterResponse>(`/api/v1/pillars/self-care/water/${dateKey}`, payload)).data,
};

// --- Culture & Growth ---
export interface BookDto {
  id: string;
  title: string;
  author: string;
  status: BookStatus;
  totalPages: number;
  currentPage: number;
  progressPercent: number;
  category: string | null;
  takeaways: { id: string; content: string; pageNumber: number | null; createdAt: string }[];
}

export interface ArticleDto {
  id: string;
  title: string;
  url: string | null;
  source: string | null;
  status: ArticleStatus;
  notes: string | null;
}

export interface PodcastDto {
  id: string;
  showName: string;
  episodeTitle: string;
  episodeUrl: string | null;
  status: PodcastStatus;
  durationMinutes: number | null;
  takeaways: string | null;
}

export const cultureApi = {
  listBooks: async (status?: BookStatus) =>
    (
      await apiClient.get<{ books: BookDto[] }>('/api/v1/pillars/culture/books', {
        params: status ? { status } : undefined,
      })
    ).data.books,
  createBook: async (payload: CreateBookInput) =>
    (await apiClient.post<{ book: BookDto }>('/api/v1/pillars/culture/books', payload)).data.book,
  updateBook: async (id: string, payload: UpdateBookInput) =>
    (await apiClient.patch<{ book: BookDto }>(`/api/v1/pillars/culture/books/${id}`, payload)).data.book,
  deleteBook: async (id: string) => apiClient.delete(`/api/v1/pillars/culture/books/${id}`),
  addTakeaway: async (bookId: string, payload: AddBookTakeawayInput) =>
    (await apiClient.post<{ book: BookDto }>(`/api/v1/pillars/culture/books/${bookId}/takeaways`, payload))
      .data.book,
  deleteTakeaway: async (bookId: string, takeawayId: string) =>
    (await apiClient.delete<{ book: BookDto }>(`/api/v1/pillars/culture/books/${bookId}/takeaways/${takeawayId}`))
      .data.book,
  listArticles: async (status?: ArticleStatus) =>
    (
      await apiClient.get<{ articles: ArticleDto[] }>('/api/v1/pillars/culture/articles', {
        params: status ? { status } : undefined,
      })
    ).data.articles,
  createArticle: async (payload: CreateArticleInput) =>
    (await apiClient.post<{ article: ArticleDto }>('/api/v1/pillars/culture/articles', payload)).data.article,
  updateArticle: async (id: string, payload: UpdateArticleInput) =>
    (await apiClient.patch<{ article: ArticleDto }>(`/api/v1/pillars/culture/articles/${id}`, payload)).data
      .article,
  deleteArticle: async (id: string) => apiClient.delete(`/api/v1/pillars/culture/articles/${id}`),
  listPodcasts: async (status?: PodcastStatus) =>
    (
      await apiClient.get<{ podcasts: PodcastDto[] }>('/api/v1/pillars/culture/podcasts', {
        params: status ? { status } : undefined,
      })
    ).data.podcasts,
  createPodcast: async (payload: CreatePodcastInput) =>
    (await apiClient.post<{ podcast: PodcastDto }>('/api/v1/pillars/culture/podcasts', payload)).data.podcast,
  updatePodcast: async (id: string, payload: UpdatePodcastInput) =>
    (await apiClient.patch<{ podcast: PodcastDto }>(`/api/v1/pillars/culture/podcasts/${id}`, payload)).data
      .podcast,
  deletePodcast: async (id: string) => apiClient.delete(`/api/v1/pillars/culture/podcasts/${id}`),
};

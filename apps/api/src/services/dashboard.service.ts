import type { UserRepository } from '../repositories/auth.repository.js';
import { sumMonthPillarCredits } from '../repositories/routine.repository.js';
import type { CultureService } from './culture.service.js';
import type { HealthService } from './health.service.js';
import type { RoutineService } from './routine.service.js';
import type { SelfCareService } from './self-care.service.js';
import type { SpiritualService } from './spiritual.service.js';
import type { StreakService } from './streak.service.js';
import type { WorkService } from './work.service.js';
import { getMonthKeyFromDateKey, getTodayDateKey } from '../utils/date-key.js';

export interface DashboardDependencies {
  userRepo: Pick<UserRepository, 'findById'>;
  healthService: HealthService;
  workService: WorkService;
  spiritualService: SpiritualService;
  selfCareService: SelfCareService;
  cultureService: CultureService;
  routineService: RoutineService;
  streakService: StreakService;
}

export class DashboardService {
  constructor(private readonly deps: DashboardDependencies) {}

  async getSummary(userId: string, requestedDateKey?: string, now = new Date()) {
    const user = await this.deps.userRepo.findById(userId);
    const timezone = user?.timezone ?? 'UTC';
    const dateKey = requestedDateKey ?? getTodayDateKey(timezone, now);
    const monthKey = getMonthKeyFromDateKey(dateKey);

    const routine = await this.deps.routineService.getRoutineByDate(userId, dateKey, now);

    const [
      streak,
      healthProfile,
      healthMeals,
      healthWorkouts,
      healthWeights,
      workTasks,
      workAppointments,
      dueReminders,
      adhkar,
      quran,
      reflections,
      selfCareDaily,
      water,
      books,
      articles,
      podcasts,
    ] = await Promise.all([
      this.deps.streakService.getMonth(userId, monthKey, now),
      this.deps.healthService.getProfile(userId),
      this.deps.healthService.getDailyMeals(userId, dateKey),
      this.deps.healthService.listWorkouts(userId, monthKey, dateKey),
      this.deps.healthService.getWeightProgress(userId, monthKey),
      this.deps.workService.listTasks(userId, { dateKey }),
      this.deps.workService.listAppointments(userId, { dateKey }),
      this.deps.workService.getDueReminders(userId, now),
      this.deps.spiritualService.getDailyAdhkar(userId, dateKey),
      this.deps.spiritualService.listQuranProgress(userId, { dateKey }),
      this.deps.spiritualService.listReflections(userId, {}),
      this.deps.selfCareService.getDailyCareStatus(userId, dateKey),
      this.deps.selfCareService.getWaterLog(userId, dateKey),
      this.deps.cultureService.listBooks(userId),
      this.deps.cultureService.listArticles(userId),
      this.deps.cultureService.listPodcasts(userId),
    ]);

    const monthlyPillarCredits = sumMonthPillarCredits(streak);
    const completedWorkTasks = workTasks.filter((t) => t.status === 'completed').length;
    const readingBooks = books.filter((b) => b.status === 'reading');
    const avgBookProgress =
      readingBooks.length > 0
        ? Math.round(
            readingBooks.reduce((sum, b) => sum + b.progressPercent, 0) / readingBooks.length,
          )
        : 0;

    return {
      dateKey,
      monthKey,
      routine,
      streak,
      dueReminders,
      pillars: {
        health: {
          mealsCompleted: healthMeals.completedSlots,
          mealsTotal: healthMeals.totalSlots,
          weeklyWorkoutsCompleted: healthWorkouts.weeklySummary.completedDays,
          weeklyWorkoutsTarget: healthWorkouts.weeklySummary.targetDaysPerWeek,
          currentWeightKg: healthProfile.profile?.currentWeightKg ?? healthWeights.summary.currentWeightKg,
          targetWeightKg: healthProfile.profile?.targetWeightKg ?? null,
          monthlyWeightDeltaKg: healthWeights.summary.monthlyDeltaKg,
          routineCreditsThisMonth: monthlyPillarCredits.health,
        },
        work: {
          tasksCompletedToday: completedWorkTasks,
          tasksTotalToday: workTasks.length,
          appointmentsToday: workAppointments.filter((a) => a.status !== 'cancelled').length,
          dueRemindersCount: dueReminders.length,
          routineCreditsThisMonth: monthlyPillarCredits.work,
        },
        spiritual: {
          adhkarCompletedSections: adhkar.completedSections,
          adhkarTotalSections: adhkar.totalSections,
          quranEntriesToday: quran.entries.length,
          reflectionsCount: reflections.length,
          routineCreditsThisMonth: monthlyPillarCredits.spiritual,
        },
        self_care: {
          careStepsCompleted: selfCareDaily.completedStepsCount,
          careStepsTotal: selfCareDaily.totalStepsCount,
          careProgressPercent: selfCareDaily.progressPercent,
          waterConsumedMl: water.consumedMl,
          waterTargetMl: water.targetMl,
          waterPercent: water.percentage,
          routineCreditsThisMonth: monthlyPillarCredits.self_care,
        },
        culture: {
          currentlyReadingCount: readingBooks.length,
          averageReadingPercent: avgBookProgress,
          wantToReadCount:
            books.filter((b) => b.status === 'want_to_read').length +
            articles.filter((a) => a.status === 'want_to_read').length,
          podcastsToListenCount: podcasts.filter((p) => p.status === 'to_listen').length,
          podcastsCompletedCount: podcasts.filter((p) => p.status === 'completed').length,
          routineCreditsThisMonth: monthlyPillarCredits.culture,
        },
      },
    };
  }
}

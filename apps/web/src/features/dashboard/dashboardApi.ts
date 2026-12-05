import type { LinkedAction, LinkedPillar, PillarKey } from '@routine/shared';
import { apiClient } from '../../lib/apiClient';

export interface RoutineBlockDto {
  id: string;
  startTime: string;
  endTime: string;
  title: string;
  notes: string | null;
  linkedPillar: LinkedPillar;
  linkedAction: LinkedAction;
  linkedEntityId: string | null;
  isCompleted: boolean;
  completedAt: string | null;
  pillarCredited: boolean;
}

export interface DailyRoutineDto {
  id: string;
  dateKey: string;
  monthKey: string;
  blocks: RoutineBlockDto[];
  completedBlocks: number;
  totalBlocks: number;
  completionPercent: number;
}

export interface StreakDayDto {
  day: number;
  dateKey: string;
  completedCount: number;
  totalCount: number;
  isLit: boolean;
  litAt: string | null;
  pillarCredits: Record<PillarKey, number>;
}

export interface MonthlyStreakDto {
  id: string;
  monthKey: string;
  daysInMonth: number;
  isArchived: boolean;
  days: StreakDayDto[];
  currentChainLength: number;
  longestChainInMonth: number;
  totalLitDays: number;
}

export interface WorkAppointmentSummaryDto {
  id: string;
  title: string;
  dateKey: string;
  startTime: string;
  endTime: string;
  locationOrLink: string | null;
}

export interface DashboardSummaryDto {
  dateKey: string;
  monthKey: string;
  routine: DailyRoutineDto;
  streak: MonthlyStreakDto;
  dueReminders: WorkAppointmentSummaryDto[];
  pillars: {
    health: {
      mealsCompleted: number;
      mealsTotal: number;
      weeklyWorkoutsCompleted: number;
      weeklyWorkoutsTarget: number;
      currentWeightKg: number | null;
      targetWeightKg: number | null;
      monthlyWeightDeltaKg: number;
      routineCreditsThisMonth: number;
    };
    work: {
      tasksCompletedToday: number;
      tasksTotalToday: number;
      appointmentsToday: number;
      dueRemindersCount: number;
      routineCreditsThisMonth: number;
    };
    spiritual: {
      adhkarCompletedSections: number;
      adhkarTotalSections: number;
      quranEntriesToday: number;
      reflectionsCount: number;
      routineCreditsThisMonth: number;
    };
    self_care: {
      careStepsCompleted: number;
      careStepsTotal: number;
      careProgressPercent: number;
      waterConsumedMl: number;
      waterTargetMl: number;
      waterPercent: number;
      routineCreditsThisMonth: number;
    };
    culture: {
      currentlyReadingCount: number;
      averageReadingPercent: number;
      wantToReadCount: number;
      podcastsToListenCount: number;
      podcastsCompletedCount: number;
      routineCreditsThisMonth: number;
    };
  };
}

export async function fetchDashboardSummaryApi(dateKey: string): Promise<DashboardSummaryDto> {
  const { data } = await apiClient.get<DashboardSummaryDto>('/api/v1/dashboard/summary', {
    params: { date: dateKey },
  });
  return data;
}

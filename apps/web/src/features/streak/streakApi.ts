import type { PillarKey } from '@routine/shared';
import { apiClient } from '../../lib/apiClient';
import type { MonthlyStreakDto } from '../dashboard/dashboardApi';

export interface StreakMonthSummaryItem {
  monthKey: string;
  daysInMonth: number;
  isArchived: boolean;
  totalLitDays: number;
  currentChainLength: number;
  longestChainInMonth: number;
  pillarTotals: Record<PillarKey, number>;
}

export const streakApi = {
  listMonths: async () =>
    (await apiClient.get<{ months: StreakMonthSummaryItem[] }>('/api/v1/streaks/months')).data
      .months,

  getMonth: async (monthKey: string) =>
    (await apiClient.get<{ streak: MonthlyStreakDto }>(`/api/v1/streaks/${monthKey}`)).data
      .streak,
};

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { i18n, setLanguage } from '../../i18n/index';
import { useAuthStore } from '../../stores/authStore';
import * as routineApiModule from '../routine/routineApi';
import * as streakApiModule from '../streak/streakApi';
import * as dashboardApi from './dashboardApi';
import { DashboardPage } from './DashboardPage';

const mockSummary: dashboardApi.DashboardSummaryDto = {
  dateKey: '2026-12-05',
  monthKey: '2026-12',
  routine: {
    id: 'r1',
    dateKey: '2026-12-05',
    monthKey: '2026-12',
    blocks: [],
    completedBlocks: 2,
    totalBlocks: 4,
    completionPercent: 50,
  },
  streak: {
    id: 's1',
    monthKey: '2026-12',
    daysInMonth: 31,
    isArchived: false,
    days: [],
    currentChainLength: 4,
    longestChainInMonth: 4,
    totalLitDays: 4,
  },
  dueReminders: [
    {
      id: 'appt-1',
      title: 'Product Sync',
      dateKey: '2026-12-05',
      startTime: '14:00',
      endTime: '14:30',
      locationOrLink: null,
    },
  ],
  pillars: {
    health: {
      mealsCompleted: 3,
      mealsTotal: 5,
      weeklyWorkoutsCompleted: 2,
      weeklyWorkoutsTarget: 3,
      currentWeightKg: 65,
      targetWeightKg: 62,
      monthlyWeightDeltaKg: -1.5,
      routineCreditsThisMonth: 2,
    },
    work: {
      tasksCompletedToday: 4,
      tasksTotalToday: 5,
      appointmentsToday: 1,
      dueRemindersCount: 1,
      routineCreditsThisMonth: 1,
    },
    spiritual: {
      adhkarCompletedSections: 2,
      adhkarTotalSections: 3,
      quranEntriesToday: 1,
      reflectionsCount: 3,
      routineCreditsThisMonth: 0,
    },
    self_care: {
      careStepsCompleted: 3,
      careStepsTotal: 4,
      careProgressPercent: 75,
      waterConsumedMl: 1500,
      waterTargetMl: 2500,
      waterPercent: 60,
      routineCreditsThisMonth: 1,
    },
    culture: {
      currentlyReadingCount: 1,
      averageReadingPercent: 45,
      wantToReadCount: 4,
      podcastsToListenCount: 2,
      podcastsCompletedCount: 3,
      routineCreditsThisMonth: 0,
    },
  },
};

function stubDashboardApis() {
  vi.spyOn(dashboardApi, 'fetchDashboardSummaryApi').mockResolvedValue(mockSummary);
  vi.spyOn(routineApiModule.routineApi, 'getToday').mockResolvedValue({
    routine: mockSummary.routine,
    streak: mockSummary.streak,
  });
  vi.spyOn(streakApiModule.streakApi, 'listMonths').mockResolvedValue([
    {
      monthKey: '2026-12',
      daysInMonth: 31,
      isArchived: false,
      totalLitDays: 4,
      currentChainLength: 4,
      longestChainInMonth: 4,
      pillarTotals: { health: 2, work: 1, spiritual: 0, self_care: 1, culture: 0 },
    },
  ]);
  vi.spyOn(streakApiModule.streakApi, 'getMonth').mockResolvedValue(mockSummary.streak);
}

function renderDashboard() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </I18nextProvider>
    </QueryClientProvider>,
  );
}

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  useAuthStore.getState().clearSession();
  await setLanguage('en');
});

describe('DashboardPage', () => {
  it('renders English animated header, due reminders, 5 live pillar cards, routine, and streak chain', async () => {
    stubDashboardApis();
    useAuthStore.getState().setSession(
      {
        id: 'u1',
        fullName: 'Saja Hasan',
        email: 'saja@routine.dev',
        preferredLanguage: 'en',
        timezone: 'UTC',
        dailyWaterTargetMl: 2500,
        createdAt: new Date().toISOString(),
        lastLoginAt: null,
      },
      'jwt',
    );

    await setLanguage('en');
    renderDashboard();

    expect(
      screen.getByText("Let's start building your personal goals and daily routine"),
    ).toBeInTheDocument();
    expect(await screen.findByText('Product Sync')).toBeInTheDocument();
    expect(screen.getByText('3/5')).toBeInTheDocument();
    expect(screen.getByText('60%')).toBeInTheDocument();
    expect(screen.getByText('Completed 5 of 8 meals & workouts')).toBeInTheDocument();
    expect(screen.getAllByText('View Details')).toHaveLength(5);
    expect(screen.getByRole('progressbar', { name: 'Health & Fitness' })).toHaveAttribute(
      'aria-valuenow',
      '63',
    );
    expect(screen.getByRole('progressbar', { name: 'Work & Focus' })).toHaveAttribute(
      'aria-valuenow',
      '80',
    );
    expect(screen.getByRole('progressbar', { name: 'Self-Care' })).toHaveAttribute(
      'aria-valuenow',
      '68',
    );
    expect(screen.getByText('Daily Routine & Hourly Planner')).toBeInTheDocument();
    expect(screen.getByText('Monthly Streak & Activity Chain')).toBeInTheDocument();

    for (const href of ['/health', '/work', '/spiritual', '/self-care', '/culture']) {
      const link = screen
        .getAllByRole('link')
        .find((el) => el.getAttribute('href') === href);
      expect(link).toBeTruthy();
    }
  });

  it('renders the exact Arabic dashboard welcome header in RTL mode', async () => {
    stubDashboardApis();
    await setLanguage('ar');
    renderDashboard();

    expect(
      screen.getByText('يلا نبدأ عمل أهداف وروتين يومي خاص بك'),
    ).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'الصحة واللياقة' })).toBeInTheDocument();
    expect(await screen.findByText('أنهيت 5 من أصل 8 وجبات وتمارين')).toBeInTheDocument();
    expect(screen.getAllByText('عرض التفاصيل')).toHaveLength(5);
    expect(screen.getByRole('heading', { name: 'الجانب الديني والروحي' })).toBeInTheDocument();
    expect(screen.getByText('الروتين اليومي والمخطط الساعي')).toBeInTheDocument();
    expect(screen.getByText('السلسلة الشهرية وسجل الالتزام')).toBeInTheDocument();
  });
});

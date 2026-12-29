import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { i18n, setLanguage } from '../../i18n/index';
import type { DailyRoutineDto, MonthlyStreakDto } from '../dashboard/dashboardApi';
import { MonthlyStreakChain } from '../streak/MonthlyStreakChain';
import { streakApi } from '../streak/streakApi';
import { DailyRoutineSection } from './DailyRoutineSection';
import { RoutinePage } from './RoutinePage';
import { routineApi } from './routineApi';

function renderWithQuery(node: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>{node}</MemoryRouter>
      </I18nextProvider>
    </QueryClientProvider>,
  );
}

const sampleStreakDec: MonthlyStreakDto = {
  id: 's-dec',
  monthKey: '2026-12',
  daysInMonth: 31,
  isArchived: false,
  currentChainLength: 3,
  longestChainInMonth: 3,
  totalLitDays: 3,
  days: Array.from({ length: 31 }, (_, i) => ({
    day: i + 1,
    dateKey: `2026-12-${String(i + 1).padStart(2, '0')}`,
    completedCount: i < 3 ? 2 : 0,
    totalCount: i < 3 ? 2 : 0,
    isLit: i < 3,
    litAt: i < 3 ? '2026-12-01T10:00:00.000Z' : null,
    pillarCredits:
      i === 0
        ? { health: 2, work: 1, spiritual: 0, self_care: 0, culture: 0 }
        : { health: 0, work: 0, spiritual: 0, self_care: 0, culture: 0 },
  })),
};

const sampleStreakNov: MonthlyStreakDto = {
  id: 's-nov',
  monthKey: '2026-11',
  daysInMonth: 30,
  isArchived: true,
  currentChainLength: 0,
  longestChainInMonth: 5,
  totalLitDays: 5,
  days: Array.from({ length: 30 }, (_, i) => ({
    day: i + 1,
    dateKey: `2026-11-${String(i + 1).padStart(2, '0')}`,
    completedCount: i < 5 ? 1 : 0,
    totalCount: i < 5 ? 1 : 0,
    isLit: i < 5,
    litAt: null,
    pillarCredits: { health: 0, work: 0, spiritual: 0, self_care: 0, culture: 0 },
  })),
};

const sampleRoutine: DailyRoutineDto = {
  id: 'r1',
  dateKey: '2026-12-05',
  monthKey: '2026-12',
  completedBlocks: 0,
  totalBlocks: 1,
  completionPercent: 0,
  blocks: [
    {
      id: 'blk-1',
      startTime: '07:00',
      endTime: '08:00',
      title: 'Morning Walk',
      notes: null,
      linkedPillar: 'health',
      linkedAction: 'workout',
      linkedEntityId: null,
      isCompleted: false,
      completedAt: null,
      pillarCredited: false,
    },
  ],
};

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await setLanguage('en');
});

describe('DailyRoutineSection & MonthlyStreakChain', () => {
  it('adds a pillar-linked block, toggles completion with credit feedback, and saves template', async () => {
    const user = userEvent.setup();
    vi.spyOn(routineApi, 'getToday').mockResolvedValue({
      routine: sampleRoutine,
      streak: sampleStreakDec,
    });
    const addSpy = vi.spyOn(routineApi, 'addBlock').mockResolvedValue({
      routine: sampleRoutine,
      streak: sampleStreakDec,
    });
    const toggleSpy = vi.spyOn(routineApi, 'toggleBlock').mockResolvedValue({
      routine: {
        ...sampleRoutine,
        completedBlocks: 1,
        completionPercent: 100,
        blocks: [{ ...sampleRoutine.blocks[0]!, isCompleted: true, pillarCredited: true }],
      },
      streak: sampleStreakDec,
      pillarCreditedNow: true,
      creditedPillar: 'health',
    });
    const templateSpy = vi.spyOn(routineApi, 'upsertTemplate').mockResolvedValue({
      id: 'tpl-1',
      blocks: [],
    });

    renderWithQuery(<DailyRoutineSection />);

    expect(await screen.findByText('Morning Walk')).toBeInTheDocument();
    expect(screen.getByText('Health & Fitness')).toBeInTheDocument();

    // Open Add modal and submit a new Work block
    await user.click(screen.getByRole('button', { name: /Add Time-Block/i }));
    await user.type(screen.getByLabelText('Activity Title'), 'Sprint Focus');
    await user.click(screen.getByRole('button', { name: 'Work & Focus' }));
    await user.click(screen.getByRole('button', { name: 'Save Block' }));

    await waitFor(() =>
      expect(addSpy).toHaveBeenCalledWith(
        '2026-12-05',
        expect.objectContaining({
          title: 'Sprint Focus',
          linkedPillar: 'work',
          linkedAction: 'task',
        }),
      ),
    );

    // Toggle block completion -> shows smart pillar credit banner
    await user.click(screen.getByRole('button', { name: 'Morning Walk' }));
    expect(await screen.findByText('Credited to Health & Fitness!')).toBeInTheDocument();
    expect(toggleSpy).toHaveBeenCalledWith('2026-12-05', 'blk-1', true);

    // Save as daily template
    await user.click(screen.getByRole('button', { name: /Save as Daily Template/i }));
    expect(await screen.findByText(/Daily template updated/i)).toBeInTheDocument();
    expect(templateSpy).toHaveBeenCalledTimes(1);
  });

  it('renders MonthlyStreakChain gradient nodes, milestone badge, pillar growth credits, and archived months', async () => {
    const user = userEvent.setup();
    vi.spyOn(streakApi, 'listMonths').mockResolvedValue([
      {
        monthKey: '2026-12',
        daysInMonth: 31,
        isArchived: false,
        totalLitDays: 3,
        currentChainLength: 3,
        longestChainInMonth: 3,
        pillarTotals: { health: 2, work: 1, spiritual: 0, self_care: 0, culture: 0 },
      },
      {
        monthKey: '2026-11',
        daysInMonth: 30,
        isArchived: true,
        totalLitDays: 5,
        currentChainLength: 0,
        longestChainInMonth: 5,
        pillarTotals: { health: 0, work: 0, spiritual: 0, self_care: 0, culture: 0 },
      },
    ]);
    vi.spyOn(streakApi, 'getMonth').mockImplementation(async (monthKey) =>
      monthKey === '2026-11' ? sampleStreakNov : sampleStreakDec,
    );

    renderWithQuery(<MonthlyStreakChain initialStreak={sampleStreakDec} />);

    expect(await screen.findByText('Milestone: 3-day chain!')).toBeInTheDocument();
    expect(screen.getByText('Active Month')).toBeInTheDocument();
    expect(screen.getByText('3 / 31')).toBeInTheDocument();

    const listItems = screen.getAllByRole('listitem');
    expect(listItems).toHaveLength(31);
    expect(listItems[0]).toHaveClass('brand-gradient-bg');
    expect(listItems[10]).not.toHaveClass('brand-gradient-bg');

    // Switch to archived November 2026 once months list finishes loading
    await screen.findByRole('option', { name: /November 2026/i });
    await user.selectOptions(screen.getByLabelText('Select Month'), '2026-11');
    expect(await screen.findByText('Archived')).toBeInTheDocument();
    expect(screen.getByText('5 / 30')).toBeInTheDocument();
  });

  it('renders dedicated RoutinePage with Your Routine header, daily blocks, and streak chain', async () => {
    vi.spyOn(routineApi, 'getToday').mockResolvedValue({
      routine: sampleRoutine,
      streak: sampleStreakDec,
    });
    vi.spyOn(streakApi, 'listMonths').mockResolvedValue([
      {
        monthKey: '2026-12',
        daysInMonth: 31,
        isArchived: false,
        totalLitDays: 3,
        currentChainLength: 3,
        longestChainInMonth: 3,
        pillarTotals: { health: 2, work: 1, spiritual: 0, self_care: 0, culture: 0 },
      },
    ]);
    vi.spyOn(streakApi, 'getMonth').mockResolvedValue(sampleStreakDec);

    renderWithQuery(<RoutinePage />);

    expect(await screen.findByRole('heading', { name: 'Your Routine' })).toBeInTheDocument();
    expect(await screen.findByText('Morning Walk')).toBeInTheDocument();
    expect(await screen.findByText('Monthly Streak & Activity Chain')).toBeInTheDocument();
  });

  it('renders book-page To-Do List layout in Arabic RTL with ornaments, date line, blank rules, and pen strike', async () => {
    const user = userEvent.setup();
    await setLanguage('ar');

    let currentRoutine: DailyRoutineDto = sampleRoutine;
    vi.spyOn(routineApi, 'getToday').mockImplementation(async () => ({
      routine: currentRoutine,
      streak: sampleStreakDec,
    }));
    vi.spyOn(routineApi, 'toggleBlock').mockImplementation(async () => {
      currentRoutine = {
        ...sampleRoutine,
        completedBlocks: 1,
        completionPercent: 100,
        blocks: [{ ...sampleRoutine.blocks[0]!, isCompleted: true, pillarCredited: true }],
      };
      return {
        routine: currentRoutine,
        streak: sampleStreakDec,
        pillarCreditedNow: true,
        creditedPillar: 'health',
      };
    });

    renderWithQuery(<DailyRoutineSection />);

    expect(await screen.findByRole('heading', { name: 'الروتين اليومي' })).toBeInTheDocument();
    expect(screen.getByText('TO DO LIST')).toBeInTheDocument();
    expect(screen.queryByTestId('routine-book-bow')).not.toBeInTheDocument();
    expect(screen.getByTestId('routine-book-heart-top')).toBeInTheDocument();
    expect(screen.getByTestId('routine-book-date-line')).toHaveTextContent('التاريخ');
    expect(screen.getByTestId('routine-book-blank-lines').children.length).toBeGreaterThanOrEqual(
      3,
    );
    expect(screen.getByTestId('routine-book-footer-ornament')).toBeInTheDocument();

    const toggleButton = await screen.findByRole('button', { name: 'Morning Walk' });
    expect(toggleButton).toHaveAttribute('aria-pressed', 'false');

    await user.click(toggleButton);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Morning Walk' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      expect(screen.getByRole('heading', { name: 'Morning Walk' })).toHaveClass(
        'routine-book-task-completed',
      );
    });
  });
});

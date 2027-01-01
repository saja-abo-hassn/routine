import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { i18n, setLanguage } from '../../i18n/index';
import { CulturePage } from './culture/CulturePage';
import { HealthPage } from './health/HealthPage';
import { cultureApi, healthApi, selfCareApi, spiritualApi, workApi } from './pillarsApi';
import { SelfCarePage } from './self-care/SelfCarePage';
import { SpiritualPage } from './spiritual/SpiritualPage';
import { WorkPage } from './work/WorkPage';

function renderPage(node: ReactNode) {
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

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await setLanguage('en');
});

describe('5 Pillar Workspace Pages', () => {
  it('renders HealthPage 3+2 meals and triggers meal completion updates', async () => {
    const user = userEvent.setup();
    vi.spyOn(healthApi, 'getProfile').mockResolvedValue({ profile: null, metrics: null });
    vi.spyOn(healthApi, 'getWeights').mockResolvedValue({
      entries: [],
      summary: {
        monthKey: '2026-12',
        baselineWeightKg: null,
        currentWeightKg: null,
        targetWeightKg: null,
        monthlyDeltaKg: 0,
        trend: 'steady',
        entryCount: 0,
      },
    });
    vi.spyOn(healthApi, 'listWorkouts').mockResolvedValue({
      workouts: [],
      weeklySummary: {
        startDateKey: '2026-12-01',
        endDateKey: '2026-12-07',
        targetDaysPerWeek: 3,
        completedDays: 1,
        remainingDays: 2,
        preferredWorkoutTypes: ['walking'],
      },
    });
    vi.spyOn(healthApi, 'getMeals').mockResolvedValue({
      dateKey: '2026-12-05',
      completedSlots: 1,
      totalSlots: 5,
      meals: {
        breakfast: { plannedItems: ['Oats'], completed: true, notes: null },
        lunch: { plannedItems: [], completed: false, notes: null },
        dinner: { plannedItems: [], completed: false, notes: null },
        snack1: { plannedItems: [], completed: false, notes: null },
        snack2: { plannedItems: [], completed: false, notes: null },
      },
    });
    const upsertSpy = vi.spyOn(healthApi, 'upsertMeals').mockResolvedValue({
      dateKey: '2026-12-05',
      completedSlots: 2,
      totalSlots: 5,
      meals: {
        breakfast: { plannedItems: ['Oats'], completed: true, notes: null },
        lunch: { plannedItems: [], completed: true, notes: null },
        dinner: { plannedItems: [], completed: false, notes: null },
        snack1: { plannedItems: [], completed: false, notes: null },
        snack2: { plannedItems: [], completed: false, notes: null },
      },
    });

    renderPage(<HealthPage />);
    expect(await screen.findByText('1 / 5 meals completed')).toBeInTheDocument();
    expect(screen.getByText('Morning Snack')).toBeInTheDocument();
    expect(screen.getByText('Evening Snack')).toBeInTheDocument();

    const pendingBtns = screen.getAllByRole('button', { name: 'Pending' });
    await user.click(pendingBtns[0]!);
    await waitFor(() => expect(upsertSpy).toHaveBeenCalledTimes(1));
  });

  it('renders WorkPage monthly calendar and creates tasks for the selected date', async () => {
    const user = userEvent.setup();
    vi.spyOn(workApi, 'getCalendar').mockResolvedValue({ monthKey: '2026-12', days: [] });
    vi.spyOn(workApi, 'listTasks').mockResolvedValue([]);
    vi.spyOn(workApi, 'listAppointments').mockResolvedValue([]);
    vi.spyOn(workApi, 'getDueReminders').mockResolvedValue([]);
    const createSpy = vi.spyOn(workApi, 'createTask').mockResolvedValue({
      id: 't1',
      title: 'Review spec',
      description: null,
      dateKey: '2026-12-05',
      dueTime: null,
      priority: 'medium',
      status: 'pending',
    });

    renderPage(<WorkPage />);
    const input = await screen.findByPlaceholderText('Add a focused work task...');
    await user.type(input, 'Review spec');
    await user.click(screen.getAllByRole('button').find((b) => b.getAttribute('type') === 'submit')!);

    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
  });

  it('renders SpiritualPage Adhkar counters and increments dhikr count', async () => {
    const user = userEvent.setup();
    vi.spyOn(spiritualApi, 'getCatalog').mockResolvedValue({
      morning: [
        {
          id: 'morning-tasbih',
          category: 'morning',
          titleAr: 'سبحان الله',
          titleEn: 'SubhanAllah',
          arabicText: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
          englishTranslation: 'Glory be to Allah.',
          targetCount: 100,
          sourceAr: 'مسلم',
          sourceEn: 'Sahih Muslim',
        },
      ],
      evening: [],
      sleep: [],
    });
    vi.spyOn(spiritualApi, 'getDailyAdhkar').mockResolvedValue({
      dateKey: '2026-12-05',
      completedSections: 0,
      totalSections: 3,
      sections: {
        morning: {
          completed: false,
          counters: [{ dhikrId: 'morning-tasbih', currentCount: 5, targetCount: 100 }],
        },
        evening: { completed: false, counters: [] },
        sleep: { completed: false, counters: [] },
      },
    });
    const updateSpy = vi.spyOn(spiritualApi, 'updateAdhkarCounter').mockResolvedValue({
      dateKey: '2026-12-05',
      completedSections: 0,
      totalSections: 3,
      sections: {
        morning: {
          completed: false,
          counters: [{ dhikrId: 'morning-tasbih', currentCount: 6, targetCount: 100 }],
        },
        evening: { completed: false, counters: [] },
        sleep: { completed: false, counters: [] },
      },
    });
    vi.spyOn(spiritualApi, 'listQuran').mockResolvedValue({
      entries: [],
      summary: { readCount: 0, memorizedCount: 0, understoodCount: 0 },
    });
    vi.spyOn(spiritualApi, 'listReflections').mockResolvedValue([]);

    renderPage(<SpiritualPage />);
    expect(await screen.findByText('5 / 100')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tap (+1)' }));
    await waitFor(() => expect(updateSpy).toHaveBeenCalledTimes(1));
  });

  it('filters Adhkar by time, status, and diacritic-insensitive search with live progress bar', async () => {
    const user = userEvent.setup();
    vi.spyOn(spiritualApi, 'getCatalog').mockResolvedValue({
      morning: [
        {
          id: 'morning-tasbih',
          category: 'morning',
          titleAr: 'سبحان الله وبحمده',
          titleEn: 'Glory and Praise',
          arabicText: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
          englishTranslation: 'Glory be to Allah.',
          targetCount: 100,
          sourceAr: 'مسلم (2692) — حصن المسلم',
          sourceEn: 'Muslim (2692) — Hisn al-Muslim',
        },
        {
          id: 'morning-asbahna',
          category: 'morning',
          titleAr: 'أصبحنا وأصبح الملك لله',
          titleEn: 'Morning Sovereignty',
          arabicText: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ',
          englishTranslation: 'We have entered the morning.',
          targetCount: 1,
          sourceAr: 'مسلم (2723) — حصن المسلم',
          sourceEn: 'Muslim (2723) — Hisn al-Muslim',
        },
      ],
      evening: [
        {
          id: 'evening-kalimat',
          category: 'evening',
          titleAr: 'أعوذ بكلمات الله التامات',
          titleEn: 'Refuge in Perfect Words',
          arabicText: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ',
          englishTranslation: 'I seek refuge in the perfect words of Allah.',
          targetCount: 3,
          sourceAr: 'أحمد (7898) — حصن المسلم',
          sourceEn: 'Ahmad (7898) — Hisn al-Muslim',
        },
      ],
      sleep: [],
    });
    vi.spyOn(spiritualApi, 'getDailyAdhkar').mockResolvedValue({
      dateKey: '2026-12-05',
      completedSections: 0,
      totalSections: 3,
      sections: {
        morning: {
          completed: false,
          counters: [
            { dhikrId: 'morning-tasbih', currentCount: 5, targetCount: 100 },
            { dhikrId: 'morning-asbahna', currentCount: 1, targetCount: 1 },
          ],
        },
        evening: {
          completed: false,
          counters: [{ dhikrId: 'evening-kalimat', currentCount: 0, targetCount: 3 }],
        },
        sleep: { completed: false, counters: [] },
      },
    });
    vi.spyOn(spiritualApi, 'listQuran').mockResolvedValue({
      entries: [],
      summary: { readCount: 0, memorizedCount: 0, understoodCount: 0 },
    });
    vi.spyOn(spiritualApi, 'listReflections').mockResolvedValue([]);

    renderPage(<SpiritualPage />);
    expect(await screen.findByText('Glory and Praise')).toBeInTheDocument();
    expect(screen.getByText('Refuge in Perfect Words')).toBeInTheDocument();

    // 1 of 3 completed overall -> 33%
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '33');

    // Time filter: Evening only
    await user.click(screen.getByRole('button', { name: /Evening/i }));
    expect(screen.getByText('Refuge in Perfect Words')).toBeInTheDocument();
    expect(screen.queryByText('Glory and Praise')).not.toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');

    // Time filter: Morning (1 of 2 completed -> 50%)
    await user.click(screen.getByRole('button', { name: /Morning/i }));
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50');

    // Status filter: Completed
    await user.click(screen.getByRole('button', { name: 'Completed', pressed: false }));
    expect(screen.getByText('Morning Sovereignty')).toBeInTheDocument();
    expect(screen.queryByText('Glory and Praise')).not.toBeInTheDocument();

    // Status filter: Incomplete + diacritic-insensitive Arabic search
    await user.click(screen.getByRole('button', { name: 'Incomplete', pressed: false }));
    const searchInput = screen.getByRole('searchbox', { name: /Search Adhkar/i });
    await user.type(searchInput, 'سبحان الله');
    expect(screen.getByText('Glory and Praise')).toBeInTheDocument();
    expect(screen.queryByText('Morning Sovereignty')).not.toBeInTheDocument();
  });

  it('renders SelfCarePage water progress and quick-add buttons', async () => {
    const user = userEvent.setup();
    vi.spyOn(selfCareApi, 'getDailyLogs').mockResolvedValue({
      dateKey: '2026-12-05',
      routines: [],
      completedStepsCount: 0,
      totalStepsCount: 0,
      progressPercent: 0,
    });
    vi.spyOn(selfCareApi, 'getWater').mockResolvedValue({
      dateKey: '2026-12-05',
      targetMl: 2500,
      consumedMl: 500,
      remainingMl: 2000,
      percentage: 20,
      entries: [],
    });
    const logWaterSpy = vi.spyOn(selfCareApi, 'logWater').mockResolvedValue({
      dateKey: '2026-12-05',
      targetMl: 2500,
      consumedMl: 750,
      remainingMl: 1750,
      percentage: 30,
      entries: [],
    });

    renderPage(<SelfCarePage />);
    expect(await screen.findByText('500 / 2500 ml')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '+250 ml' }));
    await waitFor(() => expect(logWaterSpy).toHaveBeenCalledWith(expect.any(String), 250));
  });

  it('renders CulturePage books progress and lets users save takeaways', async () => {
    const user = userEvent.setup();
    vi.spyOn(cultureApi, 'listBooks').mockResolvedValue([
      {
        id: 'b1',
        title: 'Clean Architecture',
        author: 'Robert Martin',
        status: 'reading',
        totalPages: 400,
        currentPage: 100,
        progressPercent: 25,
        category: null,
        takeaways: [],
      },
    ]);
    vi.spyOn(cultureApi, 'listArticles').mockResolvedValue([]);
    vi.spyOn(cultureApi, 'listPodcasts').mockResolvedValue([]);
    const takeawaySpy = vi.spyOn(cultureApi, 'addTakeaway').mockResolvedValue({
      id: 'b1',
      title: 'Clean Architecture',
      author: 'Robert Martin',
      status: 'reading',
      totalPages: 400,
      currentPage: 100,
      progressPercent: 25,
      category: null,
      takeaways: [{ id: 'n1', content: 'Keep policies pure', pageNumber: null, createdAt: '' }],
    });

    renderPage(<CulturePage />);
    expect(await screen.findByText('Clean Architecture')).toBeInTheDocument();
    expect(screen.getByText('25%')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Book Takeaways/i }));
    await user.type(
      screen.getByPlaceholderText('Record a key lesson or quote...'),
      'Keep policies pure',
    );
    await user.click(screen.getByRole('button', { name: 'Save Note' }));
    await waitFor(() =>
      expect(takeawaySpy).toHaveBeenCalledWith('b1', { content: 'Keep policies pure' }),
    );
  });

  it('supports adding workout videoUrl and renders Watch Workout external link on HealthPage', async () => {
    const user = userEvent.setup();
    vi.spyOn(healthApi, 'getProfile').mockResolvedValue({ profile: null, metrics: null });
    vi.spyOn(healthApi, 'getWeights').mockResolvedValue({
      entries: [],
      summary: {
        monthKey: '2026-12',
        baselineWeightKg: null,
        currentWeightKg: null,
        targetWeightKg: null,
        monthlyDeltaKg: 0,
        trend: 'steady',
        entryCount: 0,
      },
    });
    vi.spyOn(healthApi, 'getMeals').mockResolvedValue({
      dateKey: '2026-12-05',
      completedSlots: 0,
      totalSlots: 5,
      meals: {
        breakfast: { plannedItems: [], completed: false, notes: null },
        lunch: { plannedItems: [], completed: false, notes: null },
        dinner: { plannedItems: [], completed: false, notes: null },
        snack1: { plannedItems: [], completed: false, notes: null },
        snack2: { plannedItems: [], completed: false, notes: null },
      },
    });
    vi.spyOn(healthApi, 'listWorkouts').mockResolvedValue({
      workouts: [
        {
          id: 'w-existing',
          dateKey: '2026-12-05',
          monthKey: '2026-12',
          title: 'Core Pilates Flow',
          workoutType: 'pilates',
          durationMinutes: 25,
          completed: true,
          notes: null,
          videoUrl: 'https://www.youtube.com/watch?v=pilates-flow',
        },
      ],
      weeklySummary: {
        startDateKey: '2026-12-01',
        endDateKey: '2026-12-07',
        targetDaysPerWeek: 3,
        completedDays: 1,
        remainingDays: 2,
        preferredWorkoutTypes: ['pilates'],
      },
    });
    const createWorkoutSpy = vi.spyOn(healthApi, 'createWorkout').mockResolvedValue({
      workout: {
        id: 'w-new',
        dateKey: '2026-12-05',
        monthKey: '2026-12',
        title: 'Upper Body Burn',
        workoutType: 'strength',
        durationMinutes: 40,
        completed: true,
        notes: null,
        videoUrl: 'https://youtu.be/upper-burn',
      },
    });

    renderPage(<HealthPage />);
    await user.click(screen.getByRole('tab', { name: 'Workouts' }));

    const watchLink = await screen.findByRole('link', { name: /Watch Workout/i });
    expect(watchLink).toHaveAttribute('href', 'https://www.youtube.com/watch?v=pilates-flow');
    expect(watchLink).toHaveAttribute('target', '_blank');
    expect(watchLink).toHaveAttribute('rel', 'noopener noreferrer');

    await user.type(screen.getByLabelText('Workout Title'), 'Upper Body Burn');
    await user.type(screen.getByLabelText('Workout Video Link (optional)'), 'https://youtu.be/upper-burn');
    await user.click(screen.getByRole('button', { name: 'Add Workout' }));

    await waitFor(() =>
      expect(createWorkoutSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Upper Body Burn',
          videoUrl: 'https://youtu.be/upper-burn',
        }),
      ),
    );
  });

  it('highlights appointment dates distinctly on WorkPage monthly calendar with legend', async () => {
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const apptDateKey = `${monthKey}-18`;
    const taskOnlyDateKey = `${monthKey}-19`;

    vi.spyOn(workApi, 'getCalendar').mockResolvedValue({
      monthKey,
      days: [
        { dateKey: apptDateKey, totalTasks: 0, completedTasks: 0, appointmentsCount: 2 },
        { dateKey: taskOnlyDateKey, totalTasks: 1, completedTasks: 0, appointmentsCount: 0 },
      ],
    });
    vi.spyOn(workApi, 'listTasks').mockResolvedValue([]);
    vi.spyOn(workApi, 'listAppointments').mockResolvedValue([]);
    vi.spyOn(workApi, 'getDueReminders').mockResolvedValue([]);

    renderPage(<WorkPage />);

    const apptDayButton = await screen.findByRole('button', {
      name: new RegExp(`${apptDateKey}: 0 tasks, 2 appointments`),
    });
    const taskDayButton = screen.getByRole('button', {
      name: new RegExp(`${taskOnlyDateKey}: 1 tasks, 0 appointments`),
    });

    expect(apptDayButton).toHaveAttribute('data-has-appointments', 'true');
    expect(apptDayButton.className).toContain('bg-[var(--calendar-appt-bg)]');
    expect(taskDayButton).toHaveAttribute('data-has-appointments', 'false');
    expect(taskDayButton).toHaveAttribute('data-has-tasks', 'true');
    expect(screen.getByText('Appointments')).toBeInTheDocument();
    expect(screen.getByText('Tasks')).toBeInTheDocument();
  });

  it('schedules appointment with chosen Appointment Date and highlights that date on Work calendar', async () => {
    const user = userEvent.setup();
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const todayKey = `${monthKey}-${String(now.getDate()).padStart(2, '0')}`;
    const targetDayKey = `${monthKey}-${now.getDate() === 22 ? '23' : '22'}`;

    let hasScheduled = false;
    vi.spyOn(workApi, 'getCalendar').mockImplementation(async (month) => ({
      monthKey: month,
      days: hasScheduled
        ? [{ dateKey: targetDayKey, totalTasks: 0, completedTasks: 0, appointmentsCount: 1 }]
        : [],
    }));
    vi.spyOn(workApi, 'listTasks').mockResolvedValue([]);
    vi.spyOn(workApi, 'listAppointments').mockResolvedValue([]);
    vi.spyOn(workApi, 'getDueReminders').mockResolvedValue([]);
    const createApptSpy = vi.spyOn(workApi, 'createAppointment').mockImplementation(async (payload) => {
      hasScheduled = true;
      return {
        id: 'appt-new',
        title: payload.title,
        dateKey: payload.dateKey,
        startTime: payload.startTime,
        endTime: payload.endTime,
        locationOrLink: null,
        notes: null,
        reminderMinutesBefore: payload.reminderMinutesBefore ?? 15,
        reminderChannel: payload.reminderChannel ?? 'in_app',
        reminderAcknowledged: false,
        status: 'scheduled',
      };
    });

    renderPage(<WorkPage />);

    const dateInput = await screen.findByLabelText('Appointment Date');
    expect(dateInput).toHaveValue(todayKey);

    await user.clear(dateInput);
    await user.type(dateInput, targetDayKey);
    await user.type(screen.getByLabelText('Appointment Title'), 'Design Review');
    await user.click(screen.getByRole('button', { name: 'Schedule Appointment' }));

    await waitFor(() =>
      expect(createApptSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Design Review',
          dateKey: targetDayKey,
        }),
      ),
    );

    const highlightedDay = await screen.findByRole('button', {
      name: new RegExp(`${targetDayKey}: 0 tasks, 1 appointments`),
    });
    expect(highlightedDay).toHaveAttribute('data-has-appointments', 'true');
    expect(highlightedDay.className).toContain('bg-[var(--calendar-appt-bg)]');
  });

  it('auto-adjusts end time after start time, shows clear midnight hint on invalid range, and allows long meeting links', async () => {
    const user = userEvent.setup();
    vi.spyOn(workApi, 'getCalendar').mockResolvedValue({ monthKey: '2027-01', days: [] });
    vi.spyOn(workApi, 'listTasks').mockResolvedValue([]);
    vi.spyOn(workApi, 'listAppointments').mockResolvedValue([]);
    vi.spyOn(workApi, 'getDueReminders').mockResolvedValue([]);

    const longMeetingUrl = `https://teams.microsoft.com/l/meetup-join/${'A'.repeat(320)}`;
    const createApptSpy = vi.spyOn(workApi, 'createAppointment').mockResolvedValue({
      id: 'appt-teams',
      title: 'Freelance Session',
      dateKey: '2027-01-06',
      startTime: '11:00',
      endTime: '12:00',
      locationOrLink: longMeetingUrl,
      notes: null,
      reminderMinutesBefore: 15,
      reminderChannel: 'both',
      reminderAcknowledged: false,
      status: 'scheduled',
    });

    renderPage(<WorkPage />);

    const startInput = await screen.findByLabelText('Start');
    const endInput = screen.getByLabelText('End');

    // Moving Start to 11:00 automatically advances default End (11:00) to 12:00 (noon)
    fireEvent.change(startInput, { target: { value: '11:00' } });
    expect(endInput).toHaveValue('12:00');

    // Simulating the 12:00 AM ('00:00') mistake shows a clear validation alert and does NOT call API
    await user.type(screen.getByLabelText('Appointment Title'), 'Freelance Session');
    fireEvent.change(endInput, { target: { value: '00:00' } });
    await user.click(screen.getByRole('button', { name: 'Schedule Appointment' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('12:00 AM is midnight');
    expect(createApptSpy).not.toHaveBeenCalled();

    // Correcting End to 12:00 (noon) + pasting long meeting URL succeeds cleanly
    fireEvent.change(endInput, { target: { value: '12:00' } });
    fireEvent.change(screen.getByLabelText('Location or Link'), {
      target: { value: longMeetingUrl },
    });
    await user.click(screen.getByRole('button', { name: 'Schedule Appointment' }));

    await waitFor(() =>
      expect(createApptSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Freelance Session',
          startTime: '11:00',
          endTime: '12:00',
          locationOrLink: longMeetingUrl,
        }),
      ),
    );
    expect(await screen.findByRole('status')).toHaveTextContent('Appointment scheduled for');
  });
});

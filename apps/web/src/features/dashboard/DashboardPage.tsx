import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Briefcase,
  HeartHandshake,
  HeartPulse,
  MoonStar,
  Sparkles,
} from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { GlassCard } from '../../components/ui/GlassCard';
import { formatReadableDate, getTodayDateKey } from '../../lib/date';
import { queryKeys } from '../../lib/queryKeys';
import { useAuthStore } from '../../stores/authStore';
import { useUiStore } from '../../stores/uiStore';
import { workApi } from '../pillars/pillarsApi';
import { DailyRoutineSection } from '../routine/DailyRoutineSection';
import { MonthlyStreakChain } from '../streak/MonthlyStreakChain';
import { fetchDashboardSummaryApi } from './dashboardApi';

export function DashboardPage() {
  const { t, i18n } = useTranslation('dashboard');
  const user = useAuthStore((state) => state.user);
  const storeLang = useUiStore((state) => state.language);
  const language = i18n.language === 'ar' ? 'ar' : storeLang;
  const queryClient = useQueryClient();

  const todayDateKey = getTodayDateKey(user?.timezone);

  const summaryQuery = useQuery({
    queryKey: queryKeys.dashboard.summary(todayDateKey),
    queryFn: () => fetchDashboardSummaryApi(todayDateKey),
  });

  const dismissReminderMutation = useMutation({
    mutationFn: (id: string) => workApi.updateAppointment(id, { reminderAcknowledged: true }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary(todayDateKey) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.work.dueReminders });
    },
  });

  const summary = summaryQuery.data;

  useEffect(() => {
    if (!summary) return;
    queryClient.setQueryData(queryKeys.routine.today, {
      routine: summary.routine,
      streak: summary.streak,
    });
    queryClient.setQueryData(queryKeys.streaks.month(summary.streak.monthKey), summary.streak);
  }, [queryClient, summary]);

  const firstName = user?.fullName.trim().split(/\s+/)[0] ?? '';

  const pillarCards = [
    {
      key: 'health' as const,
      to: '/health',
      Icon: HeartPulse,
      accentGradient: 'from-[#5B21B6] to-[#9333EA]',
      credits: summary?.pillars.health.routineCreditsThisMonth ?? 0,
      stats: [
        {
          label: t('cards.health.mealsLabel'),
          value: summary
            ? `${summary.pillars.health.mealsCompleted}/${summary.pillars.health.mealsTotal}`
            : '0/5',
        },
        {
          label: t('cards.health.workoutsLabel'),
          value: summary
            ? `${summary.pillars.health.weeklyWorkoutsCompleted}/${summary.pillars.health.weeklyWorkoutsTarget}`
            : '0/3',
        },
        {
          label: t('cards.health.weightLabel'),
          value: summary
            ? `${summary.pillars.health.monthlyWeightDeltaKg > 0 ? '+' : ''}${summary.pillars.health.monthlyWeightDeltaKg} kg`
            : '0 kg',
        },
      ],
    },
    {
      key: 'work' as const,
      to: '/work',
      Icon: Briefcase,
      accentGradient: 'from-[#6D28D9] to-[#A855F7]',
      credits: summary?.pillars.work.routineCreditsThisMonth ?? 0,
      stats: [
        {
          label: t('cards.work.tasksLabel'),
          value: summary
            ? `${summary.pillars.work.tasksCompletedToday}/${summary.pillars.work.tasksTotalToday}`
            : '0/0',
        },
        {
          label: t('cards.work.appointmentsLabel'),
          value: String(summary?.pillars.work.appointmentsToday ?? 0),
        },
        {
          label: t('cards.work.remindersLabel'),
          value: String(summary?.pillars.work.dueRemindersCount ?? 0),
        },
      ],
    },
    {
      key: 'spiritual' as const,
      to: '/spiritual',
      Icon: MoonStar,
      accentGradient: 'from-[#7C3AED] to-[#DB2777]',
      credits: summary?.pillars.spiritual.routineCreditsThisMonth ?? 0,
      stats: [
        {
          label: t('cards.spiritual.adhkarLabel'),
          value: summary
            ? `${summary.pillars.spiritual.adhkarCompletedSections}/${summary.pillars.spiritual.adhkarTotalSections}`
            : '0/3',
        },
        {
          label: t('cards.spiritual.quranLabel'),
          value: String(summary?.pillars.spiritual.quranEntriesToday ?? 0),
        },
        {
          label: t('cards.spiritual.reflectionsLabel'),
          value: String(summary?.pillars.spiritual.reflectionsCount ?? 0),
        },
      ],
    },
    {
      key: 'selfCare' as const,
      to: '/self-care',
      Icon: HeartHandshake,
      accentGradient: 'from-[#9333EA] to-[#EC4899]',
      credits: summary?.pillars.self_care.routineCreditsThisMonth ?? 0,
      stats: [
        {
          label: t('cards.selfCare.routinesLabel'),
          value: summary
            ? `${summary.pillars.self_care.careStepsCompleted}/${summary.pillars.self_care.careStepsTotal}`
            : '0/0',
        },
        {
          label: t('cards.selfCare.waterLabel'),
          value: summary
            ? `${summary.pillars.self_care.waterPercent}%`
            : '0%',
        },
      ],
    },
    {
      key: 'culture' as const,
      to: '/culture',
      Icon: BookOpen,
      accentGradient: 'from-[#5B21B6] to-[#DB2777]',
      credits: summary?.pillars.culture.routineCreditsThisMonth ?? 0,
      stats: [
        {
          label: t('cards.culture.readingLabel'),
          value: String(summary?.pillars.culture.currentlyReadingCount ?? 0),
        },
        {
          label: t('cards.culture.wishlistLabel'),
          value: String(summary?.pillars.culture.wantToReadCount ?? 0),
        },
        {
          label: t('cards.culture.podcastsLabel'),
          value: String(summary?.pillars.culture.podcastsCompletedCount ?? 0),
        },
      ],
    },
  ];

  return (
    <div className="flex flex-col gap-7">
      {/* Animated Welcome Header */}
      <section className="anim-slide-up text-start">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {firstName ? (
            <Badge tone="violet">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>{t('greeting', { name: firstName })}</span>
            </Badge>
          ) : null}
          <Badge tone="rose" className="tabular-nums">
            {formatReadableDate(todayDateKey, language)}
          </Badge>
        </div>

        <h1 className="max-w-3xl text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl md:text-4xl">
          {t('headline')}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-muted)] sm:text-base">
          {t('subtitle')}
        </p>
      </section>

      {/* Due Work Reminders Alert Strip */}
      {summary && summary.dueReminders.length > 0 ? (
        <section className="anim-fade-in" aria-label={t('dueReminders.title')}>
          <GlassCard className="border-[var(--color-accent)]/30 bg-[var(--color-accent-soft)]/50 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3 text-start">
                <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-accent)] text-white">
                  <Bell className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[var(--text-primary)]">
                    {t('dueReminders.title')}
                  </h2>
                  <ul className="mt-1 flex flex-col gap-1 p-0 m-0 list-none">
                    {summary.dueReminders.map((reminder) => (
                      <li
                        key={reminder.id}
                        className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]"
                      >
                        <span className="font-semibold">{reminder.title}</span>
                        <span className="tabular-nums text-[var(--text-muted)]">
                          ({reminder.startTime}–{reminder.endTime})
                        </span>
                        <button
                          type="button"
                          onClick={() => dismissReminderMutation.mutate(reminder.id)}
                          className="inline-flex min-h-11 items-center rounded-lg px-2.5 text-[var(--color-accent)] font-semibold underline cursor-pointer bg-transparent border-0"
                        >
                          {t('dueReminders.dismiss')}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </GlassCard>
        </section>
      ) : null}

      {/* Error Banner */}
      {summaryQuery.isError ? (
        <GlassCard className="flex flex-col items-center justify-between gap-3 p-5 sm:flex-row">
          <p className="text-sm font-medium text-[var(--color-danger)]">{t('errorLoading')}</p>
          <Button size="sm" variant="secondary" onClick={() => void summaryQuery.refetch()}>
            {t('retry')}
          </Button>
        </GlassCard>
      ) : null}

      {/* The 5 Core Life-Pillar Cards */}
      <section aria-label="Life Pillars">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {pillarCards.map((card) => {
            const Icon = card.Icon;
            return (
              <div key={card.key} className="hover-lift">
                <Link to={card.to} className="block h-full no-underline group">
                  <GlassCard className="flex h-full flex-col justify-between p-4 sm:p-5 transition-all duration-200 group-hover:border-[var(--color-primary-vivid)]/35 group-hover:shadow-[0_18px_42px_-12px_rgba(91,33,182,0.2)]">
                    <div className="min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <span
                          className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${card.accentGradient} text-white shadow-sm`}
                          aria-hidden="true"
                        >
                          <Icon className="h-6 w-6" />
                        </span>

                        {card.credits > 0 ? (
                          <Badge tone="rose" className="tabular-nums">
                            {t('cards.monthlyCredits', { count: card.credits })}
                          </Badge>
                        ) : null}
                      </div>

                      <h2 className="mt-4 break-words text-lg font-extrabold text-[var(--text-primary)] text-start">
                        {t(`cards.${card.key}.title`)}
                      </h2>
                      <p className="mt-1 break-words text-xs leading-relaxed text-[var(--text-muted)] text-start">
                        {t(`cards.${card.key}.description`)}
                      </p>
                    </div>

                    <div className="mt-5">
                      <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/75 p-3 sm:grid-cols-3">
                        {card.stats.map((stat) => (
                          <div key={stat.label} className="text-start">
                            <p className="text-[11px] font-medium text-[var(--text-muted)] truncate">
                              {stat.label}
                            </p>
                            <p className="mt-0.5 text-sm font-extrabold text-[var(--text-primary)] tabular-nums">
                              {stat.value}
                            </p>
                          </div>
                        ))}
                      </div>

                      <div className="mt-4 flex items-center justify-between text-xs font-bold text-[var(--color-primary)]">
                        <span>{t('cards.openWorkspace')}</span>
                        <ArrowRight
                          className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </GlassCard>
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Daily Routine & Hourly Time-Blocker */}
      <DailyRoutineSection
        initialRoutine={summary?.routine}
        deferInitialFetch={summaryQuery.isPending}
      />

      {/* Monthly Streak & Activity Chain */}
      <MonthlyStreakChain
        initialStreak={summary?.streak}
        deferInitialFetch={summaryQuery.isPending}
      />
    </div>
  );
}

import { useQuery } from '@tanstack/react-query';
import type { PillarKey } from '@routine/shared';
import { Archive, Award, Flame, Sparkles, Trophy } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../../components/ui/Badge';
import { GlassCard } from '../../components/ui/GlassCard';
import { formatMonthTitle, getMonthKey, getTodayDateKey } from '../../lib/date';
import { queryKeys } from '../../lib/queryKeys';
import { useAuthStore } from '../../stores/authStore';
import { useUiStore } from '../../stores/uiStore';
import type { MonthlyStreakDto } from '../dashboard/dashboardApi';
import { streakApi } from './streakApi';

const PILLAR_KEYS: readonly PillarKey[] = ['health', 'work', 'spiritual', 'self_care', 'culture'];
const MILESTONES = new Set([3, 7, 14, 21, 30, 31]);

interface MonthlyStreakChainProps {
  initialStreak?: MonthlyStreakDto | undefined;
}

export function MonthlyStreakChain({ initialStreak }: MonthlyStreakChainProps) {
  const { t, i18n } = useTranslation('routine');
  const reduceMotion = useReducedMotion();
  const user = useAuthStore((state) => state.user);
  const storeLang = useUiStore((state) => state.language);
  const language = i18n.language === 'ar' ? 'ar' : storeLang;

  const todayDateKey = getTodayDateKey(user?.timezone);
  const currentMonthKey = initialStreak?.monthKey ?? getMonthKey(todayDateKey);
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);

  const monthsQuery = useQuery({
    queryKey: queryKeys.streaks.months,
    queryFn: streakApi.listMonths,
  });

  const streakQuery = useQuery({
    queryKey: queryKeys.streaks.month(selectedMonth),
    queryFn: () => streakApi.getMonth(selectedMonth),
    ...(initialStreak && selectedMonth === initialStreak.monthKey
      ? { placeholderData: initialStreak }
      : {}),
  });

  const streak =
    streakQuery.data ??
    (selectedMonth === initialStreak?.monthKey ? initialStreak : undefined);

  const monthOptions = monthsQuery.data?.length
    ? monthsQuery.data.map((m) => ({ monthKey: m.monthKey, isArchived: m.isArchived }))
    : [{ monthKey: currentMonthKey, isArchived: false }];

  const pillarTotals: Record<PillarKey, number> = {
    health: 0,
    work: 0,
    spiritual: 0,
    self_care: 0,
    culture: 0,
  };
  for (const day of streak?.days ?? []) {
    for (const key of PILLAR_KEYS) {
      pillarTotals[key] += day.pillarCredits[key] ?? 0;
    }
  }

  const chainLength = streak?.currentChainLength ?? 0;
  const hitMilestone = MILESTONES.has(chainLength);

  return (
    <section aria-label={t('streak.title')}>
      <GlassCard className="p-5 sm:p-6 text-start">
        {/* Header & Archive Switcher */}
        <div className="flex flex-col gap-4 border-b border-[var(--glass-border)] pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="brand-gradient-bg inline-flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm">
                <Flame className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 className="text-lg font-extrabold text-[var(--text-primary)] sm:text-xl">
                {t('streak.title')}
              </h2>
              {streak ? (
                <Badge tone={streak.isArchived ? 'neutral' : 'rose'}>
                  {streak.isArchived ? (
                    <Archive className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>
                    {streak.isArchived ? t('streak.archivedBadge') : t('streak.activeBadge')}
                  </span>
                </Badge>
              ) : null}
            </div>
            <p className="mt-1 text-xs sm:text-sm text-[var(--text-muted)]">
              {t('streak.subtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hitMilestone ? (
              <motion.div
                initial={reduceMotion ? false : { scale: 0.9 }}
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 0.6 }}
              >
                <Badge tone="rose" className="tabular-nums">
                  <Award className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('streak.milestoneBadge', { count: chainLength })}</span>
                </Badge>
              </motion.div>
            ) : null}

            <select
              aria-label={t('streak.monthSelectorLabel')}
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="min-h-10 rounded-full border border-[var(--glass-border)] bg-white/95 px-4 text-xs sm:text-sm font-bold text-[var(--text-primary)] cursor-pointer"
            >
              {monthOptions.map((opt) => (
                <option key={opt.monthKey} value={opt.monthKey}>
                  {formatMonthTitle(opt.monthKey, language)}
                  {opt.isArchived ? ` (${t('streak.archivedBadge')})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="mt-4 grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/75 p-3">
            <p className="text-[11px] font-medium text-[var(--text-muted)]">
              {t('streak.currentChain')}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-lg font-extrabold text-[var(--color-primary)] tabular-nums">
              <Flame className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
              <span>{t('streak.daysUnit', { count: streak?.currentChainLength ?? 0 })}</span>
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/75 p-3">
            <p className="text-[11px] font-medium text-[var(--text-muted)]">
              {t('streak.longestChain')}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-lg font-extrabold text-[var(--text-primary)] tabular-nums">
              <Trophy className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
              <span>{t('streak.daysUnit', { count: streak?.longestChainInMonth ?? 0 })}</span>
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/75 p-3">
            <p className="text-[11px] font-medium text-[var(--text-muted)]">
              {t('streak.litDays')}
            </p>
            <p className="mt-0.5 text-lg font-extrabold text-[var(--color-accent)] tabular-nums">
              {streak?.totalLitDays ?? 0} / {streak?.daysInMonth ?? 30}
            </p>
          </div>
        </div>

        {/* Monthly Chain Nodes */}
        <div
          className="mt-5 grid grid-cols-7 gap-2 sm:grid-cols-10 md:grid-cols-11 lg:grid-cols-16"
          role="list"
          aria-label={formatMonthTitle(selectedMonth, language)}
        >
          {(streak?.days ?? []).map((day, idx) => {
            const isToday = day.dateKey === todayDateKey;
            const label = t('streak.dayTooltip', {
              date: day.dateKey,
              completed: day.completedCount,
              total: day.totalCount,
            });
            return (
              <motion.div
                key={day.dateKey}
                role="listitem"
                title={label}
                aria-label={label}
                initial={reduceMotion ? false : { opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{
                  duration: reduceMotion ? 0 : 0.25,
                  delay: reduceMotion ? 0 : Math.min(idx * 0.01, 0.25),
                }}
                className={`relative flex h-10 items-center justify-center rounded-xl text-xs font-extrabold tabular-nums transition-all ${
                  day.isLit
                    ? 'brand-gradient-bg text-white shadow-[0_6px_16px_-4px_rgba(219,39,119,0.45)]'
                    : isToday
                      ? 'border-2 border-dashed border-[var(--color-primary-vivid)] bg-[var(--color-primary-soft)]/40 text-[var(--color-primary)]'
                      : 'border border-[var(--glass-border)] bg-white/75 text-[var(--text-muted)]'
                }`}
              >
                <span>{day.day}</span>
              </motion.div>
            );
          })}
        </div>

        {/* Monthly Pillar Growth Credits */}
        <div className="mt-5 border-t border-[var(--glass-border)] pt-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-bold text-[var(--text-secondary)]">
              {t('streak.pillarGrowthTitle')}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">{t('streak.resetNote')}</p>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {PILLAR_KEYS.map((key) => (
              <div
                key={key}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--glass-border)] bg-white/85 px-3 py-1.5 text-xs"
              >
                <span className="font-semibold text-[var(--text-secondary)]">
                  {t(`daily.pillars.${key}`)}
                </span>
                <span className="brand-gradient-bg inline-flex min-w-5 h-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold text-white tabular-nums">
                  {pillarTotals[key]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </GlassCard>
    </section>
  );
}

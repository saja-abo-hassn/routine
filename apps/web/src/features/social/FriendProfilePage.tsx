import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { EncouragementReaction } from '@routine/shared';
import {
  ArrowLeft,
  CalendarOff,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  Send,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { GlassCard } from '../../components/ui/GlassCard';
import { UserAvatar } from '../../components/ui/UserAvatar';
import { getTodayDateKey } from '../../lib/date';
import { queryKeys } from '../../lib/queryKeys';
import { useAuthStore } from '../../stores/authStore';
import { socialApi } from './socialApi';

const REACTIONS: readonly { key: EncouragementReaction; emoji: string }[] = [
  { key: 'heart', emoji: '❤️' },
  { key: 'clap', emoji: '👏' },
  { key: 'muscle', emoji: '💪' },
];

const REACTION_MAP: Record<EncouragementReaction, string> = {
  heart: '❤️',
  clap: '👏',
  muscle: '💪',
};

function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(Date.UTC(y!, m! - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function getErrorStatusAndCode(error: unknown): { status: number | undefined; code: string | undefined } {
  if (!error || typeof error !== 'object') return { status: undefined, code: undefined };
  const response = (
    error as { response?: { status?: number; data?: { error?: { code?: string } } } }
  ).response;
  return {
    status: response?.status,
    code: response?.data?.error?.code,
  };
}

export function FriendProfilePage() {
  const { friendId = '' } = useParams<{ friendId: string }>();
  const { t } = useTranslation('social');
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();

  const initialMonth = getTodayDateKey(user?.timezone).slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState(initialMonth);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [reaction, setReaction] = useState<EncouragementReaction>('clap');
  const [message, setMessage] = useState('');
  const [sentNotice, setSentNotice] = useState(false);

  const daysQuery = useQuery({
    queryKey: queryKeys.social.sharedDays(friendId, selectedMonth),
    queryFn: () => socialApi.getSharedDays(friendId, selectedMonth),
    enabled: Boolean(friendId),
    staleTime: 0,
    refetchOnMount: 'always',
    retry: false,
  });

  useEffect(() => {
    setSelectedDate(null);
  }, [friendId]);

  useEffect(() => {
    const allowed = daysQuery.data?.allowedDates ?? [];
    if (allowed.length === 0) {
      setSelectedDate(null);
      return;
    }
    if (!selectedDate || !allowed.includes(selectedDate)) {
      setSelectedDate(daysQuery.data?.defaultDateKey ?? allowed[0] ?? null);
    }
  }, [daysQuery.data, selectedDate]);

  const viewQuery = useQuery({
    queryKey: queryKeys.social.sharedView(friendId, selectedDate ?? ''),
    queryFn: () => socialApi.getSharedDayView(friendId, selectedDate!),
    enabled: Boolean(friendId && selectedDate),
    staleTime: 0,
    refetchOnMount: 'always',
    retry: false,
  });

  const encourageMutation = useMutation({
    mutationFn: () =>
      socialApi.sendEncouragement(friendId, {
        dateKey: selectedDate!,
        reaction,
        ...(message.trim() ? { message: message.trim() } : {}),
      }),
    onSuccess: () => {
      setMessage('');
      setSentNotice(true);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.social.sharedView(friendId, selectedDate!),
      });
      window.setTimeout(() => setSentNotice(false), 3000);
    },
  });

  const handleEncourageSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!selectedDate) return;
    encourageMutation.mutate();
  };

  const owner = viewQuery.data?.owner ?? daysQuery.data?.owner;
  const view = viewQuery.data;

  return (
    <div className="flex flex-col gap-6">
      <div className="text-start">
        <Link
          to="/friends"
          className="mb-3 inline-flex min-h-11 items-center gap-1.5 text-xs font-bold text-[var(--color-primary)] no-underline hover:text-[var(--color-accent)]"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          <span>{t('friendProfile.backToFriends')}</span>
        </Link>

        {owner ? (
          <GlassCard className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
            <div className="flex min-w-0 items-center gap-3.5">
              <UserAvatar name={owner.fullName} avatarUrl={owner.avatarUrl} size="lg" />
              <div className="min-w-0">
                <h1 className="m-0 truncate text-xl font-extrabold text-[var(--text-primary)]">
                  {owner.fullName}
                </h1>
                {owner.username ? (
                  <p className="m-0 text-xs font-semibold text-[var(--color-primary)]" dir="ltr">
                    @{owner.username}
                  </p>
                ) : null}
                {owner.bio ? (
                  <p className="m-0 mt-1 break-words text-xs text-[var(--text-secondary)]">
                    {owner.bio}
                  </p>
                ) : null}
              </div>
            </div>
            <Badge tone="violet">
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span>{t('friendProfile.readOnlyBadge')}</span>
            </Badge>
          </GlassCard>
        ) : null}
      </div>

      {daysQuery.isLoading ? (
        <GlassCard className="p-6">
          <div className="h-24 animate-pulse rounded-2xl bg-[var(--surface-subtle)]" />
        </GlassCard>
      ) : null}

      {daysQuery.isError ? (() => {
        const { status, code } = getErrorStatusAndCode(daysQuery.error);
        const isForbidden = status === 403 || !status;
        if (!isForbidden) {
          return (
            <GlassCard className="p-6 text-center">
              <EmptyState
                icon={<Lock className="h-5 w-5" />}
                message={t('friendProfile.loadError')}
                action={
                  <Button size="sm" variant="secondary" onClick={() => void daysQuery.refetch()}>
                    {t('friendProfile.retry')}
                  </Button>
                }
              />
            </GlassCard>
          );
        }
        const description =
          code === 'NOT_FRIENDS'
            ? t('friendProfile.notFriendsDescription')
            : t('friendProfile.privateDescription');
        return (
          <GlassCard className="p-6 text-center">
            <EmptyState
              icon={<Lock className="h-5 w-5" />}
              message={`${t('friendProfile.privateTitle')} — ${description}`}
            />
          </GlassCard>
        );
      })() : null}

      {daysQuery.data ? (
        <>
          {/* Allowed Days Selector */}
          <GlassCard className="p-4 sm:p-5 text-start">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="m-0 text-sm font-extrabold text-[var(--text-primary)]">
                {t('friendProfile.allowedDaysTitle')}
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => setSelectedMonth((m) => shiftMonth(m, -1))}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--glass-border)] bg-[var(--surface-pill)] text-[var(--text-primary)] cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
                </button>
                <span className="min-w-20 text-center text-xs font-bold text-[var(--text-primary)] tabular-nums">
                  {selectedMonth}
                </span>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() => setSelectedMonth((m) => shiftMonth(m, 1))}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--glass-border)] bg-[var(--surface-pill)] text-[var(--text-primary)] cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                </button>
              </div>
            </div>

            {daysQuery.data.allowedDates.length === 0 ? (
              <p className="m-0 text-xs text-[var(--text-muted)]">
                {t('friendProfile.noDaysInMonth')}
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {daysQuery.data.allowedDates.map((d) => {
                  const active = d === selectedDate;
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedDate(d)}
                      className={`min-h-11 rounded-full px-3.5 text-xs font-bold tabular-nums cursor-pointer ${
                        active
                          ? 'brand-gradient-bg border border-transparent text-white shadow-sm'
                          : 'border border-[var(--glass-border)] bg-[var(--surface-pill)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]'
                      }`}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            )}
          </GlassCard>

          {daysQuery.data.allowedDates.length === 0 ? (
            <GlassCard className="p-6 text-center">
              <EmptyState
                icon={<CalendarOff className="h-5 w-5" />}
                message={`${t('friendProfile.noDaysTitle')} — ${t('friendProfile.noDaysDescription', { month: selectedMonth })}`}
              />
            </GlassCard>
          ) : null}

          {view ? (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Read-Only Progress & Items */}
              <div className="flex flex-col gap-5 lg:col-span-7">
                <GlassCard className="p-4 sm:p-5 text-start">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="m-0 text-base font-extrabold text-[var(--text-primary)]">
                      {t('friendProfile.progressTitle')}
                    </h2>
                    <Badge
                      tone={view.summary.completionPercent === 100 ? 'success' : 'rose'}
                      className="tabular-nums"
                    >
                      {view.summary.completionPercent}%
                    </Badge>
                  </div>

                  <div
                    role="progressbar"
                    aria-valuenow={view.summary.completionPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={t('friendProfile.progressTitle')}
                    className="mt-3 h-3 w-full overflow-hidden rounded-full bg-[var(--color-primary-soft)]"
                  >
                    <div
                      style={{
                        transform: `scaleX(${Math.min(1, Math.max(0, view.summary.completionPercent / 100))})`,
                      }}
                      className={`h-full w-full origin-left rtl:origin-right rounded-full transition-transform duration-300 ease-out ${
                        view.summary.completionPercent === 100
                          ? 'bg-[var(--color-success)]'
                          : 'brand-gradient-bg'
                      }`}
                    />
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-[var(--color-success-soft)] p-2.5 text-center">
                      <p className="m-0 text-[11px] font-semibold text-[var(--color-success)]">
                        {t('friendProfile.completedLabel')}
                      </p>
                      <p className="m-0 mt-0.5 text-lg font-extrabold text-[var(--color-success)] tabular-nums">
                        {view.summary.completedCount}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[var(--surface-subtle)] p-2.5 text-center border border-[var(--glass-border)]">
                      <p className="m-0 text-[11px] font-semibold text-[var(--text-muted)]">
                        {t('friendProfile.incompleteLabel')}
                      </p>
                      <p className="m-0 mt-0.5 text-lg font-extrabold text-[var(--text-primary)] tabular-nums">
                        {view.summary.incompleteCount}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[var(--color-primary-soft)]/70 p-2.5 text-center">
                      <p className="m-0 text-[11px] font-semibold text-[var(--color-primary)]">
                        {t('friendProfile.totalLabel')}
                      </p>
                      <p className="m-0 mt-0.5 text-lg font-extrabold text-[var(--color-primary)] tabular-nums">
                        {view.summary.totalCount}
                      </p>
                    </div>
                  </div>
                </GlassCard>

                <GlassCard className="p-4 sm:p-5 text-start">
                  <h2 className="m-0 mb-3 text-base font-extrabold text-[var(--text-primary)]">
                    {t('friendProfile.itemsTitle')}
                  </h2>

                  {view.items.length === 0 ? (
                    <EmptyState
                      icon={<Clock className="h-5 w-5" />}
                      message={t('friendProfile.itemsEmpty')}
                    />
                  ) : (
                    <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                      {view.items.map((item) => (
                        <li
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--glass-border)] bg-[var(--surface-card)] p-3.5"
                        >
                          <div className="flex min-w-0 flex-1 items-start gap-2.5">
                            <span
                              aria-hidden="true"
                              className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                                item.isCompleted
                                  ? 'border-transparent bg-[var(--color-success)] text-white'
                                  : 'border-[var(--glass-border)] bg-[var(--surface-subtle)] text-transparent'
                              }`}
                            >
                              <Check className="h-3.5 w-3.5" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p
                                className={`m-0 break-words text-sm font-bold ${
                                  item.isCompleted
                                    ? 'line-through text-[var(--text-muted)]'
                                    : 'text-[var(--text-primary)]'
                                }`}
                              >
                                {item.title}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                <Badge tone={item.linkedPillar === 'none' ? 'neutral' : 'violet'}>
                                  {item.linkedPillar === 'none'
                                    ? t('friendProfile.routineTag')
                                    : t(`share.pillars.${item.linkedPillar}`)}
                                </Badge>
                                <span className="text-[11px] text-[var(--text-muted)] tabular-nums" dir="ltr">
                                  {item.startTime}–{item.endTime}
                                </span>
                              </div>
                            </div>
                          </div>
                          <Badge tone={item.isCompleted ? 'success' : 'warning'} className="shrink-0">
                            {item.isCompleted
                              ? t('friendProfile.completedLabel')
                              : t('friendProfile.incompleteLabel')}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                </GlassCard>
              </div>

              {/* Encouragement Panel */}
              <div className="flex flex-col gap-5 lg:col-span-5">
                <GlassCard className="p-4 sm:p-5 text-start">
                  <h2 className="m-0 mb-3 flex items-center gap-2 text-base font-extrabold text-[var(--text-primary)]">
                    <Sparkles className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
                    <span>{t('friendProfile.encourageTitle')}</span>
                  </h2>

                  <form onSubmit={handleEncourageSubmit} className="flex flex-col gap-3">
                    <div className="flex flex-wrap gap-2">
                      {REACTIONS.map((item) => {
                        const active = reaction === item.key;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            aria-pressed={active}
                            aria-label={item.emoji}
                            onClick={() => setReaction(item.key)}
                            className={`inline-flex min-h-12 min-w-12 items-center justify-center rounded-2xl text-2xl transition-all cursor-pointer ${
                              active
                                ? 'border-2 border-[var(--color-primary-vivid)] bg-[var(--color-primary-soft)] scale-105'
                                : 'border border-[var(--glass-border)] bg-[var(--surface-pill)]'
                            }`}
                          >
                            {item.emoji}
                          </button>
                        );
                      })}
                    </div>

                    <textarea
                      rows={2}
                      maxLength={200}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={t('friendProfile.messagePlaceholder')}
                      className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--surface-input)] p-3 text-sm text-[var(--text-primary)] focus:border-[var(--color-primary-vivid)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-vivid)]/20"
                    />

                    {sentNotice ? (
                      <p role="status" className="m-0 text-xs font-bold text-[var(--color-success)]">
                        {t('friendProfile.encouragementSent')}
                      </p>
                    ) : null}

                    <Button type="submit" isLoading={encourageMutation.isPending}>
                      <Send className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                      <span>{t('friendProfile.sendEncouragement')}</span>
                    </Button>
                  </form>
                </GlassCard>

                <GlassCard className="p-4 sm:p-5 text-start">
                  <h3 className="m-0 mb-3 text-sm font-extrabold text-[var(--text-primary)]">
                    {t('friendProfile.encouragementsListTitle')}
                  </h3>
                  {view.encouragements.length === 0 ? (
                    <p className="m-0 text-xs text-[var(--text-muted)]">—</p>
                  ) : (
                    <ul className="m-0 flex list-none flex-col gap-2 p-0">
                      {view.encouragements.map((enc) => (
                        <li
                          key={enc.id}
                          className="flex items-start gap-2.5 rounded-xl border border-[var(--glass-border)] bg-[var(--surface-card)] p-3"
                        >
                          <UserAvatar
                            name={enc.sender.fullName}
                            avatarUrl={enc.sender.avatarUrl}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate text-xs font-bold text-[var(--text-primary)]">
                                {enc.sender.fullName}
                              </span>
                              <span className="text-base">{REACTION_MAP[enc.reaction]}</span>
                            </div>
                            {enc.message ? (
                              <p className="m-0 mt-1 break-words text-xs text-[var(--text-secondary)]">
                                {enc.message}
                              </p>
                            ) : null}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </GlassCard>
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

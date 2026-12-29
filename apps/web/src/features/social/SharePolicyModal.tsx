import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { DayShareMode, GoalsShareScope, PillarKey } from '@routine/shared';
import { Lock, Plus, ShieldOff, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { queryKeys } from '../../lib/queryKeys';
import { socialApi, type FriendItemDto } from './socialApi';

const PILLARS: readonly PillarKey[] = ['health', 'work', 'spiritual', 'self_care', 'culture'];
const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const;

interface SharePolicyModalProps {
  friend: FriendItemDto | null;
  onClose: () => void;
}

export function SharePolicyModal({ friend, onClose }: SharePolicyModalProps) {
  const { t } = useTranslation('social');
  const queryClient = useQueryClient();

  const [enabled, setEnabled] = useState(false);
  const [shareRoutine, setShareRoutine] = useState(false);
  const [goalsScope, setGoalsScope] = useState<GoalsShareScope>('none');
  const [allowedPillars, setAllowedPillars] = useState<PillarKey[]>([]);
  const [allowedGoalIds, setAllowedGoalIds] = useState<string[]>([]);
  const [dayMode, setDayMode] = useState<DayShareMode>('none');
  const [allowedWeekdays, setAllowedWeekdays] = useState<number[]>([]);
  const [allowedDates, setAllowedDates] = useState<string[]>([]);
  const [newDate, setNewDate] = useState('');

  useEffect(() => {
    if (!friend) return;
    const p = friend.mySharePolicy;
    setEnabled(p.enabled);
    setShareRoutine(p.shareRoutine);
    setGoalsScope(p.goalsScope);
    setAllowedPillars(p.allowedPillars);
    setAllowedGoalIds(p.allowedGoalIds);
    setDayMode(p.dayMode);
    setAllowedWeekdays(p.allowedWeekdays);
    setAllowedDates(p.allowedDates);
    setNewDate('');
  }, [friend]);

  const targetsQuery = useQuery({
    queryKey: queryKeys.social.shareTargets,
    queryFn: socialApi.getShareTargets,
    enabled: Boolean(friend),
  });

  const saveMutation = useMutation({
    mutationFn: (overrideEnabled?: boolean) =>
      socialApi.upsertSharePolicy(friend!.user.id, {
        enabled: overrideEnabled ?? enabled,
        shareRoutine: overrideEnabled === false ? false : shareRoutine,
        goalsScope: overrideEnabled === false ? 'none' : goalsScope,
        allowedPillars: overrideEnabled === false ? [] : allowedPillars,
        allowedGoalIds: overrideEnabled === false ? [] : allowedGoalIds,
        dayMode: overrideEnabled === false ? 'none' : dayMode,
        allowedWeekdays: overrideEnabled === false ? [] : allowedWeekdays,
        allowedDates: overrideEnabled === false ? [] : allowedDates,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.social.friends });
      onClose();
    },
  });

  const togglePillar = (pillar: PillarKey) => {
    setAllowedPillars((prev) =>
      prev.includes(pillar) ? prev.filter((p) => p !== pillar) : [...prev, pillar],
    );
  };

  const toggleGoalKey = (key: string) => {
    setAllowedGoalIds((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const toggleWeekday = (day: number) => {
    setAllowedWeekdays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b),
    );
  };

  const addSpecificDate = () => {
    if (!newDate) return;
    setAllowedDates((prev) => (prev.includes(newDate) ? prev : [...prev, newDate].sort()));
    setNewDate('');
  };

  const removeSpecificDate = (dateKey: string) => {
    setAllowedDates((prev) => prev.filter((d) => d !== dateKey));
  };

  return (
    <Modal
      open={Boolean(friend)}
      onClose={onClose}
      title={t('share.title', { name: friend?.user.fullName ?? '' })}
    >
      <div className="flex flex-col gap-4 text-start">
        <p className="m-0 flex items-start gap-2 rounded-xl bg-[var(--color-primary-soft)]/60 p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
          <span>{t('share.subtitle')}</span>
        </p>

        {/* Master Toggle */}
        <label className="flex min-h-11 items-start gap-3 rounded-2xl border border-[var(--glass-border)] bg-[var(--surface-card)] p-3.5 cursor-pointer">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="mt-0.5 h-5 w-5 accent-[var(--color-primary)] shrink-0"
          />
          <span className="min-w-0">
            <span className="block text-sm font-extrabold text-[var(--text-primary)]">
              {t('share.enableLabel')}
            </span>
            <span className="mt-0.5 block text-xs text-[var(--text-muted)]">
              {t('share.enableHint')}
            </span>
          </span>
        </label>

        {enabled ? (
          <>
            {/* Content Section */}
            <div className="flex flex-col gap-2.5 rounded-2xl border border-[var(--glass-border)] bg-[var(--surface-subtle)] p-3.5">
              <h3 className="m-0 text-sm font-extrabold text-[var(--text-primary)]">
                {t('share.contentSection')}
              </h3>

              <label className="flex min-h-11 items-center gap-2.5 text-sm font-semibold text-[var(--text-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={shareRoutine}
                  onChange={(e) => setShareRoutine(e.target.checked)}
                  className="h-5 w-5 accent-[var(--color-primary)]"
                />
                <span>{t('share.shareRoutine')}</span>
              </label>

              <div className="flex flex-col gap-2">
                <span className="text-xs font-bold text-[var(--text-secondary)]">
                  {t('share.goalsScope')}
                </span>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['none', 'scopeNone'],
                      ['all', 'scopeAll'],
                      ['selected', 'scopeSelected'],
                    ] as const
                  ).map(([scopeKey, labelKey]) => {
                    const active = goalsScope === scopeKey;
                    return (
                      <button
                        key={scopeKey}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setGoalsScope(scopeKey)}
                        className={`min-h-11 rounded-full px-3.5 text-xs font-bold transition-all cursor-pointer ${
                          active
                            ? 'brand-gradient-bg border border-transparent text-white'
                            : 'border border-[var(--glass-border)] bg-[var(--surface-pill)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {t(`share.${labelKey}`)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {goalsScope === 'selected' ? (
                <div className="mt-1 flex flex-col gap-3">
                  <div>
                    <span className="mb-1.5 block text-xs font-bold text-[var(--text-secondary)]">
                      {t('share.selectPillars')}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {PILLARS.map((pillar) => {
                        const active = allowedPillars.includes(pillar);
                        return (
                          <button
                            key={pillar}
                            type="button"
                            aria-pressed={active}
                            onClick={() => togglePillar(pillar)}
                            className={`min-h-11 rounded-full px-3 text-xs font-bold cursor-pointer ${
                              active
                                ? 'border-2 border-[var(--color-primary-vivid)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                                : 'border border-[var(--glass-border)] bg-[var(--surface-pill)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {t(`share.pillars.${pillar}`)}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <span className="mb-1.5 block text-xs font-bold text-[var(--text-secondary)]">
                      {t('share.selectSpecificGoals')}
                    </span>
                    {!targetsQuery.data || targetsQuery.data.length === 0 ? (
                      <p className="m-0 text-xs text-[var(--text-muted)]">{t('share.noTargets')}</p>
                    ) : (
                      <div className="flex max-h-44 flex-col gap-1.5 overflow-y-auto rounded-xl border border-[var(--glass-border)] bg-[var(--surface-card)] p-2">
                        {targetsQuery.data.map((target) => {
                          const checked = allowedGoalIds.includes(target.key);
                          return (
                            <label
                              key={target.key}
                              className="flex min-h-11 items-center gap-2.5 rounded-lg px-2 py-1 text-xs cursor-pointer hover:bg-[var(--surface-subtle)]"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleGoalKey(target.key)}
                                className="h-4 w-4 accent-[var(--color-primary)] shrink-0"
                              />
                              <span className="min-w-0 flex-1 break-words font-semibold text-[var(--text-primary)]">
                                {target.title}
                              </span>
                              <Badge tone="violet" className="shrink-0">
                                {t(`share.pillars.${target.pillar}`)}
                              </Badge>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Allowed Days Section */}
            <div className="flex flex-col gap-2.5 rounded-2xl border border-[var(--glass-border)] bg-[var(--surface-subtle)] p-3.5">
              <h3 className="m-0 text-sm font-extrabold text-[var(--text-primary)]">
                {t('share.daysSection')}
              </h3>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['none', 'dayNone'],
                    ['weekdays', 'dayWeekdays'],
                    ['dates', 'dayDates'],
                    ['both', 'dayBoth'],
                  ] as const
                ).map(([modeKey, labelKey]) => {
                  const active = dayMode === modeKey;
                  return (
                    <button
                      key={modeKey}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setDayMode(modeKey)}
                      className={`min-h-11 rounded-full px-3 text-xs font-bold cursor-pointer ${
                        active
                          ? 'brand-gradient-bg border border-transparent text-white'
                          : 'border border-[var(--glass-border)] bg-[var(--surface-pill)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {t(`share.${labelKey}`)}
                    </button>
                  );
                })}
              </div>

              {dayMode === 'weekdays' || dayMode === 'both' ? (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {WEEKDAYS.map((day) => {
                    const active = allowedWeekdays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleWeekday(day)}
                        className={`min-h-11 min-w-11 rounded-xl px-2.5 text-xs font-bold cursor-pointer ${
                          active
                            ? 'border-2 border-[var(--color-primary-vivid)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                            : 'border border-[var(--glass-border)] bg-[var(--surface-pill)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {t(`share.weekdays.${day}`)}
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {dayMode === 'dates' || dayMode === 'both' ? (
                <div className="flex flex-col gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="date"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--glass-border)] bg-[var(--surface-input)] px-3 text-sm text-[var(--text-primary)] tabular-nums"
                    />
                    <Button type="button" size="sm" variant="secondary" onClick={addSpecificDate}>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>{t('share.addDate')}</span>
                    </Button>
                  </div>
                  {allowedDates.length === 0 ? (
                    <p className="m-0 text-xs text-[var(--text-muted)]">{t('share.noDates')}</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {allowedDates.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => removeSpecificDate(d)}
                          className="inline-flex min-h-9 items-center gap-1 rounded-full border border-[var(--glass-border)] bg-[var(--color-primary-soft)] px-3 text-xs font-bold text-[var(--color-primary)] tabular-nums cursor-pointer"
                        >
                          <span>{d}</span>
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          </>
        ) : null}

        <div className="flex flex-wrap-reverse items-center justify-between gap-2 border-t border-[var(--glass-border)] pt-3">
          {friend?.mySharePolicy.enabled ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              isLoading={saveMutation.isPending}
              onClick={() => saveMutation.mutate(false)}
              className="text-[var(--color-danger)]"
            >
              <ShieldOff className="h-4 w-4" aria-hidden="true" />
              <span>{t('share.stopNow')}</span>
            </Button>
          ) : (
            <span />
          )}

          <div className="flex flex-wrap-reverse gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              {t('share.cancel')}
            </Button>
            <Button
              type="button"
              isLoading={saveMutation.isPending}
              onClick={() => saveMutation.mutate(undefined)}
            >
              {t('share.save')}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { LinkedAction, LinkedPillar } from '@routine/shared';
import {
  BookmarkCheck,
  CalendarClock,
  Check,
  Link2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { GlassCard } from '../../components/ui/GlassCard';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { formatReadableDate, getTodayDateKey } from '../../lib/date';
import { queryKeys } from '../../lib/queryKeys';
import { useAuthStore } from '../../stores/authStore';
import { useUiStore } from '../../stores/uiStore';
import type { DailyRoutineDto, RoutineBlockDto } from '../dashboard/dashboardApi';
import { routineApi } from './routineApi';

const PILLAR_OPTIONS: readonly LinkedPillar[] = [
  'none',
  'health',
  'work',
  'spiritual',
  'self_care',
  'culture',
];

const ACTIONS_BY_PILLAR: Record<LinkedPillar, readonly LinkedAction[]> = {
  none: ['general'],
  health: ['workout', 'meal'],
  work: ['task', 'general'],
  spiritual: ['adhkar', 'quran'],
  self_care: ['care', 'water'],
  culture: ['reading', 'podcast'],
};

const PILLAR_BADGE_TONE: Record<LinkedPillar, 'neutral' | 'violet' | 'rose' | 'success' | 'warning'> = {
  none: 'neutral',
  health: 'success',
  work: 'violet',
  spiritual: 'rose',
  self_care: 'warning',
  culture: 'violet',
};

interface DailyRoutineSectionProps {
  initialRoutine?: DailyRoutineDto | undefined;
}

export function DailyRoutineSection({ initialRoutine }: DailyRoutineSectionProps) {
  const { t, i18n } = useTranslation('routine');
  const reduceMotion = useReducedMotion();
  const user = useAuthStore((state) => state.user);
  const storeLang = useUiStore((state) => state.language);
  const language = i18n.language === 'ar' ? 'ar' : storeLang;
  const queryClient = useQueryClient();

  const fallbackToday = getTodayDateKey(user?.timezone);

  const todayQuery = useQuery({
    queryKey: queryKeys.routine.today,
    queryFn: routineApi.getToday,
    ...(initialRoutine
      ? {
          placeholderData: {
            routine: initialRoutine,
            streak: {
              id: 'placeholder',
              monthKey: initialRoutine.monthKey,
              daysInMonth: 31,
              isArchived: false,
              days: [],
              currentChainLength: 0,
              longestChainInMonth: 0,
              totalLitDays: 0,
            },
          },
        }
      : {}),
  });

  const routine = todayQuery.data?.routine ?? initialRoutine;
  const activeDateKey = routine?.dateKey ?? fallbackToday;

  // Modal & Form State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBlock, setEditingBlock] = useState<RoutineBlockDto | null>(null);
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('09:00');
  const [notes, setNotes] = useState('');
  const [linkedPillar, setLinkedPillar] = useState<LinkedPillar>('none');
  const [linkedAction, setLinkedAction] = useState<LinkedAction>('general');
  const [formError, setFormError] = useState<string | null>(null);

  // Feedback banners
  const [creditBannerPillar, setCreditBannerPillar] = useState<LinkedPillar | null>(null);
  const [templateBanner, setTemplateBanner] = useState(false);

  const syncAllRelatedQueries = (creditedPillar?: LinkedPillar | null, monthKey?: string) => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.routine.today });
    void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary(activeDateKey) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.streaks.months });
    if (monthKey) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.streaks.month(monthKey) });
    }
    if (creditedPillar && creditedPillar !== 'none') {
      void queryClient.invalidateQueries({ queryKey: ['pillars'] });
    }
  };

  const addBlockMutation = useMutation({
    mutationFn: () =>
      routineApi.addBlock(activeDateKey, {
        title: title.trim(),
        startTime,
        endTime,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        linkedPillar,
        linkedAction,
      }),
    onSuccess: (res) => {
      setModalOpen(false);
      syncAllRelatedQueries(null, res.streak.monthKey);
    },
  });

  const updateBlockMutation = useMutation({
    mutationFn: () =>
      routineApi.updateBlock(activeDateKey, editingBlock!.id, {
        title: title.trim(),
        startTime,
        endTime,
        notes: notes.trim() || null,
        linkedPillar,
        linkedAction,
      }),
    onSuccess: (res) => {
      setModalOpen(false);
      setEditingBlock(null);
      syncAllRelatedQueries(null, res.streak.monthKey);
    },
  });

  const deleteBlockMutation = useMutation({
    mutationFn: (blockId: string) => routineApi.deleteBlock(activeDateKey, blockId),
    onSuccess: (res) => {
      syncAllRelatedQueries(null, res.streak.monthKey);
    },
  });

  const toggleBlockMutation = useMutation({
    mutationFn: ({ blockId, isCompleted }: { blockId: string; isCompleted: boolean }) =>
      routineApi.toggleBlock(activeDateKey, blockId, isCompleted),
    onSuccess: (res) => {
      if (res.pillarCreditedNow && res.creditedPillar && res.creditedPillar !== 'none') {
        setCreditBannerPillar(res.creditedPillar);
        setTimeout(() => setCreditBannerPillar(null), 4500);
      }
      syncAllRelatedQueries(res.creditedPillar, res.streak.monthKey);
    },
  });

  const saveTemplateMutation = useMutation({
    mutationFn: () =>
      routineApi.upsertTemplate({
        blocks: (routine?.blocks ?? []).map((b) => ({
          startTime: b.startTime,
          endTime: b.endTime,
          title: b.title,
          ...(b.notes ? { notes: b.notes } : {}),
          linkedPillar: b.linkedPillar,
          linkedAction: b.linkedAction,
          ...(b.linkedEntityId ? { linkedEntityId: b.linkedEntityId } : {}),
        })),
      }),
    onSuccess: () => {
      setTemplateBanner(true);
      void queryClient.invalidateQueries({ queryKey: queryKeys.routine.template });
      setTimeout(() => setTemplateBanner(false), 4500);
    },
  });

  const openAddModal = () => {
    setEditingBlock(null);
    setTitle('');
    setStartTime('08:00');
    setEndTime('09:00');
    setNotes('');
    setLinkedPillar('none');
    setLinkedAction('general');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (block: RoutineBlockDto) => {
    setEditingBlock(block);
    setTitle(block.title);
    setStartTime(block.startTime);
    setEndTime(block.endTime);
    setNotes(block.notes ?? '');
    setLinkedPillar(block.linkedPillar);
    setLinkedAction(block.linkedAction);
    setFormError(null);
    setModalOpen(true);
  };

  const handlePillarChange = (nextPillar: LinkedPillar) => {
    setLinkedPillar(nextPillar);
    setLinkedAction(ACTIONS_BY_PILLAR[nextPillar][0]!);
  };

  const handleSubmitBlock = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    if (endTime <= startTime) {
      setFormError(t('daily.form.invalidTimeRange'));
      return;
    }
    setFormError(null);
    if (editingBlock) {
      updateBlockMutation.mutate();
    } else {
      addBlockMutation.mutate();
    }
  };

  const blocks = routine?.blocks ?? [];
  const completedCount = routine?.completedBlocks ?? 0;
  const totalCount = routine?.totalBlocks ?? 0;
  const completionPercent = routine?.completionPercent ?? 0;

  return (
    <section aria-label={t('daily.title')} className="flex flex-col gap-4">
      <GlassCard className="p-5 sm:p-6 text-start">
        {/* Header */}
        <div className="flex flex-col gap-4 border-b border-[var(--glass-border)] pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 className="text-lg font-extrabold text-[var(--text-primary)] sm:text-xl">
                {t('daily.title')}
              </h2>
              <Badge tone="violet" className="tabular-nums">
                {formatReadableDate(activeDateKey, language)}
              </Badge>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-[var(--text-muted)]">
              {t('daily.subtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {blocks.length > 0 ? (
              <Button
                size="sm"
                variant="secondary"
                isLoading={saveTemplateMutation.isPending}
                onClick={() => saveTemplateMutation.mutate()}
              >
                <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('daily.saveTemplate')}</span>
              </Button>
            ) : null}

            <Button size="sm" onClick={openAddModal}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{t('daily.addBlock')}</span>
            </Button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs font-bold tabular-nums">
            <span className="text-[var(--text-secondary)]">
              {t('daily.progressLabel', { completed: completedCount, total: totalCount })}
            </span>
            <span className="text-[var(--color-primary)]">{completionPercent}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-primary-soft)]">
            <motion.div
              className="brand-gradient-bg h-full rounded-full"
              initial={false}
              animate={{ width: `${completionPercent}%` }}
              transition={{ duration: reduceMotion ? 0 : 0.4, ease: 'easeOut' }}
            />
          </div>
        </div>

        {/* Live Feedback Banners */}
        <AnimatePresence>
          {creditBannerPillar ? (
            <motion.div
              key="credit-banner"
              initial={reduceMotion ? false : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              {...(reduceMotion ? {} : { exit: { opacity: 0, y: -6 } })}
              className="mt-4 flex items-center gap-2 rounded-2xl border border-[var(--color-accent)]/25 bg-[var(--color-accent-soft)]/70 px-4 py-2.5 text-xs font-bold text-[var(--color-accent)]"
            >
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {t('daily.creditedBanner', {
                  pillar: t(`daily.pillars.${creditBannerPillar}`),
                })}
              </span>
            </motion.div>
          ) : null}

          {templateBanner ? (
            <motion.div
              key="template-banner"
              initial={reduceMotion ? false : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              {...(reduceMotion ? {} : { exit: { opacity: 0, y: -6 } })}
              className="mt-4 flex items-center gap-2 rounded-2xl border border-[var(--color-success)]/25 bg-[var(--color-success-soft)] px-4 py-2.5 text-xs font-bold text-[var(--color-success)]"
            >
              <BookmarkCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('daily.templateSaved')}</span>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Hourly Timeline Blocks */}
        <div className="mt-5">
          {blocks.length === 0 ? (
            <EmptyState
              icon={<CalendarClock className="h-5 w-5" />}
              message={t('daily.emptyMessage')}
              action={
                <Button size="sm" onClick={openAddModal}>
                  {t('daily.addBlock')}
                </Button>
              }
            />
          ) : (
            <div className="flex flex-col gap-2.5">
              {blocks.map((block) => (
                <motion.div
                  key={block.id}
                  layout={!reduceMotion}
                  className={`flex flex-col gap-3 rounded-2xl border p-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                    block.isCompleted
                      ? 'border-[var(--color-primary-vivid)]/20 bg-[var(--color-primary-soft)]/30'
                      : 'border-[var(--glass-border)] bg-white/85'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <motion.button
                      type="button"
                      {...(reduceMotion ? {} : { whileTap: { scale: 0.9 } })}
                      onClick={() =>
                        toggleBlockMutation.mutate({
                          blockId: block.id,
                          isCompleted: !block.isCompleted,
                        })
                      }
                      aria-label={block.title}
                      aria-pressed={block.isCompleted}
                      className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                        block.isCompleted
                          ? 'brand-gradient-bg border-transparent text-white shadow-sm'
                          : 'border-[var(--glass-border)] bg-white text-transparent hover:border-[var(--color-primary-vivid)]'
                      }`}
                    >
                      <Check className="h-4 w-4" />
                    </motion.button>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-[var(--bg-canvas)] px-2 py-0.5 text-xs font-extrabold text-[var(--color-primary)] tabular-nums">
                          {block.startTime} – {block.endTime}
                        </span>
                        <h3
                          className={`text-sm font-bold ${
                            block.isCompleted
                              ? 'line-through text-[var(--text-muted)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {block.title}
                        </h3>
                      </div>

                      {block.notes ? (
                        <p className="mt-1 text-xs text-[var(--text-muted)]">{block.notes}</p>
                      ) : null}

                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <Badge tone={PILLAR_BADGE_TONE[block.linkedPillar]}>
                          <Link2 className="h-3 w-3" aria-hidden="true" />
                          <span>{t(`daily.pillars.${block.linkedPillar}`)}</span>
                        </Badge>

                        {block.linkedPillar !== 'none' ? (
                          <Badge tone="neutral">{t(`daily.actions.${block.linkedAction}`)}</Badge>
                        ) : null}

                        {block.pillarCredited ? (
                          <Badge tone="rose">{t('daily.creditedBadge')}</Badge>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(block)}
                      aria-label={t('daily.editBlock')}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)] bg-transparent border-0 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteBlockMutation.mutate(block.id)}
                      aria-label={t('daily.form.cancel')}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)] bg-transparent border-0 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </GlassCard>

      {/* Add / Edit Time-Block Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBlock ? t('daily.editBlock') : t('daily.addBlock')}
      >
        <form onSubmit={handleSubmitBlock} className="flex flex-col gap-4">
          {formError ? (
            <p role="alert" className="text-xs font-semibold text-[var(--color-danger)]">
              {formError}
            </p>
          ) : null}

          <Input
            label={t('daily.form.title')}
            placeholder={t('daily.form.titlePlaceholder')}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label={t('daily.form.startTime')}
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />
            <Input
              label={t('daily.form.endTime')}
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5 text-start">
            <span className="text-sm font-semibold text-[var(--text-primary)]">
              {t('daily.form.linkedPillar')}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PILLAR_OPTIONS.map((pillarKey) => {
                const selected = linkedPillar === pillarKey;
                return (
                  <button
                    key={pillarKey}
                    type="button"
                    onClick={() => handlePillarChange(pillarKey)}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                      selected
                        ? 'brand-gradient-bg text-white shadow-sm'
                        : 'border border-[var(--glass-border)] bg-white text-[var(--text-secondary)] hover:border-[var(--color-primary)]/40'
                    }`}
                  >
                    {t(`daily.pillars.${pillarKey}`)}
                  </button>
                );
              })}
            </div>
          </div>

          {linkedPillar !== 'none' ? (
            <label className="flex flex-col gap-1.5 text-start">
              <span className="text-sm font-semibold text-[var(--text-primary)]">
                {t('daily.form.linkedAction')}
              </span>
              <select
                value={linkedAction}
                onChange={(e) => setLinkedAction(e.target.value as LinkedAction)}
                className="min-h-11 rounded-xl border border-[var(--glass-border)] bg-white px-3 text-sm text-[var(--text-primary)]"
              >
                {ACTIONS_BY_PILLAR[linkedPillar].map((actionKey) => (
                  <option key={actionKey} value={actionKey}>
                    {t(`daily.actions.${actionKey}`)}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <Input
            label={t('daily.form.notes')}
            placeholder={t('daily.form.notesPlaceholder')}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />

          <div className="mt-2 flex items-center justify-end gap-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              {t('daily.form.cancel')}
            </Button>
            <Button
              type="submit"
              isLoading={addBlockMutation.isPending || updateBlockMutation.isPending}
            >
              {editingBlock ? t('daily.form.update') : t('daily.form.save')}
            </Button>
          </div>
        </form>
      </Modal>
    </section>
  );
}

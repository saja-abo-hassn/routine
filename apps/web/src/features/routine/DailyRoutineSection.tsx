import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { LinkedAction, LinkedPillar } from '@routine/shared';
import { BookmarkCheck, Link2, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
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
  work: ['task', 'appointment', 'general'],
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

const MIN_NOTEBOOK_LINES = 8;

function ThinBowSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 88 38"
      fill="none"
      className={className}
      aria-hidden="true"
      data-testid="routine-book-bow"
    >
      <path
        d="M44 19 C 34 6, 12 4, 11 16 C 10 27, 29 27, 44 19 Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M44 19 C 54 6, 76 4, 77 16 C 78 27, 59 27, 44 19 Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M38 18 C 30 14, 19 14, 16 17"
        stroke="currentColor"
        strokeWidth="0.95"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M50 18 C 58 14, 69 14, 72 17"
        stroke="currentColor"
        strokeWidth="0.95"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M42 20 C 37 26, 30 31, 24 34"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path
        d="M46 20 C 51 26, 58 31, 64 34"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <ellipse cx="44" cy="19" rx="3.4" ry="3.1" stroke="currentColor" strokeWidth="1.35" />
    </svg>
  );
}

function ThinHeartSvg({
  className = '',
  testId,
}: {
  className?: string;
  testId?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 22"
      fill="none"
      className={className}
      aria-hidden="true"
      {...(testId ? { 'data-testid': testId } : {})}
    >
      <path
        d="M12 19.6 C 12 19.6, 3 13.8, 3 7.6 C 3 4.4, 5.5 2.2, 8.3 2.2 C 10.1 2.2, 11.4 3.2, 12 4.4 C 12.6 3.2, 13.9 2.2, 15.7 2.2 C 18.5 2.2, 21 4.4, 21 7.6 C 21 13.8, 12 19.6, 12 19.6 Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HandDrawnCheckboxSvg({
  checked,
  className = '',
}: {
  checked: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      className={`h-6 w-6 overflow-visible ${className}`}
      aria-hidden="true"
    >
      <path
        d="M5.5 6.2 C 11 5.4, 17.5 5.6, 22.3 6.1 C 22.8 11.5, 22.6 17.2, 22.1 22.4 C 16.8 22.9, 10.6 22.7, 5.7 22.2 C 5.2 16.8, 5.1 11.2, 5.5 6.2 Z"
        fill={checked ? 'color-mix(in srgb, var(--color-accent-soft) 55%, transparent)' : 'none'}
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {checked ? (
        <path
          d="M7.5 14.5 L 12.2 19.2 L 24.5 5.5"
          stroke="var(--book-pen-accent)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          className="anim-draw-stroke"
        />
      ) : null}
    </svg>
  );
}

interface DailyRoutineSectionProps {
  initialRoutine?: DailyRoutineDto | undefined;
  deferInitialFetch?: boolean | undefined;
}

export function DailyRoutineSection({
  initialRoutine,
  deferInitialFetch = false,
}: DailyRoutineSectionProps) {
  const { t, i18n } = useTranslation('routine');
  const user = useAuthStore((state) => state.user);
  const storeLang = useUiStore((state) => state.language);
  const language = i18n.language === 'ar' ? 'ar' : storeLang;
  const queryClient = useQueryClient();

  useEffect(() => {
    if (language !== 'en' || typeof document === 'undefined') return;
    if (document.querySelector('link[data-routine-en-book-fonts="1"]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.dataset.routineEnBookFonts = '1';
    link.href =
      'https://fonts.googleapis.com/css2?family=Caveat:wght@600&family=Cormorant+Garamond:wght@600;700&display=swap';
    document.head.appendChild(link);
  }, [language]);

  const fallbackToday = getTodayDateKey(user?.timezone);

  const todayQuery = useQuery({
    queryKey: queryKeys.routine.today,
    queryFn: routineApi.getToday,
    enabled: !deferInitialFetch && !initialRoutine,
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

  const syncAllRelatedQueries = (monthKey?: string) => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.routine.today });
    void queryClient.invalidateQueries({ queryKey: queryKeys.routine.byDate(activeDateKey) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary(activeDateKey) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.streaks.months });
    if (monthKey) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.streaks.month(monthKey) });
    } else {
      void queryClient.invalidateQueries({ queryKey: ['streaks', 'month'] });
    }
    void queryClient.invalidateQueries({ queryKey: ['pillars'] });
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
      syncAllRelatedQueries(res.streak.monthKey);
    },
  });

  const isEditingSyncedEntity = Boolean(editingBlock?.linkedEntityId);

  const updateBlockMutation = useMutation({
    mutationFn: () =>
      routineApi.updateBlock(activeDateKey, editingBlock!.id, {
        title: title.trim(),
        startTime,
        endTime,
        notes: notes.trim() || null,
        ...(isEditingSyncedEntity ? {} : { linkedPillar, linkedAction }),
      }),
    onSuccess: (res) => {
      setModalOpen(false);
      setEditingBlock(null);
      syncAllRelatedQueries(res.streak.monthKey);
    },
  });

  const deleteBlockMutation = useMutation({
    mutationFn: (blockId: string) => routineApi.deleteBlock(activeDateKey, blockId),
    onSuccess: (res) => {
      syncAllRelatedQueries(res.streak.monthKey);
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
      syncAllRelatedQueries(res.streak.monthKey);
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
  const blankLineCount = Math.max(3, MIN_NOTEBOOK_LINES - blocks.length);

  return (
    <section aria-label={t('daily.title')} className="flex flex-col gap-4">
      <span className="sr-only">{t('daily.title')}</span>

      <div className="routine-book-frame">
        <article className="routine-book-page text-start">
          <div className="routine-book-grain" aria-hidden="true" />

          <div className="relative z-[2] flex flex-col">
            {/* Editorial Book Header */}
            <header className="flex flex-col items-center text-center">
              <ThinBowSvg className="h-8 w-[4.5rem] text-[var(--book-accent-ink)] opacity-90" />
              <h2 className="routine-book-heading m-0 mt-1 text-3xl text-[var(--book-ink)] sm:text-4xl">
                {t('daily.bookHeading')}
              </h2>
              <p
                dir="ltr"
                className="routine-book-subheading m-0 mt-1 text-xs text-[var(--book-primary-ink)] opacity-90 sm:text-sm"
              >
                {t('daily.bookSubheading')}
              </p>
              <ThinHeartSvg
                className="mt-2 h-4 w-4 text-[var(--book-accent-ink)]"
                testId="routine-book-heart-top"
              />
            </header>

            {/* Auto-Filled Date Line & Controls */}
            <div className="mt-5 flex flex-col gap-3 border-b border-[var(--book-rule-strong)] pb-3 sm:flex-row sm:items-end sm:justify-between">
              <p
                data-testid="routine-book-date-line"
                className="m-0 flex flex-wrap items-baseline gap-2 text-start text-[var(--book-ink)]"
              >
                <span className="routine-book-date text-sm font-semibold text-[var(--book-ink-muted)] sm:text-base">
                  {t('daily.dateLabel')}:
                </span>
                <span className="routine-book-date-value text-[var(--book-ink)] tabular-nums">
                  {formatReadableDate(activeDateKey, language)}
                </span>
              </p>

              <div className="flex flex-wrap items-center gap-2">
                {blocks.length > 0 ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    className="w-full sm:w-auto"
                    isLoading={saveTemplateMutation.isPending}
                    onClick={() => saveTemplateMutation.mutate()}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <BookmarkCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{t('daily.saveTemplate')}</span>
                    </span>
                  </Button>
                ) : null}

                <Button size="sm" className="w-full sm:w-auto" onClick={openAddModal}>
                  <span className="inline-flex items-center gap-1.5">
                    <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t('daily.addBlock')}</span>
                  </span>
                </Button>
              </div>
            </div>

            {/* Subtle Progress Strip */}
            <div className="mt-3">
              <div className="mb-1.5 flex items-center justify-between text-xs font-bold tabular-nums">
                <span className="text-[var(--book-ink-muted)]">
                  {t('daily.progressLabel', { completed: completedCount, total: totalCount })}
                </span>
                <span className="text-[var(--book-primary-ink)]">{completionPercent}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--book-track)]">
                <div
                  className="brand-gradient-bg h-full w-full origin-left rtl:origin-right rounded-full transition-transform duration-300 ease-out"
                  style={{ transform: `scaleX(${Math.min(1, Math.max(0, completionPercent / 100))})` }}
                />
              </div>
            </div>

            {/* Live Feedback Banners */}
            {creditBannerPillar ? (
              <div className="anim-fade-in mt-4 flex items-center gap-2 rounded-2xl border border-[var(--color-accent)]/25 bg-[var(--color-accent-soft)]/70 px-4 py-2.5 text-xs font-bold text-[var(--color-accent)]">
                <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {t('daily.creditedBanner', {
                    pillar: t(`daily.pillars.${creditBannerPillar}`),
                  })}
                </span>
              </div>
            ) : null}

            {templateBanner ? (
              <div className="anim-fade-in mt-4 flex items-center gap-2 rounded-2xl border border-[var(--color-success)]/25 bg-[var(--color-success-soft)] px-4 py-2.5 text-xs font-bold text-[var(--color-success)]">
                <BookmarkCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t('daily.templateSaved')}</span>
              </div>
            ) : null}

            {/* Ruled To-Do List Body */}
            <div className="mt-4">
              {blocks.length === 0 ? (
                <div className="routine-book-empty-line flex flex-col items-start justify-center gap-3 py-3 text-start sm:flex-row sm:items-center sm:justify-between">
                  <p className="m-0 text-sm text-[var(--book-ink-muted)]">
                    {t('daily.emptyMessage')}
                  </p>
                  <Button size="sm" onClick={openAddModal}>
                    <span className="inline-flex items-center gap-1.5">
                      <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{t('daily.addBlock')}</span>
                    </span>
                  </Button>
                </div>
              ) : (
                <ul className="m-0 flex list-none flex-col p-0">
                  {blocks.map((block) => (
                    <li
                      key={block.id}
                      className="border-b border-[var(--book-rule)]"
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            toggleBlockMutation.mutate({
                              blockId: block.id,
                              isCompleted: !block.isCompleted,
                            })
                          }
                          aria-label={block.title}
                          aria-pressed={block.isCompleted}
                          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-0 bg-transparent p-0 text-[var(--book-primary-ink)] transition-[transform,background-color] duration-150 active:scale-95 hover:bg-[var(--color-primary-soft)]/30 cursor-pointer"
                        >
                          <HandDrawnCheckboxSvg checked={block.isCompleted} />
                        </button>

                        <div className="min-w-0 flex-1">
                          <h3
                            className={`routine-book-task-text m-0 min-w-0 ${
                              block.isCompleted
                                ? 'routine-book-task-completed'
                                : 'text-[var(--book-ink)]'
                            }`}
                          >
                            {block.title}
                          </h3>

                          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 pt-0.5">
                            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                              <span className="text-xs font-semibold text-[var(--book-primary-ink)] opacity-90 tabular-nums">
                                {block.startTime} – {block.endTime}
                              </span>

                              <Badge tone={PILLAR_BADGE_TONE[block.linkedPillar]}>
                                <Link2 className="h-3 w-3" aria-hidden="true" />
                                <span>{t(`daily.pillars.${block.linkedPillar}`)}</span>
                              </Badge>

                              {block.linkedPillar !== 'none' ? (
                                <Badge tone="neutral">
                                  {t(`daily.actions.${block.linkedAction}`)}
                                </Badge>
                              ) : null}

                              {block.pillarCredited ? (
                                <Badge tone="rose">{t('daily.creditedBadge')}</Badge>
                              ) : null}

                              {block.notes ? (
                                <p className="m-0 w-full break-words text-xs text-[var(--book-ink-muted)]">
                                  {block.notes}
                                </p>
                              ) : null}
                            </div>

                            <div className="flex shrink-0 items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => openEditModal(block)}
                                aria-label={t('daily.editBlock')}
                                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-0 bg-transparent text-[var(--book-ink-muted)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)] cursor-pointer"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteBlockMutation.mutate(block.id)}
                                aria-label={t('daily.deleteBlock')}
                                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-0 bg-transparent text-[var(--book-ink-muted)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)] cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {/* Blank Ruled Filler Lines */}
              <div
                className="flex flex-col"
                aria-hidden="true"
                data-testid="routine-book-blank-lines"
              >
                {Array.from({ length: blankLineCount }, (_, idx) => (
                  <div key={`blank-line-${idx}`} className="routine-book-blank-line">
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center text-[var(--book-primary-ink)] opacity-30">
                      <HandDrawnCheckboxSvg checked={false} />
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Two-Lines & Heart Ornament */}
            <div
              className="mt-6 flex items-center justify-center gap-3 px-4"
              aria-hidden="true"
              data-testid="routine-book-footer-ornament"
            >
              <span className="h-px flex-1 bg-[var(--book-rule-strong)]" />
              <ThinHeartSvg className="h-4 w-4 shrink-0 text-[var(--book-accent-ink)]" />
              <span className="h-px flex-1 bg-[var(--book-rule-strong)]" />
            </div>
          </div>
        </article>
      </div>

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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
            {isEditingSyncedEntity ? (
              <p className="text-xs font-medium text-[var(--color-primary)]">
                {t('daily.linkedHint')}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {PILLAR_OPTIONS.map((pillarKey) => {
                const selected = linkedPillar === pillarKey;
                return (
                  <button
                    key={pillarKey}
                    type="button"
                    disabled={isEditingSyncedEntity}
                    onClick={() => handlePillarChange(pillarKey)}
                    className={`min-h-11 rounded-full px-3.5 py-2 text-xs font-bold transition-all ${
                      isEditingSyncedEntity ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'
                    } ${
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
                disabled={isEditingSyncedEntity}
                onChange={(e) => setLinkedAction(e.target.value as LinkedAction)}
                className="min-h-11 rounded-xl border border-[var(--glass-border)] bg-white px-3 text-sm text-[var(--text-primary)] disabled:opacity-75"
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

          <div className="mt-2 flex flex-wrap-reverse items-center justify-end gap-2">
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

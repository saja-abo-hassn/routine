import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CareCategory } from '@routine/shared';
import {
  Check,
  Droplets,
  HeartHandshake,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { GlassCard } from '../../../components/ui/GlassCard';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { PillarPageHeader } from '../../../components/ui/PillarPageHeader';
import { ProgressRing } from '../../../components/ui/ProgressRing';
import { getTodayDateKey } from '../../../lib/date';
import { queryKeys } from '../../../lib/queryKeys';
import { useAuthStore } from '../../../stores/authStore';
import { selfCareApi, type CareRoutineDto } from '../pillarsApi';
import { invalidateRoutineSync } from '../syncQueries';

const CATEGORIES: readonly CareCategory[] = ['skincare', 'haircare', 'bodycare'];

export function SelfCarePage() {
  const { t } = useTranslation('pillars');
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();

  const today = getTodayDateKey(user?.timezone);
  const [selectedCategory, setSelectedCategory] = useState<'all' | CareCategory>('all');

  // Queries
  const dailyLogsQuery = useQuery({
    queryKey: queryKeys.selfCare.dailyLogs(today),
    queryFn: () => selfCareApi.getDailyLogs(today),
  });

  const waterQuery = useQuery({
    queryKey: queryKeys.selfCare.water(today),
    queryFn: () => selfCareApi.getWater(today),
  });

  // Water state & mutations
  const [targetMlInput, setTargetMlInput] = useState('2500');
  const [customMlInput, setCustomMlInput] = useState('350');

  useEffect(() => {
    if (waterQuery.data?.targetMl) {
      setTargetMlInput(String(waterQuery.data.targetMl));
    }
  }, [waterQuery.data?.targetMl]);

  const invalidateSelfCare = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.selfCare.dailyLogs(today) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.selfCare.water(today) });
    void queryClient.invalidateQueries({ queryKey: ['pillars', 'selfCare', 'routines'] });
    invalidateRoutineSync(queryClient);
  };

  const logWaterMutation = useMutation({
    mutationFn: (amountMl: number) => selfCareApi.logWater(today, amountMl),
    onSuccess: invalidateSelfCare,
  });

  const updateWaterMutation = useMutation({
    mutationFn: (payload: { targetMl?: number; action?: 'undo' }) =>
      selfCareApi.updateWater(today, payload),
    onSuccess: invalidateSelfCare,
  });

  // Routine builder form state
  const [routineTitle, setRoutineTitle] = useState('');
  const [routineCategory, setRoutineCategory] = useState<CareCategory>('skincare');
  const [stepDraft, setStepDraft] = useState('');
  const [stepsList, setStepsList] = useState<{ title: string; timeSlot: 'am' | 'pm' | 'any' }[]>([]);
  const [stepSlot, setStepSlot] = useState<'am' | 'pm' | 'any'>('am');

  const createRoutineMutation = useMutation({
    mutationFn: (finalSteps: { title: string; timeSlot: 'am' | 'pm' | 'any' }[]) =>
      selfCareApi.createRoutine({
        category: routineCategory,
        title: routineTitle.trim(),
        frequency: 'daily',
        daysOfWeek: [],
        steps: finalSteps.map((s, order) => ({ ...s, order })),
        isActive: true,
      }),
    onSuccess: () => {
      setRoutineTitle('');
      setStepsList([]);
      setStepDraft('');
      invalidateSelfCare();
    },
  });

  // Edit routine modal state
  const [editingRoutine, setEditingRoutine] = useState<CareRoutineDto | null>(null);
  const [editRoutineTitle, setEditRoutineTitle] = useState('');
  const [editSteps, setEditSteps] = useState<
    { id?: string; title: string; timeSlot: 'am' | 'pm' | 'any' }[]
  >([]);
  const [editNewStepTitle, setEditNewStepTitle] = useState('');
  const [editNewStepSlot, setEditNewStepSlot] = useState<'am' | 'pm' | 'any'>('am');

  const openEditRoutineModal = (routine: CareRoutineDto) => {
    setEditingRoutine(routine);
    setEditRoutineTitle(routine.title);
    setEditSteps(
      routine.steps.map((s) => ({ id: s.id, title: s.title, timeSlot: s.timeSlot })),
    );
    setEditNewStepTitle('');
    setEditNewStepSlot('am');
  };

  const updateRoutineMutation = useMutation({
    mutationFn: () =>
      selfCareApi.updateRoutine(editingRoutine!.id, {
        title: editRoutineTitle.trim(),
        steps: editSteps
          .filter((s) => s.title.trim())
          .map((s, order) => ({
            ...(s.id ? { id: s.id } : {}),
            title: s.title.trim(),
            timeSlot: s.timeSlot,
            order,
          })),
      }),
    onSuccess: () => {
      setEditingRoutine(null);
      invalidateSelfCare();
    },
  });

  const toggleStepMutation = useMutation({
    mutationFn: (payload: { routineId: string; stepId: string; completed: boolean }) =>
      selfCareApi.toggleStep(today, payload),
    onSuccess: invalidateSelfCare,
  });

  const deleteRoutineMutation = useMutation({
    mutationFn: (id: string) => selfCareApi.deleteRoutine(id),
    onSuccess: invalidateSelfCare,
  });

  const handleAddDraftStep = () => {
    if (!stepDraft.trim()) return;
    setStepsList((prev) => [...prev, { title: stepDraft.trim(), timeSlot: stepSlot }]);
    setStepDraft('');
  };

  const handleCreateRoutine = (event: FormEvent) => {
    event.preventDefault();
    const finalSteps =
      stepsList.length > 0
        ? stepsList
        : stepDraft.trim()
          ? [{ title: stepDraft.trim(), timeSlot: stepSlot }]
          : [];
    if (!routineTitle.trim() || finalSteps.length === 0) return;

    createRoutineMutation.mutate(finalSteps);
  };

  const water = waterQuery.data;
  const visibleRoutines = (dailyLogsQuery.data?.routines ?? []).filter(
    (r) => selectedCategory === 'all' || r.category === selectedCategory,
  );

  return (
    <div className="flex flex-col gap-6">
      <PillarPageHeader
        icon={<HeartHandshake className="h-5 w-5" />}
        title={t('selfCare.title')}
        subtitle={t('selfCare.subtitle')}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Daily Water Intake + Routine Builder */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          <GlassCard className="p-4 sm:p-5 text-start">
            <div className="flex flex-wrap items-center gap-4">
              <ProgressRing value={water?.percentage ?? 0} size={96} strokeWidth={9} />
              <div className="min-w-0 flex-1">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--text-primary)]">
                  <Droplets className="h-4 w-4 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
                  <span>{t('selfCare.water.title')}</span>
                </h2>
                <p className="mt-1 text-sm font-bold text-[var(--color-primary)] tabular-nums">
                  {t('selfCare.water.consumed', {
                    consumed: water?.consumedMl ?? 0,
                    target: water?.targetMl ?? 2500,
                  })}
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-muted)] tabular-nums">
                  {water && water.remainingMl === 0
                    ? t('selfCare.water.goalReached')
                    : t('selfCare.water.remaining', { remaining: water?.remainingMl ?? 2500 })}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {[250, 500].map((ml) => (
                <Button
                  key={ml}
                  size="sm"
                  onClick={() => logWaterMutation.mutate(ml)}
                  isLoading={logWaterMutation.isPending}
                >
                  {t('selfCare.water.quickAdd', { ml })}
                </Button>
              ))}
              {water && water.entries.length > 0 ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => updateWaterMutation.mutate({ action: 'undo' })}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('selfCare.water.undo')}</span>
                </Button>
              ) : null}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const ml = Number(customMlInput);
                if (ml >= 50 && ml <= 2000) logWaterMutation.mutate(ml);
              }}
              className="mt-4 flex flex-wrap gap-2"
            >
              <input
                type="number"
                min={50}
                max={2000}
                step={50}
                value={customMlInput}
                onChange={(e) => setCustomMlInput(e.target.value)}
                aria-label={t('selfCare.water.customMl')}
                className="min-h-11 min-w-0 flex-1 sm:flex-initial sm:w-28 rounded-xl border border-[var(--glass-border)] bg-white px-3 text-sm tabular-nums"
              />
              <Button type="submit" size="sm" variant="secondary">
                {t('common.add')}
              </Button>
            </form>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const target = Number(targetMlInput);
                if (target >= 500 && target <= 8000) {
                  updateWaterMutation.mutate({ targetMl: target });
                }
              }}
              className="mt-4 flex flex-wrap items-end gap-2 border-t border-[var(--glass-border)] pt-4"
            >
              <div className="min-w-0 flex-1">
                <Input
                  label={t('selfCare.water.targetMl')}
                  type="number"
                  min={500}
                  max={8000}
                  step={100}
                  value={targetMlInput}
                  onChange={(e) => setTargetMlInput(e.target.value)}
                />
              </div>
              <Button type="submit" size="md" variant="secondary">
                {t('selfCare.water.updateTarget')}
              </Button>
            </form>
          </GlassCard>

          {/* Custom Routine Builder */}
          <GlassCard className="p-4 sm:p-5 text-start">
            <h2 className="mb-3 text-base font-extrabold text-[var(--text-primary)]">
              {t('selfCare.routines.builderTitle')}
            </h2>

            <form onSubmit={handleCreateRoutine} className="flex flex-col gap-3">
              <label className="flex flex-col gap-1 text-start">
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  {t('selfCare.routines.category')}
                </span>
                <select
                  value={routineCategory}
                  onChange={(e) => setRoutineCategory(e.target.value as CareCategory)}
                  className="min-h-11 rounded-xl border border-[var(--glass-border)] bg-white px-3 text-sm"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {t(`selfCare.routines.categories.${cat}`)}
                    </option>
                  ))}
                </select>
              </label>

              <Input
                label={t('selfCare.routines.routineName')}
                placeholder={t('selfCare.routines.routineNamePlaceholder')}
                value={routineTitle}
                onChange={(e) => setRoutineTitle(e.target.value)}
                required
              />

              <div className="flex flex-col gap-2">
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  {t('selfCare.routines.steps')}
                </span>
                {stepsList.map((s, idx) => (
                  <div
                    key={`${s.title}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-canvas)] ps-3 pe-1 py-1 text-xs"
                  >
                    <span className="min-w-0 break-words font-medium">
                      {s.title} ({t(`selfCare.routines.timeSlot.${s.timeSlot}`)})
                    </span>
                    <button
                      type="button"
                      onClick={() => setStepsList((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={t('common.delete')}
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base text-[var(--text-muted)] hover:text-[var(--color-danger)] bg-transparent border-0 cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}

                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={stepDraft}
                    onChange={(e) => setStepDraft(e.target.value)}
                    placeholder={t('selfCare.routines.stepPlaceholder')}
                    className="min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--glass-border)] bg-white px-3 text-xs"
                  />
                  <div className="flex gap-2">
                    <select
                      value={stepSlot}
                      onChange={(e) => setStepSlot(e.target.value as 'am' | 'pm' | 'any')}
                      aria-label={t('selfCare.routines.steps')}
                      className="min-h-11 flex-1 sm:flex-initial rounded-xl border border-[var(--glass-border)] bg-white px-2.5 text-xs"
                    >
                      <option value="am">{t('selfCare.routines.timeSlot.am')}</option>
                      <option value="pm">{t('selfCare.routines.timeSlot.pm')}</option>
                      <option value="any">{t('selfCare.routines.timeSlot.any')}</option>
                    </select>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      aria-label={t('selfCare.routines.addStep')}
                      onClick={handleAddDraftStep}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>

              <Button type="submit" isLoading={createRoutineMutation.isPending} className="mt-1">
                {t('common.add')}
              </Button>
            </form>
          </GlassCard>
        </div>

        {/* Right Column: Today's Checklist */}
        <GlassCard className="p-4 sm:p-5 text-start lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                {t('selfCare.routines.todayChecklist')}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)] tabular-nums">
                {dailyLogsQuery.data?.completedStepsCount ?? 0} /{' '}
                {dailyLogsQuery.data?.totalStepsCount ?? 0} ({dailyLogsQuery.data?.progressPercent ?? 0}%)
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {(['all', ...CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-11 min-w-11 rounded-full px-4 py-2 text-xs font-bold cursor-pointer ${
                    selectedCategory === cat
                      ? 'brand-gradient-bg text-white'
                      : 'border border-[var(--glass-border)] bg-white text-[var(--text-secondary)]'
                  }`}
                >
                  {cat === 'all' ? t('common.all') : t(`selfCare.routines.categories.${cat}`)}
                </button>
              ))}
            </div>
          </div>

          {visibleRoutines.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="h-5 w-5" />}
              message={t('selfCare.routines.empty')}
            />
          ) : (
            <div className="flex flex-col gap-4">
              {visibleRoutines.map((routine) => (
                <div
                  key={routine.id}
                  className="rounded-2xl border border-[var(--glass-border)] bg-white/80 p-3.5 sm:p-4"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <h3 className="break-words text-sm font-extrabold text-[var(--text-primary)]">
                        {routine.title}
                      </h3>
                      <Badge tone="rose">
                        {t(`selfCare.routines.categories.${routine.category}`)}
                      </Badge>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditRoutineModal(routine)}
                        aria-label={t('selfCare.routines.editTitle')}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)] bg-transparent border-0 cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteRoutineMutation.mutate(routine.id)}
                        aria-label={t('common.delete')}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)] bg-transparent border-0 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    {routine.steps.map((step) => {
                      const done = Boolean(step.completed);
                      return (
                        <button
                          key={step.id}
                          type="button"
                          onClick={() =>
                            toggleStepMutation.mutate({
                              routineId: routine.id,
                              stepId: step.id,
                              completed: !done,
                            })
                          }
                          className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-[var(--glass-border)] bg-white px-3 py-2 text-start cursor-pointer hover:border-[var(--color-primary-vivid)]/40"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            <span
                              className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                                done
                                  ? 'brand-gradient-bg border-transparent text-white'
                                  : 'border-[var(--glass-border)] text-transparent'
                              }`}
                            >
                              <Check className="h-3.5 w-3.5" />
                            </span>
                            <span
                              className={`min-w-0 break-words text-sm font-medium ${
                                done
                                  ? 'line-through text-[var(--text-muted)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {step.title}
                            </span>
                          </div>
                          <Badge tone="neutral" className="shrink-0">
                            {t(`selfCare.routines.timeSlot.${step.timeSlot}`)}
                          </Badge>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Edit Care Routine Modal */}
      <Modal
        open={Boolean(editingRoutine)}
        onClose={() => setEditingRoutine(null)}
        title={t('selfCare.routines.editTitle')}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!editRoutineTitle.trim() || editSteps.filter((s) => s.title.trim()).length === 0) {
              return;
            }
            updateRoutineMutation.mutate();
          }}
          className="flex flex-col gap-4"
        >
          <Input
            label={t('selfCare.routines.routineName')}
            value={editRoutineTitle}
            onChange={(e) => setEditRoutineTitle(e.target.value)}
            required
          />

          <div className="flex flex-col gap-2 text-start">
            <span className="text-sm font-semibold text-[var(--text-primary)]">
              {t('selfCare.routines.steps')}
            </span>
            {editSteps.map((step, index) => (
              <div key={step.id ?? `new-${index}`} className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={step.title}
                  onChange={(e) =>
                    setEditSteps((prev) =>
                      prev.map((item, i) =>
                        i === index ? { ...item, title: e.target.value } : item,
                      ),
                    )
                  }
                  className="min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--glass-border)] bg-white px-3 text-sm"
                />
                <select
                  value={step.timeSlot}
                  onChange={(e) =>
                    setEditSteps((prev) =>
                      prev.map((item, i) =>
                        i === index
                          ? { ...item, timeSlot: e.target.value as 'am' | 'pm' | 'any' }
                          : item,
                      ),
                    )
                  }
                  className="min-h-11 rounded-xl border border-[var(--glass-border)] bg-white px-2.5 text-xs"
                >
                  <option value="am">{t('selfCare.routines.timeSlot.am')}</option>
                  <option value="pm">{t('selfCare.routines.timeSlot.pm')}</option>
                  <option value="any">{t('selfCare.routines.timeSlot.any')}</option>
                </select>
                {editSteps.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => setEditSteps((prev) => prev.filter((_, i) => i !== index))}
                    aria-label={t('common.delete')}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)] bg-transparent border-0 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
            ))}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <input
                type="text"
                value={editNewStepTitle}
                onChange={(e) => setEditNewStepTitle(e.target.value)}
                placeholder={t('selfCare.routines.stepPlaceholder')}
                className="min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--glass-border)] bg-white px-3 text-xs"
              />
              <select
                value={editNewStepSlot}
                onChange={(e) => setEditNewStepSlot(e.target.value as 'am' | 'pm' | 'any')}
                className="min-h-11 rounded-xl border border-[var(--glass-border)] bg-white px-2 text-xs"
              >
                <option value="am">{t('selfCare.routines.timeSlot.am')}</option>
                <option value="pm">{t('selfCare.routines.timeSlot.pm')}</option>
                <option value="any">{t('selfCare.routines.timeSlot.any')}</option>
              </select>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                aria-label={t('selfCare.routines.addStep')}
                onClick={() => {
                  if (!editNewStepTitle.trim()) return;
                  setEditSteps((prev) => [
                    ...prev,
                    { title: editNewStepTitle.trim(), timeSlot: editNewStepSlot },
                  ]);
                  setEditNewStepTitle('');
                }}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap-reverse justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditingRoutine(null)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" isLoading={updateRoutineMutation.isPending}>
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

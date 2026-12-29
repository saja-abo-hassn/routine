import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MealSlotKey, WorkoutType } from '@routine/shared';
import {
  Activity,
  Check,
  Dumbbell,
  ExternalLink,
  HeartPulse,
  Pencil,
  PlayCircle,
  Plus,
  Scale,
  Trash2,
  Utensils,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { GlassCard } from '../../../components/ui/GlassCard';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { PaginationBar } from '../../../components/ui/PaginationBar';
import { PillarPageHeader } from '../../../components/ui/PillarPageHeader';
import { ProgressRing } from '../../../components/ui/ProgressRing';
import { getMonthKey, getTodayDateKey } from '../../../lib/date';
import { queryKeys } from '../../../lib/queryKeys';
import { useAuthStore } from '../../../stores/authStore';
import { healthApi, type MealSlotDto, type WorkoutItem } from '../pillarsApi';
import { invalidateRoutineSync } from '../syncQueries';

type HealthTab = 'meals' | 'workouts' | 'metrics';

const MEAL_SLOT_KEYS: readonly MealSlotKey[] = [
  'breakfast',
  'lunch',
  'dinner',
  'snack1',
  'snack2',
];

const WORKOUT_TYPES: readonly WorkoutType[] = [
  'strength',
  'cardio',
  'walking',
  'pilates',
  'yoga',
  'hiit',
  'other',
];
const PAGE_SIZE = 12;

function isSafeHttpUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function HealthPage() {
  const { t } = useTranslation('pillars');
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();

  const today = getTodayDateKey(user?.timezone);
  const [activeTab, setActiveTab] = useState<HealthTab>('meals');
  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedMonth, setSelectedMonth] = useState(getMonthKey(today));
  const [workoutsPage, setWorkoutsPage] = useState(1);
  const [weightsPage, setWeightsPage] = useState(1);

  useEffect(() => {
    setWorkoutsPage(1);
    setWeightsPage(1);
  }, [selectedMonth, selectedDate]);

  // Queries (tab-gated to avoid redundant requests on initial load)
  const profileQuery = useQuery({
    queryKey: queryKeys.health.profile,
    queryFn: healthApi.getProfile,
    enabled: activeTab === 'workouts' || activeTab === 'metrics',
  });

  const mealsQuery = useQuery({
    queryKey: queryKeys.health.meals(selectedDate),
    queryFn: () => healthApi.getMeals(selectedDate),
    enabled: activeTab === 'meals',
  });

  const workoutsQuery = useQuery({
    queryKey: queryKeys.health.workouts(selectedMonth, selectedDate),
    queryFn: () => healthApi.listWorkouts(selectedMonth, selectedDate),
    enabled: activeTab === 'workouts',
  });

  const weightsQuery = useQuery({
    queryKey: queryKeys.health.weights(selectedMonth),
    queryFn: () => healthApi.getWeights(selectedMonth),
    enabled: activeTab === 'metrics',
  });

  // Meals draft inputs per slot
  const [mealInputs, setMealInputs] = useState<Record<MealSlotKey, string>>({
    breakfast: '',
    lunch: '',
    dinner: '',
    snack1: '',
    snack2: '',
  });

  const mealsMutation = useMutation({
    mutationFn: (payload: Parameters<typeof healthApi.upsertMeals>[1]) =>
      healthApi.upsertMeals(selectedDate, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.health.meals(selectedDate) });
      invalidateRoutineSync(queryClient);
    },
  });

  // Workouts form state
  const [workoutTitle, setWorkoutTitle] = useState('');
  const [workoutType, setWorkoutType] = useState<WorkoutType>('strength');
  const [workoutDuration, setWorkoutDuration] = useState(40);
  const [workoutVideoUrl, setWorkoutVideoUrl] = useState('');
  const [workoutVideoError, setWorkoutVideoError] = useState('');
  const [workoutCompleted, setWorkoutCompleted] = useState(true);

  // Edit workout modal state
  const [editingWorkout, setEditingWorkout] = useState<WorkoutItem | null>(null);
  const [editWorkoutTitle, setEditWorkoutTitle] = useState('');
  const [editWorkoutType, setEditWorkoutType] = useState<WorkoutType>('strength');
  const [editWorkoutDuration, setEditWorkoutDuration] = useState(30);
  const [editWorkoutVideoUrl, setEditWorkoutVideoUrl] = useState('');
  const [editWorkoutVideoError, setEditWorkoutVideoError] = useState('');

  const openEditWorkoutModal = (workout: WorkoutItem) => {
    setEditingWorkout(workout);
    setEditWorkoutTitle(workout.title);
    setEditWorkoutType(workout.workoutType);
    setEditWorkoutDuration(workout.durationMinutes);
    setEditWorkoutVideoUrl(workout.videoUrl ?? '');
    setEditWorkoutVideoError('');
  };

  const invalidateWorkouts = () => {
    void queryClient.invalidateQueries({
      queryKey: queryKeys.health.workouts(selectedMonth, selectedDate),
    });
    invalidateRoutineSync(queryClient);
  };

  const createWorkoutMutation = useMutation({
    mutationFn: () => {
      const trimmedVideo = workoutVideoUrl.trim();
      return healthApi.createWorkout({
        dateKey: selectedDate,
        title: workoutTitle.trim(),
        workoutType,
        durationMinutes: Number(workoutDuration) || 30,
        completed: workoutCompleted,
        ...(trimmedVideo ? { videoUrl: trimmedVideo } : {}),
      });
    },
    onSuccess: () => {
      setWorkoutTitle('');
      setWorkoutVideoUrl('');
      setWorkoutVideoError('');
      invalidateWorkouts();
    },
  });

  const updateWorkoutMutation = useMutation({
    mutationFn: () => {
      const trimmedVideo = editWorkoutVideoUrl.trim();
      return healthApi.updateWorkout(editingWorkout!.id, {
        title: editWorkoutTitle.trim(),
        workoutType: editWorkoutType,
        durationMinutes: Number(editWorkoutDuration) || 30,
        videoUrl: trimmedVideo || null,
      });
    },
    onSuccess: () => {
      setEditingWorkout(null);
      invalidateWorkouts();
    },
  });

  const toggleWorkoutMutation = useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: boolean }) =>
      healthApi.updateWorkout(id, { completed }),
    onSuccess: invalidateWorkouts,
  });

  const deleteWorkoutMutation = useMutation({
    mutationFn: (id: string) => healthApi.deleteWorkout(id),
    onSuccess: invalidateWorkouts,
  });

  // Metrics form state
  const [heightCm, setHeightCm] = useState('168');
  const [currentWeightKg, setCurrentWeightKg] = useState('68');
  const [targetWeightKg, setTargetWeightKg] = useState('62');
  const [workoutDaysPerWeek, setWorkoutDaysPerWeek] = useState('3');
  const [preferredTypes, setPreferredTypes] = useState<WorkoutType[]>(['walking', 'strength']);

  useEffect(() => {
    const p = profileQuery.data?.profile;
    if (!p) return;
    setHeightCm(String(p.heightCm));
    setCurrentWeightKg(String(p.currentWeightKg));
    setTargetWeightKg(String(p.targetWeightKg));
    setWorkoutDaysPerWeek(String(p.workoutDaysPerWeek));
    setPreferredTypes(p.preferredWorkoutTypes);
  }, [profileQuery.data]);

  const profileMutation = useMutation({
    mutationFn: () =>
      healthApi.upsertProfile({
        heightCm: Number(heightCm),
        currentWeightKg: Number(currentWeightKg),
        targetWeightKg: Number(targetWeightKg),
        workoutDaysPerWeek: Number(workoutDaysPerWeek),
        preferredWorkoutTypes: preferredTypes.length > 0 ? preferredTypes : ['walking'],
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.health.profile });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.health.workouts(selectedMonth, selectedDate),
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary(today) });
    },
  });

  // Weight log form state
  const [weightInput, setWeightInput] = useState('');
  const [weightDate, setWeightDate] = useState(today);
  const [weightNote, setWeightNote] = useState('');

  const logWeightMutation = useMutation({
    mutationFn: () =>
      healthApi.logWeight({
        weightKg: Number(weightInput),
        dateKey: weightDate,
        ...(weightNote.trim() ? { note: weightNote.trim() } : {}),
      }),
    onSuccess: () => {
      setWeightInput('');
      setWeightNote('');
      void queryClient.invalidateQueries({ queryKey: queryKeys.health.weights(selectedMonth) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.health.profile });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary(today) });
    },
  });

  const deleteWeightMutation = useMutation({
    mutationFn: (id: string) => healthApi.deleteWeight(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.health.weights(selectedMonth) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary(today) });
    },
  });

  const handleAddFoodItem = (slotKey: MealSlotKey, currentSlot: MealSlotDto) => {
    const item = mealInputs[slotKey].trim();
    if (!item) return;
    mealsMutation.mutate({
      [slotKey]: {
        plannedItems: [...currentSlot.plannedItems, item],
        completed: currentSlot.completed,
      },
    });
    setMealInputs((prev) => ({ ...prev, [slotKey]: '' }));
  };

  const handleRemoveFoodItem = (
    slotKey: MealSlotKey,
    currentSlot: MealSlotDto,
    removeIdx: number,
  ) => {
    mealsMutation.mutate({
      [slotKey]: {
        plannedItems: currentSlot.plannedItems.filter((_, idx) => idx !== removeIdx),
        completed: currentSlot.completed,
      },
    });
  };

  const handleToggleMealSlot = (slotKey: MealSlotKey, currentSlot: MealSlotDto) => {
    mealsMutation.mutate({
      [slotKey]: {
        plannedItems: currentSlot.plannedItems,
        completed: !currentSlot.completed,
      },
    });
  };

  const handleCreateWorkout = (event: FormEvent) => {
    event.preventDefault();
    if (!workoutTitle.trim()) return;
    const trimmedVideo = workoutVideoUrl.trim();
    if (trimmedVideo && !isSafeHttpUrl(trimmedVideo)) {
      setWorkoutVideoError(t('health.workouts.invalidVideoUrl'));
      return;
    }
    setWorkoutVideoError('');
    createWorkoutMutation.mutate();
  };

  const handleSaveProfile = (event: FormEvent) => {
    event.preventDefault();
    profileMutation.mutate();
  };

  const handleLogWeight = (event: FormEvent) => {
    event.preventDefault();
    if (!weightInput || Number(weightInput) < 25) return;
    logWeightMutation.mutate();
  };

  const togglePreferredWorkout = (type: WorkoutType) => {
    setPreferredTypes((prev) =>
      prev.includes(type) ? (prev.length > 1 ? prev.filter((item) => item !== type) : prev) : [...prev, type],
    );
  };

  const weeklySummary = workoutsQuery.data?.weeklySummary;
  const weeklyPercent = weeklySummary
    ? Math.min(100, Math.round((weeklySummary.completedDays / weeklySummary.targetDaysPerWeek) * 100))
    : 0;

  return (
    <div className="flex flex-col gap-6">
      <PillarPageHeader
        icon={<HeartPulse className="h-5 w-5" />}
        title={t('health.title')}
        subtitle={t('health.subtitle')}
        actions={
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              setSelectedMonth(getMonthKey(e.target.value));
            }}
            aria-label={t('health.weight.date')}
            className="min-h-11 w-full sm:w-auto rounded-full border border-[var(--glass-border)] bg-white/90 px-4 text-sm font-semibold text-[var(--text-primary)] tabular-nums"
          />
        }
      />

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist">
        {(
          [
            ['meals', Utensils],
            ['workouts', Dumbbell],
            ['metrics', Scale],
          ] as const
        ).map(([tabKey, TabIcon]) => {
          const isActive = activeTab === tabKey;
          return (
            <button
              key={tabKey}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tabKey)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all cursor-pointer ${
                isActive
                  ? 'brand-gradient-bg text-white shadow-sm'
                  : 'border border-[var(--glass-border)] bg-white/80 text-[var(--text-secondary)] hover:bg-white'
              }`}
            >
              <TabIcon className="h-4 w-4" aria-hidden="true" />
              <span>{t(`health.tabs.${tabKey}`)}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: 3 Main Meals + 2 Snacks */}
      {activeTab === 'meals' ? (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              {t('health.meals.title')}
            </h2>
            <Badge tone="violet" className="tabular-nums">
              {t('health.meals.progress', {
                completed: mealsQuery.data?.completedSlots ?? 0,
                total: mealsQuery.data?.totalSlots ?? 5,
              })}
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {MEAL_SLOT_KEYS.map((slotKey) => {
              const slot: MealSlotDto = mealsQuery.data?.meals[slotKey] ?? {
                plannedItems: [],
                completed: false,
                notes: null,
              };
              return (
                <GlassCard key={slotKey} className="p-4 sm:p-5 text-start">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-[var(--text-primary)]">
                      {t(`health.meals.slots.${slotKey}`)}
                    </h3>

                    <button
                      type="button"
                      onClick={() => handleToggleMealSlot(slotKey, slot)}
                      aria-pressed={slot.completed}
                      className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                        slot.completed
                          ? 'bg-[var(--color-success-soft)] text-[var(--color-success)]'
                          : 'border border-[var(--glass-border)] bg-white text-[var(--text-muted)]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{slot.completed ? t('common.completed') : t('common.pending')}</span>
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {slot.plannedItems.map((item, idx) => (
                      <span
                        key={`${item}-${idx}`}
                        className="inline-flex min-h-11 max-w-full items-center gap-1 rounded-full bg-[var(--color-primary-soft)]/70 ps-3.5 pe-1 text-xs font-medium text-[var(--color-primary)]"
                      >
                        <span className="break-words">{item}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveFoodItem(slotKey, slot, idx)}
                          aria-label={`Remove ${item}`}
                          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-base text-[var(--color-primary)]/70 hover:text-[var(--color-danger)] bg-transparent border-0 p-0 cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleAddFoodItem(slotKey, slot);
                    }}
                    className="mt-3 flex gap-2"
                  >
                    <input
                      type="text"
                      value={mealInputs[slotKey]}
                      onChange={(e) =>
                        setMealInputs((prev) => ({ ...prev, [slotKey]: e.target.value }))
                      }
                      placeholder={t('health.meals.addFoodPlaceholder')}
                      className="min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--glass-border)] bg-white px-3 text-xs text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-vivid)]/20"
                    />
                    <Button type="submit" size="sm" variant="secondary" aria-label={t('common.add')}>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </form>
                </GlassCard>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Tab 2: Workout Tracker */}
      {activeTab === 'workouts' ? (
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <GlassCard className="p-4 sm:p-5 text-start lg:col-span-1">
            <div className="flex flex-wrap items-center gap-4">
              <ProgressRing value={weeklyPercent} size={92} strokeWidth={8} />
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                  {t('health.workouts.title')}
                </h2>
                <p className="mt-1 text-xs font-semibold text-[var(--color-primary)] tabular-nums">
                  {t('health.workouts.weeklyGoal', {
                    completed: weeklySummary?.completedDays ?? 0,
                    target: weeklySummary?.targetDaysPerWeek ?? 3,
                  })}
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  {weeklySummary && weeklySummary.remainingDays === 0
                    ? t('health.workouts.goalMet')
                    : t('health.workouts.remaining', {
                        count: weeklySummary?.remainingDays ?? 3,
                      })}
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateWorkout} className="mt-5 flex flex-col gap-3">
              <Input
                label={t('health.workouts.workoutTitle')}
                placeholder={t('health.workouts.workoutTitlePlaceholder')}
                value={workoutTitle}
                onChange={(e) => setWorkoutTitle(e.target.value)}
                required
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-start">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    {t('health.workouts.type')}
                  </span>
                  <select
                    value={workoutType}
                    onChange={(e) => setWorkoutType(e.target.value as WorkoutType)}
                    className="min-h-11 rounded-xl border border-[var(--glass-border)] bg-white px-3 text-sm text-[var(--text-primary)]"
                  >
                    {WORKOUT_TYPES.map((typeKey) => (
                      <option key={typeKey} value={typeKey}>
                        {t(`health.workouts.types.${typeKey}`)}
                      </option>
                    ))}
                  </select>
                </label>

                <Input
                  label={t('health.workouts.duration')}
                  type="number"
                  min={5}
                  max={360}
                  value={workoutDuration}
                  onChange={(e) => setWorkoutDuration(Number(e.target.value))}
                />
              </div>

              <Input
                label={t('health.workouts.videoUrl')}
                type="url"
                placeholder={t('health.workouts.videoUrlPlaceholder')}
                value={workoutVideoUrl}
                onChange={(e) => {
                  setWorkoutVideoUrl(e.target.value);
                  if (workoutVideoError) setWorkoutVideoError('');
                }}
                error={workoutVideoError || undefined}
              />

              <label className="inline-flex min-h-11 items-center gap-2.5 text-sm text-[var(--text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={workoutCompleted}
                  onChange={(e) => setWorkoutCompleted(e.target.checked)}
                  className="h-5 w-5 accent-[var(--color-primary)]"
                />
                <span>{t('health.workouts.markDone')}</span>
              </label>

              <Button type="submit" isLoading={createWorkoutMutation.isPending}>
                {t('health.workouts.logTitle')}
              </Button>
            </form>
          </GlassCard>

          <GlassCard className="p-4 sm:p-5 text-start lg:col-span-2">
            <h3 className="mb-4 text-base font-extrabold text-[var(--text-primary)]">
              {selectedMonth}
            </h3>

            {!workoutsQuery.data || workoutsQuery.data.workouts.length === 0 ? (
              <EmptyState icon={<Dumbbell className="h-5 w-5" />} message={t('common.noEntries')} />
            ) : (
              <>
                <div className="flex flex-col gap-2.5">
                  {workoutsQuery.data.workouts
                    .slice((workoutsPage - 1) * PAGE_SIZE, workoutsPage * PAGE_SIZE)
                    .map((workout) => (
                  <div
                    key={workout.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--glass-border)] bg-white/80 p-3.5"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          toggleWorkoutMutation.mutate({
                            id: workout.id,
                            completed: !workout.completed,
                          })
                        }
                        aria-label={workout.title}
                        aria-pressed={workout.completed}
                        className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                          workout.completed
                            ? 'brand-gradient-bg border-transparent text-white'
                            : 'border-[var(--glass-border)] bg-white text-transparent'
                        }`}
                      >
                        <Check className="h-4 w-4" />
                      </button>

                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-bold text-[var(--text-primary)]">
                          {workout.title}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)] tabular-nums">
                          <span>{workout.dateKey}</span>
                          <span>•</span>
                          <span>{t(`health.workouts.types.${workout.workoutType}`)}</span>
                          <span>•</span>
                          <span>{workout.durationMinutes} min</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-1">
                      {isSafeHttpUrl(workout.videoUrl) ? (
                        <a
                          href={workout.videoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--color-primary)]/20 bg-[var(--color-primary-soft)]/70 px-3.5 py-2 text-xs font-semibold text-[var(--color-primary)] no-underline transition-colors hover:border-[var(--color-accent)]/40 hover:bg-[var(--color-accent-soft)] hover:text-[var(--color-accent)]"
                        >
                          <PlayCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{t('health.workouts.watchVideo')}</span>
                          <ExternalLink className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
                        </a>
                      ) : null}

                      <button
                        type="button"
                        onClick={() => openEditWorkoutModal(workout)}
                        aria-label={t('health.workouts.editTitle')}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)] bg-transparent border-0 cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteWorkoutMutation.mutate(workout.id)}
                        aria-label={t('common.delete')}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)] bg-transparent border-0 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <PaginationBar
                page={workoutsPage}
                totalItems={workoutsQuery.data.workouts.length}
                pageSize={PAGE_SIZE}
                onPageChange={setWorkoutsPage}
              />
              </>
            )}
          </GlassCard>
        </section>
      ) : null}

      {/* Tab 3: Body Metrics & Monthly Weight Progress */}
      {activeTab === 'metrics' ? (
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <GlassCard className="p-4 sm:p-5 text-start">
            <h2 className="text-base font-extrabold text-[var(--text-primary)]">
              {t('health.metrics.title')}
            </h2>

            {profileQuery.data?.metrics ? (
              <div className="mt-4 grid grid-cols-1 gap-3 rounded-2xl bg-[var(--color-primary-soft)]/50 p-3.5 sm:grid-cols-3">
                <div>
                  <p className="text-[11px] font-medium text-[var(--text-muted)]">
                    {t('health.metrics.idealRange')}
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-[var(--color-primary)] tabular-nums">
                    {profileQuery.data.metrics.idealWeightMinKg}–
                    {profileQuery.data.metrics.idealWeightMaxKg} kg
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[var(--text-muted)]">
                    {t('health.metrics.bmi')}
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-[var(--text-primary)] tabular-nums">
                    {profileQuery.data.metrics.currentBmi}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[var(--text-muted)]">
                    {t('health.metrics.toGoal')}
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-[var(--color-accent)] tabular-nums">
                    {profileQuery.data.metrics.remainingToTargetKg > 0 ? '+' : ''}
                    {profileQuery.data.metrics.remainingToTargetKg} kg
                  </p>
                </div>
              </div>
            ) : null}

            <form onSubmit={handleSaveProfile} className="mt-4 flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label={t('health.metrics.heightCm')}
                  type="number"
                  step="0.5"
                  min={100}
                  max={250}
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                />
                <Input
                  label={t('health.metrics.workoutDaysPerWeek')}
                  type="number"
                  min={1}
                  max={7}
                  value={workoutDaysPerWeek}
                  onChange={(e) => setWorkoutDaysPerWeek(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label={t('health.metrics.currentWeightKg')}
                  type="number"
                  step="0.1"
                  min={25}
                  max={350}
                  value={currentWeightKg}
                  onChange={(e) => setCurrentWeightKg(e.target.value)}
                />
                <Input
                  label={t('health.metrics.targetWeightKg')}
                  type="number"
                  step="0.1"
                  min={25}
                  max={350}
                  value={targetWeightKg}
                  onChange={(e) => setTargetWeightKg(e.target.value)}
                />
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-[var(--text-primary)]">
                  {t('health.metrics.preferredTypes')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {WORKOUT_TYPES.map((typeKey) => {
                    const selected = preferredTypes.includes(typeKey);
                    return (
                      <button
                        key={typeKey}
                        type="button"
                        onClick={() => togglePreferredWorkout(typeKey)}
                        className={`min-h-11 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                          selected
                            ? 'brand-gradient-bg text-white'
                            : 'border border-[var(--glass-border)] bg-white text-[var(--text-secondary)]'
                        }`}
                      >
                        {t(`health.workouts.types.${typeKey}`)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <Button type="submit" isLoading={profileMutation.isPending} className="mt-1">
                {profileMutation.isPending ? t('common.saving') : t('common.save')}
              </Button>
            </form>
          </GlassCard>

          <GlassCard className="p-4 sm:p-5 text-start">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                {t('health.weight.title')}
              </h2>
              {weightsQuery.data ? (
                <Badge
                  tone={
                    weightsQuery.data.summary.trend === 'loss'
                      ? 'success'
                      : weightsQuery.data.summary.trend === 'gain'
                        ? 'rose'
                        : 'neutral'
                  }
                  className="tabular-nums"
                >
                  {weightsQuery.data.summary.monthlyDeltaKg > 0 ? '+' : ''}
                  {weightsQuery.data.summary.monthlyDeltaKg} kg (
                  {t(`health.weight.${weightsQuery.data.summary.trend}`)})
                </Badge>
              ) : null}
            </div>

            <form onSubmit={handleLogWeight} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Input
                label={t('health.weight.weightKg')}
                type="number"
                step="0.1"
                min={25}
                max={350}
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                required
              />
              <Input
                label={t('health.weight.date')}
                type="date"
                value={weightDate}
                onChange={(e) => setWeightDate(e.target.value)}
                required
              />
              <Input
                label={t('common.notes')}
                placeholder={t('health.weight.notePlaceholder')}
                value={weightNote}
                onChange={(e) => setWeightNote(e.target.value)}
              />
              <div className="sm:col-span-3">
                <Button type="submit" isLoading={logWeightMutation.isPending} className="w-full">
                  {t('health.weight.logWeight')}
                </Button>
              </div>
            </form>

            <div className="mt-5">
              {!weightsQuery.data || weightsQuery.data.entries.length === 0 ? (
                <EmptyState
                  icon={<Activity className="h-5 w-5" />}
                  message={t('health.weight.empty')}
                />
              ) : (
                <>
                  <div className="flex flex-col gap-2">
                    {weightsQuery.data.entries
                      .slice((weightsPage - 1) * PAGE_SIZE, weightsPage * PAGE_SIZE)
                      .map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between rounded-xl border border-[var(--glass-border)] bg-white/80 px-3.5 py-2.5"
                    >
                      <div className="flex min-w-0 flex-wrap items-center gap-3">
                        <span className="text-sm font-extrabold text-[var(--color-primary)] tabular-nums">
                          {entry.weightKg} kg
                        </span>
                        <span className="text-xs text-[var(--text-muted)] tabular-nums">
                          {entry.dateKey}
                        </span>
                        {entry.note ? (
                          <span className="break-words text-xs text-[var(--text-secondary)]">
                            {entry.note}
                          </span>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteWeightMutation.mutate(entry.id)}
                        aria-label={t('common.delete')}
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)] bg-transparent border-0 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <PaginationBar
                  page={weightsPage}
                  totalItems={weightsQuery.data.entries.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setWeightsPage}
                />
                </>
              )}
            </div>
          </GlassCard>
        </section>
      ) : null}

      {/* Edit Workout Modal */}
      <Modal
        open={Boolean(editingWorkout)}
        onClose={() => setEditingWorkout(null)}
        title={t('health.workouts.editTitle')}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!editWorkoutTitle.trim()) return;
            const trimmedVideo = editWorkoutVideoUrl.trim();
            if (trimmedVideo && !isSafeHttpUrl(trimmedVideo)) {
              setEditWorkoutVideoError(t('health.workouts.invalidVideoUrl'));
              return;
            }
            setEditWorkoutVideoError('');
            updateWorkoutMutation.mutate();
          }}
          className="flex flex-col gap-4"
        >
          <Input
            label={t('health.workouts.workoutTitle')}
            value={editWorkoutTitle}
            onChange={(e) => setEditWorkoutTitle(e.target.value)}
            required
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-start">
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                {t('health.workouts.type')}
              </span>
              <select
                value={editWorkoutType}
                onChange={(e) => setEditWorkoutType(e.target.value as WorkoutType)}
                className="min-h-11 rounded-xl border border-[var(--glass-border)] bg-white px-3 text-sm text-[var(--text-primary)]"
              >
                {WORKOUT_TYPES.map((typeKey) => (
                  <option key={typeKey} value={typeKey}>
                    {t(`health.workouts.types.${typeKey}`)}
                  </option>
                ))}
              </select>
            </label>
            <Input
              label={t('health.workouts.duration')}
              type="number"
              min={5}
              max={360}
              value={editWorkoutDuration}
              onChange={(e) => setEditWorkoutDuration(Number(e.target.value))}
            />
          </div>
          <Input
            label={t('health.workouts.videoUrl')}
            type="url"
            placeholder={t('health.workouts.videoUrlPlaceholder')}
            value={editWorkoutVideoUrl}
            onChange={(e) => {
              setEditWorkoutVideoUrl(e.target.value);
              if (editWorkoutVideoError) setEditWorkoutVideoError('');
            }}
            error={editWorkoutVideoError || undefined}
          />
          <div className="flex flex-wrap-reverse justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditingWorkout(null)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" isLoading={updateWorkoutMutation.isPending}>
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

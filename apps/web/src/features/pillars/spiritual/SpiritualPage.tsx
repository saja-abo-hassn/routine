import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AdhkarCategory } from '@routine/shared';
import {
  BookHeart,
  BookOpenCheck,
  Check,
  MoonStar,
  Pencil,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { memo, useCallback, useDeferredValue, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { GlassCard } from '../../../components/ui/GlassCard';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { PaginationBar } from '../../../components/ui/PaginationBar';
import { PillarPageHeader } from '../../../components/ui/PillarPageHeader';
import { matchesAdhkarSearch } from '../../../lib/arabicSearch';
import { getTodayDateKey } from '../../../lib/date';
import { queryKeys } from '../../../lib/queryKeys';
import { useAuthStore } from '../../../stores/authStore';
import { useUiStore } from '../../../stores/uiStore';
import { spiritualApi, type AdhkarCatalogItemDto, type QuranEntryDto } from '../pillarsApi';
import { invalidateRoutineSync } from '../syncQueries';

type SpiritualTab = 'adhkar' | 'quran' | 'journal';
type QuranFilter = 'all' | 'read' | 'memorized' | 'understood';
type AdhkarTimeFilter = 'all' | AdhkarCategory;
type AdhkarStatusFilter = 'all' | 'completed' | 'incomplete';

const ADHKAR_CATEGORIES: readonly AdhkarCategory[] = ['morning', 'evening', 'sleep'];
const PAGE_SIZE = 12;

interface AdhkarCardProps {
  item: AdhkarCatalogItemDto;
  currentCount: number;
  isDone: boolean;
  language: 'ar' | 'en';
  showCategoryBadge: boolean;
  onAction: (category: AdhkarCategory, dhikrId: string, action: 'increment' | 'complete' | 'reset') => void;
}

const AdhkarCard = memo(function AdhkarCard({
  item,
  currentCount,
  isDone,
  language,
  showCategoryBadge,
  onAction,
}: AdhkarCardProps) {
  const { t } = useTranslation('pillars');
  const itemPercent =
    item.targetCount > 0
      ? Math.min(100, Math.round((currentCount / item.targetCount) * 100))
      : 0;
  const virtue = language === 'ar' ? item.virtueAr : item.virtueEn;

  return (
    <GlassCard
      className={`cv-auto p-4 sm:p-5 text-start ${
        isDone ? 'border-[var(--color-success)]/35' : ''
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h3 className="min-w-0 break-words text-base font-extrabold text-[var(--text-primary)]">
            {language === 'ar' ? item.titleAr : item.titleEn}
          </h3>
          {showCategoryBadge ? (
            <Badge
              tone={
                item.category === 'evening'
                  ? 'rose'
                  : item.category === 'sleep'
                    ? 'neutral'
                    : 'violet'
              }
            >
              {t(`spiritual.adhkar.${item.category}Short`)}
            </Badge>
          ) : null}
        </div>

        <Badge tone={isDone ? 'success' : 'violet'} className="tabular-nums shrink-0">
          <span dir="ltr">
            {currentCount} / {item.targetCount}
          </span>
        </Badge>
      </div>

      {item.targetCount > 1 ? (
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-primary-soft)]">
          <div
            style={{
              transform: `scaleX(${Math.min(1, Math.max(0, itemPercent / 100))})`,
            }}
            className={`h-full w-full origin-left rtl:origin-right rounded-full transition-transform duration-200 ease-out ${
              isDone ? 'bg-[var(--color-success)]' : 'brand-gradient-bg'
            }`}
          />
        </div>
      ) : null}

      <p
        dir="rtl"
        className="mt-3 break-words rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/80 p-4 text-right text-lg leading-loose font-medium text-[var(--text-primary)]"
      >
        {item.arabicText}
      </p>

      {language === 'en' ? (
        <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          {item.englishTranslation}
        </p>
      ) : null}

      {virtue ? (
        <p className="mt-2.5 rounded-xl bg-[var(--color-primary-soft)]/55 px-3 py-2 text-xs leading-relaxed text-[var(--text-secondary)]">
          <span className="font-bold text-[var(--color-primary)]">
            {t('spiritual.adhkar.virtueLabel')}:{' '}
          </span>
          {virtue}
        </p>
      ) : null}

      <p className="mt-2.5 break-words text-[11px] leading-relaxed text-[var(--text-muted)]">
        <span className="font-bold text-[var(--text-secondary)]">
          {t('spiritual.adhkar.sourceLabel')}:{' '}
        </span>
        {language === 'ar' ? item.sourceAr : item.sourceEn}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={isDone}
          onClick={() => onAction(item.category, item.id, 'increment')}
          className={`min-h-11 rounded-full px-5 text-sm font-bold text-white cursor-pointer border-0 transition-transform duration-100 active:scale-95 disabled:active:scale-100 disabled:opacity-60 ${
            isDone ? 'bg-[var(--color-success)]' : 'brand-gradient-bg'
          }`}
        >
          {isDone ? t('spiritual.adhkar.completedBadge') : t('spiritual.adhkar.tap')}
        </button>

        {!isDone && item.targetCount > 1 ? (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => onAction(item.category, item.id, 'complete')}
          >
            {t('spiritual.adhkar.complete')}
          </Button>
        ) : null}

        {currentCount > 0 ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onAction(item.category, item.id, 'reset')}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('spiritual.adhkar.reset')}</span>
          </Button>
        ) : null}
      </div>
    </GlassCard>
  );
});

export function SpiritualPage() {
  const { t, i18n } = useTranslation('pillars');
  const user = useAuthStore((state) => state.user);
  const storeLang = useUiStore((state) => state.language);
  const language = i18n.language === 'ar' ? 'ar' : storeLang;
  const queryClient = useQueryClient();

  const [today, setToday] = useState(() => getTodayDateKey(user?.timezone));
  useEffect(() => {
    setToday(getTodayDateKey(user?.timezone));
    const timer = window.setInterval(() => {
      const next = getTodayDateKey(user?.timezone);
      setToday((prev) => (prev === next ? prev : next));
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [user?.timezone]);

  const [activeTab, setActiveTab] = useState<SpiritualTab>('adhkar');
  const [adhkarTimeFilter, setAdhkarTimeFilter] = useState<AdhkarTimeFilter>('all');
  const [adhkarStatusFilter, setAdhkarStatusFilter] = useState<AdhkarStatusFilter>('all');
  const [adhkarSearch, setAdhkarSearch] = useState('');
  const deferredAdhkarSearch = useDeferredValue(adhkarSearch);
  const [adhkarPage, setAdhkarPage] = useState(1);
  const [quranPage, setQuranPage] = useState(1);
  const [journalPage, setJournalPage] = useState(1);
  const [quranFilter, setQuranFilter] = useState<QuranFilter>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  // Queries (tab-gated + static catalog cached indefinitely)
  const catalogQuery = useQuery({
    queryKey: queryKeys.spiritual.catalog,
    queryFn: spiritualApi.getCatalog,
    staleTime: Infinity,
    gcTime: 30 * 60_000,
    enabled: activeTab === 'adhkar',
  });

  const dailyAdhkarQuery = useQuery({
    queryKey: queryKeys.spiritual.adhkar(today),
    queryFn: () => spiritualApi.getDailyAdhkar(today),
    enabled: activeTab === 'adhkar',
  });

  const quranQuery = useQuery({
    queryKey: queryKeys.spiritual.quran(quranFilter),
    queryFn: () => spiritualApi.listQuran(quranFilter === 'all' ? undefined : quranFilter),
    enabled: activeTab === 'quran',
  });

  const reflectionsQuery = useQuery({
    queryKey: queryKeys.spiritual.reflections(favoritesOnly),
    queryFn: () => spiritualApi.listReflections(favoritesOnly),
    enabled: activeTab === 'journal',
  });

  // Adhkar mutation
  const adhkarMutation = useMutation({
    mutationFn: (payload: { category: AdhkarCategory; dhikrId: string; action: 'increment' | 'complete' | 'reset' }) =>
      spiritualApi.updateAdhkarCounter(today, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.spiritual.adhkar(today) });
      invalidateRoutineSync(queryClient);
    },
  });

  // Quran form state
  const [surahNumber, setSurahNumber] = useState(1);
  const [surahName, setSurahName] = useState('');
  const [fromAyah, setFromAyah] = useState(1);
  const [toAyah, setToAyah] = useState(7);
  const [dimRead, setDimRead] = useState(true);
  const [dimMemorized, setDimMemorized] = useState(false);
  const [dimUnderstood, setDimUnderstood] = useState(false);
  const [quranNotes, setQuranNotes] = useState('');

  // Edit Quran modal state
  const [editingQuran, setEditingQuran] = useState<QuranEntryDto | null>(null);
  const [editSurahName, setEditSurahName] = useState('');
  const [editFromAyah, setEditFromAyah] = useState(1);
  const [editToAyah, setEditToAyah] = useState(7);
  const [editDimRead, setEditDimRead] = useState(true);
  const [editDimMemorized, setEditDimMemorized] = useState(false);
  const [editDimUnderstood, setEditDimUnderstood] = useState(false);
  const [editQuranNotes, setEditQuranNotes] = useState('');
  const [editQuranCompleted, setEditQuranCompleted] = useState(false);

  const openEditQuranModal = (entry: QuranEntryDto) => {
    setEditingQuran(entry);
    setEditSurahName(entry.surahName);
    setEditFromAyah(entry.fromAyah);
    setEditToAyah(entry.toAyah);
    setEditDimRead(entry.dimensions.read);
    setEditDimMemorized(entry.dimensions.memorized);
    setEditDimUnderstood(entry.dimensions.understood);
    setEditQuranNotes(entry.notes ?? '');
    setEditQuranCompleted(Boolean(entry.completed));
  };

  const invalidateQuran = () => {
    void queryClient.invalidateQueries({ queryKey: ['pillars', 'spiritual', 'quran'] });
    invalidateRoutineSync(queryClient);
  };

  const createQuranMutation = useMutation({
    mutationFn: () =>
      spiritualApi.createQuran({
        dateKey: today,
        surahNumber: Number(surahNumber),
        surahName: surahName.trim(),
        fromAyah: Number(fromAyah),
        toAyah: Number(toAyah),
        dimensions: {
          read: dimRead,
          memorized: dimMemorized,
          understood: dimUnderstood,
        },
        ...(quranNotes.trim() ? { notes: quranNotes.trim() } : {}),
      }),
    onSuccess: () => {
      setSurahName('');
      setQuranNotes('');
      invalidateQuran();
    },
  });

  const updateQuranMutation = useMutation({
    mutationFn: () =>
      spiritualApi.updateQuran(editingQuran!.id, {
        surahName: editSurahName.trim(),
        fromAyah: Number(editFromAyah),
        toAyah: Number(editToAyah),
        dimensions: {
          read: editDimRead,
          memorized: editDimMemorized,
          understood: editDimUnderstood,
        },
        notes: editQuranNotes.trim() || null,
        completed: editQuranCompleted,
      }),
    onSuccess: () => {
      setEditingQuran(null);
      invalidateQuran();
    },
  });

  const toggleQuranMutation = useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: boolean }) =>
      spiritualApi.updateQuran(id, { completed }),
    onSuccess: invalidateQuran,
  });

  const deleteQuranMutation = useMutation({
    mutationFn: (id: string) => spiritualApi.deleteQuran(id),
    onSuccess: invalidateQuran,
  });

  // Reflection journal state
  const [refSurahName, setRefSurahName] = useState('');
  const [refAyahNum, setRefAyahNum] = useState(1);
  const [refAyahText, setRefAyahText] = useState('');
  const [refContent, setRefContent] = useState('');
  const [refFavorite, setRefFavorite] = useState(false);

  const createReflectionMutation = useMutation({
    mutationFn: () =>
      spiritualApi.createReflection({
        surahName: refSurahName.trim(),
        ayahNumber: Number(refAyahNum),
        ...(refAyahText.trim() ? { ayahText: refAyahText.trim() } : {}),
        reflection: refContent.trim(),
        tags: [],
        isFavorite: refFavorite,
      }),
    onSuccess: () => {
      setRefSurahName('');
      setRefAyahText('');
      setRefContent('');
      setRefFavorite(false);
      void queryClient.invalidateQueries({ queryKey: ['pillars', 'spiritual', 'reflections'] });
      invalidateRoutineSync(queryClient);
    },
  });

  const toggleFavoriteMutation = useMutation({
    mutationFn: ({ id, isFavorite }: { id: string; isFavorite: boolean }) =>
      spiritualApi.updateReflection(id, { isFavorite }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['pillars', 'spiritual', 'reflections'] });
    },
  });

  const deleteReflectionMutation = useMutation({
    mutationFn: (id: string) => spiritualApi.deleteReflection(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['pillars', 'spiritual', 'reflections'] });
      invalidateRoutineSync(queryClient);
    },
  });

  const handleCreateQuran = (event: FormEvent) => {
    event.preventDefault();
    if (!surahName.trim() || (!dimRead && !dimMemorized && !dimUnderstood)) return;
    createQuranMutation.mutate();
  };

  const handleCreateReflection = (event: FormEvent) => {
    event.preventDefault();
    if (!refSurahName.trim() || refContent.trim().length < 2) return;
    createReflectionMutation.mutate();
  };

  const counterLookup = useMemo(() => {
    const map = new Map<string, number>();
    for (const category of ADHKAR_CATEGORIES) {
      const counters = dailyAdhkarQuery.data?.sections[category]?.counters ?? [];
      for (const c of counters) {
        map.set(`${category}:${c.dhikrId}`, c.currentCount);
      }
    }
    return map;
  }, [dailyAdhkarQuery.data]);

  const categoryCounts = useMemo(() => {
    const counts = {
      all: 0,
      morning: catalogQuery.data?.morning?.length ?? 0,
      evening: catalogQuery.data?.evening?.length ?? 0,
      sleep: catalogQuery.data?.sleep?.length ?? 0,
    };
    counts.all = counts.morning + counts.evening + counts.sleep;
    return counts;
  }, [catalogQuery.data]);

  const scopedAdhkar = useMemo(() => {
    const categoriesToShow: readonly AdhkarCategory[] =
      adhkarTimeFilter === 'all' ? ADHKAR_CATEGORIES : [adhkarTimeFilter];
    const items: { item: AdhkarCatalogItemDto; currentCount: number; isDone: boolean }[] = [];
    for (const category of categoriesToShow) {
      const list = catalogQuery.data?.[category] ?? [];
      for (const item of list) {
        const currentCount = counterLookup.get(`${item.category}:${item.id}`) ?? 0;
        items.push({ item, currentCount, isDone: currentCount >= item.targetCount });
      }
    }
    return items;
  }, [adhkarTimeFilter, catalogQuery.data, counterLookup]);

  const totalScopedCount = scopedAdhkar.length;
  const completedScopedCount = scopedAdhkar.filter((entry) => entry.isDone).length;
  const progressPercent =
    totalScopedCount > 0 ? Math.round((completedScopedCount / totalScopedCount) * 100) : 0;

  const filteredAdhkar = useMemo(() => {
    return scopedAdhkar.filter(({ item, isDone }) => {
      if (adhkarStatusFilter === 'completed' && !isDone) return false;
      if (adhkarStatusFilter === 'incomplete' && isDone) return false;
      return matchesAdhkarSearch(item, deferredAdhkarSearch);
    });
  }, [scopedAdhkar, adhkarStatusFilter, deferredAdhkarSearch]);

  useEffect(() => {
    setAdhkarPage(1);
  }, [adhkarTimeFilter, adhkarStatusFilter, deferredAdhkarSearch]);

  useEffect(() => {
    setQuranPage(1);
  }, [quranFilter]);

  useEffect(() => {
    setJournalPage(1);
  }, [favoritesOnly]);

  const handleAdhkarAction = useCallback(
    (category: AdhkarCategory, dhikrId: string, action: 'increment' | 'complete' | 'reset') => {
      adhkarMutation.mutate({ category, dhikrId, action });
    },
    [adhkarMutation],
  );

  const pagedAdhkar = useMemo(() => {
    const start = (adhkarPage - 1) * PAGE_SIZE;
    return filteredAdhkar.slice(start, start + PAGE_SIZE);
  }, [filteredAdhkar, adhkarPage]);

  const quranEntries = quranQuery.data?.entries ?? [];
  const pagedQuranEntries = useMemo(() => {
    const start = (quranPage - 1) * PAGE_SIZE;
    return quranEntries.slice(start, start + PAGE_SIZE);
  }, [quranEntries, quranPage]);

  const reflectionEntries = reflectionsQuery.data ?? [];
  const pagedReflections = useMemo(() => {
    const start = (journalPage - 1) * PAGE_SIZE;
    return reflectionEntries.slice(start, start + PAGE_SIZE);
  }, [reflectionEntries, journalPage]);

  const hasActiveAdhkarFilters =
    adhkarTimeFilter !== 'all' || adhkarStatusFilter !== 'all' || adhkarSearch.trim().length > 0;

  const resetAdhkarFilters = () => {
    setAdhkarTimeFilter('all');
    setAdhkarStatusFilter('all');
    setAdhkarSearch('');
  };

  return (
    <div className="flex flex-col gap-6">
      <PillarPageHeader
        icon={<MoonStar className="h-5 w-5" />}
        title={t('spiritual.title')}
        subtitle={t('spiritual.subtitle')}
      />

      {/* Main Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist">
        {(
          [
            ['adhkar', Sparkles],
            ['quran', BookOpenCheck],
            ['journal', BookHeart],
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
                  : 'border border-[var(--glass-border)] bg-[var(--surface-pill)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]'
              }`}
            >
              <TabIcon className="h-4 w-4" aria-hidden="true" />
              <span>{t(`spiritual.tabs.${tabKey}`)}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Daily Adhkar */}
      {activeTab === 'adhkar' ? (
        <section className="flex flex-col gap-4">
          {/* Daily Progress Card */}
          <GlassCard className="p-4 sm:p-5 text-start">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                  {t('spiritual.adhkar.progressTitle')}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  {t('spiritual.adhkar.dailyResetNote')} •{' '}
                  <span className="tabular-nums">{today}</span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={progressPercent === 100 && totalScopedCount > 0 ? 'success' : 'violet'} className="tabular-nums">
                  {t('spiritual.adhkar.progressCount', {
                    completed: completedScopedCount,
                    total: totalScopedCount,
                  })}
                </Badge>
                <Badge tone={progressPercent === 100 && totalScopedCount > 0 ? 'success' : 'rose'} className="tabular-nums">
                  {progressPercent}%
                </Badge>
              </div>
            </div>

            <div
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t('spiritual.adhkar.progressTitle')}
              className="mt-3.5 h-3 w-full overflow-hidden rounded-full bg-[var(--color-primary-soft)]"
            >
              <div
                style={{
                  transform: `scaleX(${Math.min(1, Math.max(0, progressPercent / 100))})`,
                }}
                className={`h-full w-full origin-left rtl:origin-right rounded-full transition-transform duration-300 ease-out ${
                  progressPercent === 100 && totalScopedCount > 0
                    ? 'bg-[var(--color-success)]'
                    : 'brand-gradient-bg'
                }`}
              />
            </div>
          </GlassCard>

          {/* Search & Filters Bar */}
          <GlassCard className="flex flex-col gap-3.5 p-4 sm:p-5 text-start">
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute start-3.5 h-4 w-4 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={adhkarSearch}
                onChange={(e) => setAdhkarSearch(e.target.value)}
                placeholder={t('spiritual.adhkar.searchPlaceholder')}
                aria-label={t('spiritual.adhkar.searchPlaceholder')}
                className="min-h-11 w-full rounded-xl border border-[var(--glass-border)] bg-[var(--surface-input)] ps-10 pe-12 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/75 focus:border-[var(--color-primary-vivid)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-vivid)]/20"
              />
              {adhkarSearch ? (
                <button
                  type="button"
                  onClick={() => setAdhkarSearch('')}
                  aria-label={t('spiritual.adhkar.clearSearch')}
                  className="absolute end-1 inline-flex h-11 w-11 items-center justify-center rounded-xl border-0 bg-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              {/* Time Filter */}
              <div className="flex flex-wrap gap-2" role="group" aria-label={t('spiritual.tabs.adhkar')}>
                {(['all', 'morning', 'evening', 'sleep'] as const).map((filterKey) => {
                  const isSelected = adhkarTimeFilter === filterKey;
                  const isCompleted =
                    filterKey !== 'all' &&
                    (dailyAdhkarQuery.data?.sections[filterKey]?.completed ?? false);
                  const label =
                    filterKey === 'all'
                      ? t('spiritual.adhkar.all')
                      : t(`spiritual.adhkar.${filterKey}Short`);
                  return (
                    <button
                      key={filterKey}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setAdhkarTimeFilter(filterKey)}
                      className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                        isSelected
                          ? 'brand-gradient-bg border border-transparent text-white shadow-sm'
                          : 'border border-[var(--glass-border)] bg-[var(--surface-pill)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]'
                      }`}
                    >
                      <span>{label}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
                          isSelected
                            ? 'bg-black/15 text-white'
                            : 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                        }`}
                      >
                        {categoryCounts[filterKey]}
                      </span>
                      {isCompleted ? <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
                    </button>
                  );
                })}
              </div>

              {/* Status Filter */}
              <div className="flex flex-wrap gap-2" role="group">
                {(
                  [
                    ['all', 'statusAll'],
                    ['completed', 'statusCompleted'],
                    ['incomplete', 'statusIncomplete'],
                  ] as const
                ).map(([statusKey, labelKey]) => {
                  const isSelected = adhkarStatusFilter === statusKey;
                  return (
                    <button
                      key={statusKey}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setAdhkarStatusFilter(statusKey)}
                      className={`min-h-11 rounded-full px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                        isSelected
                          ? 'border-2 border-[var(--color-primary-vivid)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                          : 'border border-[var(--glass-border)] bg-[var(--surface-pill)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]'
                      }`}
                    >
                      {t(`spiritual.adhkar.${labelKey}`)}
                    </button>
                  );
                })}
              </div>
            </div>
          </GlassCard>

          {catalogQuery.isSuccess && filteredAdhkar.length === 0 ? (
            <EmptyState
              icon={<Search className="h-5 w-5" />}
              message={t('spiritual.adhkar.emptyFiltered')}
              action={
                hasActiveAdhkarFilters ? (
                  <Button size="sm" variant="secondary" onClick={resetAdhkarFilters}>
                    {t('spiritual.adhkar.resetFilters')}
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4">
                {pagedAdhkar.map(({ item, currentCount, isDone }) => (
                  <AdhkarCard
                    key={`${item.category}:${item.id}`}
                    item={item}
                    currentCount={currentCount}
                    isDone={isDone}
                    language={language}
                    showCategoryBadge={adhkarTimeFilter === 'all'}
                    onAction={handleAdhkarAction}
                  />
                ))}
              </div>
              <PaginationBar
                page={adhkarPage}
                totalItems={filteredAdhkar.length}
                pageSize={PAGE_SIZE}
                onPageChange={setAdhkarPage}
              />
            </>
          )}
        </section>
      ) : null}

      {/* Tab 2: Quran Tracker (Memorized / Understood / Read) */}
      {activeTab === 'quran' ? (
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <GlassCard className="p-4 sm:p-5 text-start lg:col-span-5">
            <h2 className="mb-4 text-base font-extrabold text-[var(--text-primary)]">
              {t('spiritual.quran.title')}
            </h2>

            <form onSubmit={handleCreateQuran} className="flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Input
                  label={t('spiritual.quran.surahNumber')}
                  type="number"
                  min={1}
                  max={114}
                  value={surahNumber}
                  onChange={(e) => setSurahNumber(Number(e.target.value))}
                  required
                />
                <div className="sm:col-span-2">
                  <Input
                    label={t('spiritual.quran.surahName')}
                    value={surahName}
                    onChange={(e) => setSurahName(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label={t('spiritual.quran.fromAyah')}
                  type="number"
                  min={1}
                  max={286}
                  value={fromAyah}
                  onChange={(e) => setFromAyah(Number(e.target.value))}
                  required
                />
                <Input
                  label={t('spiritual.quran.toAyah')}
                  type="number"
                  min={1}
                  max={286}
                  value={toAyah}
                  onChange={(e) => setToAyah(Number(e.target.value))}
                  required
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {(
                  [
                    ['read', dimRead, setDimRead],
                    ['memorized', dimMemorized, setDimMemorized],
                    ['understood', dimUnderstood, setDimUnderstood],
                  ] as const
                ).map(([dimKey, checked, setter]) => (
                  <button
                    key={dimKey}
                    type="button"
                    onClick={() => setter(!checked)}
                    aria-pressed={checked}
                    className={`min-h-11 rounded-full px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                      checked
                        ? 'brand-gradient-bg text-white'
                        : 'border border-[var(--glass-border)] bg-white text-[var(--text-secondary)]'
                    }`}
                  >
                    {t(`spiritual.quran.dimensions.${dimKey}`)}
                  </button>
                ))}
              </div>

              <Input
                label={t('common.notes')}
                value={quranNotes}
                onChange={(e) => setQuranNotes(e.target.value)}
              />

              <Button type="submit" isLoading={createQuranMutation.isPending}>
                {t('spiritual.quran.logEntry')}
              </Button>
            </form>
          </GlassCard>

          <GlassCard className="p-4 sm:p-5 text-start lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                {(['all', 'read', 'memorized', 'understood'] as const).map((filterKey) => (
                  <button
                    key={filterKey}
                    type="button"
                    onClick={() => setQuranFilter(filterKey)}
                    className={`min-h-11 min-w-11 rounded-full px-4 py-2 text-xs font-bold cursor-pointer ${
                      quranFilter === filterKey
                        ? 'brand-gradient-bg text-white'
                        : 'border border-[var(--glass-border)] bg-white text-[var(--text-secondary)]'
                    }`}
                  >
                    {filterKey === 'all'
                      ? t('common.all')
                      : t(`spiritual.quran.dimensions.${filterKey}`)}
                  </button>
                ))}
              </div>
            </div>

            {quranEntries.length === 0 ? (
              <EmptyState
                icon={<BookOpenCheck className="h-5 w-5" />}
                message={t('spiritual.quran.empty')}
              />
            ) : (
              <>
                <div className="flex flex-col gap-2.5">
                  {pagedQuranEntries.map((entry) => {
                  const done = Boolean(entry.completed);
                  return (
                    <div
                      key={entry.id}
                      className="flex items-start justify-between gap-2 rounded-2xl border border-[var(--glass-border)] bg-white/80 p-3.5"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            toggleQuranMutation.mutate({ id: entry.id, completed: !done })
                          }
                          aria-label={`${entry.surahName} (${entry.fromAyah}–${entry.toAyah})`}
                          aria-pressed={done}
                          className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border cursor-pointer ${
                            done
                              ? 'brand-gradient-bg border-transparent text-white'
                              : 'border-[var(--glass-border)] bg-white text-transparent'
                          }`}
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`break-words text-sm font-extrabold ${
                              done
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {entry.surahName} ({entry.fromAyah}–{entry.toAyah})
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            {entry.dimensions.read ? (
                              <Badge tone="violet">{t('spiritual.quran.dimensions.read')}</Badge>
                            ) : null}
                            {entry.dimensions.memorized ? (
                              <Badge tone="rose">
                                {t('spiritual.quran.dimensions.memorized')}
                              </Badge>
                            ) : null}
                            {entry.dimensions.understood ? (
                              <Badge tone="success">
                                {t('spiritual.quran.dimensions.understood')}
                              </Badge>
                            ) : null}
                            <span className="text-xs text-[var(--text-muted)] tabular-nums">
                              {entry.dateKey}
                            </span>
                          </div>
                          {entry.notes ? (
                            <p className="mt-1.5 break-words text-xs text-[var(--text-secondary)]">
                              {entry.notes}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditQuranModal(entry)}
                          aria-label={t('spiritual.quran.editEntry')}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)] bg-transparent border-0 cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteQuranMutation.mutate(entry.id)}
                          aria-label={t('common.delete')}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)] bg-transparent border-0 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <PaginationBar
                page={quranPage}
                totalItems={quranEntries.length}
                pageSize={PAGE_SIZE}
                onPageChange={setQuranPage}
              />
              </>
            )}
          </GlassCard>
        </section>
      ) : null}

      {/* Tab 3: Ayah Reflection Journal */}
      {activeTab === 'journal' ? (
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <GlassCard className="p-4 sm:p-5 text-start lg:col-span-5">
            <h2 className="mb-4 text-base font-extrabold text-[var(--text-primary)]">
              {t('spiritual.journal.title')}
            </h2>

            <form onSubmit={handleCreateReflection} className="flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <Input
                    label={t('spiritual.journal.surahName')}
                    value={refSurahName}
                    onChange={(e) => setRefSurahName(e.target.value)}
                    required
                  />
                </div>
                <Input
                  label={t('spiritual.journal.ayahNumber')}
                  type="number"
                  min={1}
                  max={286}
                  value={refAyahNum}
                  onChange={(e) => setRefAyahNum(Number(e.target.value))}
                  required
                />
              </div>

              <Input
                label={t('spiritual.journal.ayahText')}
                dir="rtl"
                value={refAyahText}
                onChange={(e) => setRefAyahText(e.target.value)}
              />

              <label className="flex flex-col gap-1.5 text-start">
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  {t('spiritual.journal.reflection')}
                </span>
                <textarea
                  rows={4}
                  value={refContent}
                  onChange={(e) => setRefContent(e.target.value)}
                  placeholder={t('spiritual.journal.reflectionPlaceholder')}
                  required
                  className="w-full rounded-xl border border-[var(--glass-border)] bg-white/95 p-3 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-vivid)]/20"
                />
              </label>

              <label className="inline-flex min-h-11 items-center gap-2.5 text-sm text-[var(--text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={refFavorite}
                  onChange={(e) => setRefFavorite(e.target.checked)}
                  className="h-5 w-5 accent-[var(--color-accent)]"
                />
                <span>{t('spiritual.journal.favorite')}</span>
              </label>

              <Button type="submit" isLoading={createReflectionMutation.isPending}>
                {t('spiritual.journal.saveReflection')}
              </Button>
            </form>
          </GlassCard>

          <GlassCard className="p-4 sm:p-5 text-start lg:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <label className="inline-flex min-h-11 items-center gap-2.5 text-xs font-bold text-[var(--text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={favoritesOnly}
                  onChange={(e) => setFavoritesOnly(e.target.checked)}
                  className="h-5 w-5 accent-[var(--color-accent)]"
                />
                <span>{t('spiritual.journal.favoritesOnly')}</span>
              </label>
            </div>

            {reflectionEntries.length === 0 ? (
              <EmptyState
                icon={<BookHeart className="h-5 w-5" />}
                message={t('spiritual.journal.empty')}
              />
            ) : (
              <>
                <div className="flex flex-col gap-3">
                  {pagedReflections.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-[var(--glass-border)] bg-white/85 p-3.5 sm:p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="violet">
                        {item.surahName} : {item.ayahNumber}
                      </Badge>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            toggleFavoriteMutation.mutate({
                              id: item.id,
                              isFavorite: !item.isFavorite,
                            })
                          }
                          aria-label={t('spiritual.journal.favorite')}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-transparent border-0 cursor-pointer hover:bg-[var(--color-accent-soft)]/50"
                        >
                          <Star
                            className={`h-4 w-4 ${
                              item.isFavorite
                                ? 'fill-[var(--color-accent)] text-[var(--color-accent)]'
                                : 'text-[var(--text-muted)]'
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteReflectionMutation.mutate(item.id)}
                          aria-label={t('common.delete')}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)] bg-transparent border-0 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {item.ayahText ? (
                      <p
                        dir="rtl"
                        className="mt-2.5 break-words rounded-xl bg-[var(--bg-canvas)] p-3 text-right text-base font-medium text-[var(--text-primary)]"
                      >
                        {item.ayahText}
                      </p>
                    ) : null}

                    <p className="mt-2.5 break-words text-sm leading-relaxed text-[var(--text-secondary)]">
                      {item.reflection}
                    </p>
                  </div>
                ))}
              </div>
              <PaginationBar
                page={journalPage}
                totalItems={reflectionEntries.length}
                pageSize={PAGE_SIZE}
                onPageChange={setJournalPage}
              />
              </>
            )}
          </GlassCard>
        </section>
      ) : null}

      {/* Edit Quran Progress Modal */}
      <Modal
        open={Boolean(editingQuran)}
        onClose={() => setEditingQuran(null)}
        title={t('spiritual.quran.editEntry')}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!editSurahName.trim() || (!editDimRead && !editDimMemorized && !editDimUnderstood)) {
              return;
            }
            updateQuranMutation.mutate();
          }}
          className="flex flex-col gap-3"
        >
          <Input
            label={t('spiritual.quran.surahName')}
            value={editSurahName}
            onChange={(e) => setEditSurahName(e.target.value)}
            required
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label={t('spiritual.quran.fromAyah')}
              type="number"
              min={1}
              max={286}
              value={editFromAyah}
              onChange={(e) => setEditFromAyah(Number(e.target.value))}
              required
            />
            <Input
              label={t('spiritual.quran.toAyah')}
              type="number"
              min={1}
              max={286}
              value={editToAyah}
              onChange={(e) => setEditToAyah(Number(e.target.value))}
              required
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['read', editDimRead, setEditDimRead],
                ['memorized', editDimMemorized, setEditDimMemorized],
                ['understood', editDimUnderstood, setEditDimUnderstood],
              ] as const
            ).map(([dimKey, checked, setter]) => (
              <button
                key={dimKey}
                type="button"
                onClick={() => setter(!checked)}
                aria-pressed={checked}
                className={`min-h-11 rounded-full px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  checked
                    ? 'brand-gradient-bg text-white'
                    : 'border border-[var(--glass-border)] bg-white text-[var(--text-secondary)]'
                }`}
              >
                {t(`spiritual.quran.dimensions.${dimKey}`)}
              </button>
            ))}
          </div>
          <label className="inline-flex min-h-11 items-center gap-2.5 text-sm text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={editQuranCompleted}
              onChange={(e) => setEditQuranCompleted(e.target.checked)}
              className="h-5 w-5 accent-[var(--color-primary)]"
            />
            <span>{t('spiritual.quran.completedLabel')}</span>
          </label>
          <Input
            label={t('common.notes')}
            value={editQuranNotes}
            onChange={(e) => setEditQuranNotes(e.target.value)}
          />
          <div className="mt-2 flex flex-wrap-reverse justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditingQuran(null)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" isLoading={updateQuranMutation.isPending}>
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

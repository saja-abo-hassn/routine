import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AdhkarCategory } from '@routine/shared';
import { BookHeart, BookOpenCheck, Check, MoonStar, RotateCcw, Sparkles, Star, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { GlassCard } from '../../../components/ui/GlassCard';
import { Input } from '../../../components/ui/Input';
import { PillarPageHeader } from '../../../components/ui/PillarPageHeader';
import { getTodayDateKey } from '../../../lib/date';
import { queryKeys } from '../../../lib/queryKeys';
import { useAuthStore } from '../../../stores/authStore';
import { useUiStore } from '../../../stores/uiStore';
import { spiritualApi } from '../pillarsApi';

type SpiritualTab = 'adhkar' | 'quran' | 'journal';
type QuranFilter = 'all' | 'read' | 'memorized' | 'understood';

const ADHKAR_CATEGORIES: readonly AdhkarCategory[] = ['morning', 'evening', 'sleep'];

export function SpiritualPage() {
  const { t, i18n } = useTranslation('pillars');
  const user = useAuthStore((state) => state.user);
  const storeLang = useUiStore((state) => state.language);
  const language = i18n.language === 'ar' ? 'ar' : storeLang;
  const queryClient = useQueryClient();

  const today = getTodayDateKey(user?.timezone);
  const [activeTab, setActiveTab] = useState<SpiritualTab>('adhkar');
  const [adhkarCategory, setAdhkarCategory] = useState<AdhkarCategory>('morning');
  const [quranFilter, setQuranFilter] = useState<QuranFilter>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  // Queries
  const catalogQuery = useQuery({
    queryKey: queryKeys.spiritual.catalog,
    queryFn: spiritualApi.getCatalog,
  });

  const dailyAdhkarQuery = useQuery({
    queryKey: queryKeys.spiritual.adhkar(today),
    queryFn: () => spiritualApi.getDailyAdhkar(today),
  });

  const quranQuery = useQuery({
    queryKey: queryKeys.spiritual.quran(quranFilter),
    queryFn: () => spiritualApi.listQuran(quranFilter === 'all' ? undefined : quranFilter),
  });

  const reflectionsQuery = useQuery({
    queryKey: queryKeys.spiritual.reflections(favoritesOnly),
    queryFn: () => spiritualApi.listReflections(favoritesOnly),
  });

  // Adhkar mutation
  const adhkarMutation = useMutation({
    mutationFn: (payload: { category: AdhkarCategory; dhikrId: string; action: 'increment' | 'complete' | 'reset' }) =>
      spiritualApi.updateAdhkarCounter(today, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.spiritual.adhkar(today) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary(today) });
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
      void queryClient.invalidateQueries({ queryKey: ['pillars', 'spiritual', 'quran'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary(today) });
    },
  });

  const deleteQuranMutation = useMutation({
    mutationFn: (id: string) => spiritualApi.deleteQuran(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['pillars', 'spiritual', 'quran'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary(today) });
    },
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
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary(today) });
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
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary(today) });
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

  const catalogItems = catalogQuery.data?.[adhkarCategory] ?? [];
  const sectionCounters = dailyAdhkarQuery.data?.sections[adhkarCategory]?.counters ?? [];
  const counterMap = new Map(sectionCounters.map((c) => [c.dhikrId, c]));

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
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all cursor-pointer ${
                isActive
                  ? 'brand-gradient-bg text-white shadow-sm'
                  : 'border border-[var(--glass-border)] bg-white/80 text-[var(--text-secondary)] hover:bg-white'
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
          <div className="flex flex-wrap gap-2">
            {ADHKAR_CATEGORIES.map((category) => {
              const isCompleted = dailyAdhkarQuery.data?.sections[category]?.completed ?? false;
              const isSelected = adhkarCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setAdhkarCategory(category)}
                  className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'border-2 border-[var(--color-primary-vivid)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                      : 'border border-[var(--glass-border)] bg-white/80 text-[var(--text-secondary)]'
                  }`}
                >
                  <span>{t(`spiritual.adhkar.${category}`)}</span>
                  {isCompleted ? (
                    <Badge tone="success">
                      <Check className="h-3 w-3" />
                    </Badge>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-4">
            {catalogItems.map((item) => {
              const state = counterMap.get(item.id);
              const currentCount = state?.currentCount ?? 0;
              const isDone = currentCount >= item.targetCount;
              return (
                <GlassCard key={item.id} className="p-5 text-start">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-extrabold text-[var(--text-primary)]">
                      {language === 'ar' ? item.titleAr : item.titleEn}
                    </h3>
                    <div className="flex items-center gap-2">
                      <Badge tone={isDone ? 'success' : 'violet'} className="tabular-nums">
                        {currentCount} / {item.targetCount}
                      </Badge>
                      <span className="text-xs text-[var(--text-muted)]">
                        {language === 'ar' ? item.sourceAr : item.sourceEn}
                      </span>
                    </div>
                  </div>

                  <p
                    dir="rtl"
                    className="mt-3 rounded-2xl bg-[var(--bg-canvas)]/80 p-4 text-right text-lg leading-loose font-medium text-[var(--text-primary)]"
                  >
                    {item.arabicText}
                  </p>

                  {language === 'en' ? (
                    <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-muted)]">
                      {item.englishTranslation}
                    </p>
                  ) : null}

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      disabled={isDone}
                      onClick={() =>
                        adhkarMutation.mutate({
                          category: adhkarCategory,
                          dhikrId: item.id,
                          action: 'increment',
                        })
                      }
                      className={`min-h-10 rounded-full px-5 text-sm font-bold text-white cursor-pointer border-0 disabled:opacity-55 ${
                        isDone ? 'bg-[var(--color-success)]' : 'brand-gradient-bg'
                      }`}
                    >
                      {isDone ? t('spiritual.adhkar.completedBadge') : t('spiritual.adhkar.tap')}
                    </motion.button>

                    {!isDone && item.targetCount > 1 ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          adhkarMutation.mutate({
                            category: adhkarCategory,
                            dhikrId: item.id,
                            action: 'complete',
                          })
                        }
                      >
                        {t('spiritual.adhkar.complete')}
                      </Button>
                    ) : null}

                    {currentCount > 0 ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          adhkarMutation.mutate({
                            category: adhkarCategory,
                            dhikrId: item.id,
                            action: 'reset',
                          })
                        }
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('spiritual.adhkar.reset')}</span>
                      </Button>
                    ) : null}
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Tab 2: Quran Tracker (Memorized / Understood / Read) */}
      {activeTab === 'quran' ? (
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <GlassCard className="p-5 text-start lg:col-span-5">
            <h2 className="mb-4 text-base font-extrabold text-[var(--text-primary)]">
              {t('spiritual.quran.title')}
            </h2>

            <form onSubmit={handleCreateQuran} className="flex flex-col gap-3">
              <div className="grid grid-cols-3 gap-3">
                <Input
                  label={t('spiritual.quran.surahNumber')}
                  type="number"
                  min={1}
                  max={114}
                  value={surahNumber}
                  onChange={(e) => setSurahNumber(Number(e.target.value))}
                  required
                />
                <div className="col-span-2">
                  <Input
                    label={t('spiritual.quran.surahName')}
                    value={surahName}
                    onChange={(e) => setSurahName(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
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
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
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

          <GlassCard className="p-5 text-start lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'read', 'memorized', 'understood'] as const).map((filterKey) => (
                  <button
                    key={filterKey}
                    type="button"
                    onClick={() => setQuranFilter(filterKey)}
                    className={`rounded-full px-3 py-1 text-xs font-bold cursor-pointer ${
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

            {!quranQuery.data || quranQuery.data.entries.length === 0 ? (
              <EmptyState
                icon={<BookOpenCheck className="h-5 w-5" />}
                message={t('spiritual.quran.empty')}
              />
            ) : (
              <div className="flex flex-col gap-2.5">
                {quranQuery.data.entries.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--glass-border)] bg-white/80 p-3.5"
                  >
                    <div>
                      <p className="text-sm font-extrabold text-[var(--text-primary)]">
                        {entry.surahName} ({entry.fromAyah}–{entry.toAyah})
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {entry.dimensions.read ? (
                          <Badge tone="violet">{t('spiritual.quran.dimensions.read')}</Badge>
                        ) : null}
                        {entry.dimensions.memorized ? (
                          <Badge tone="rose">{t('spiritual.quran.dimensions.memorized')}</Badge>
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
                        <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{entry.notes}</p>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteQuranMutation.mutate(entry.id)}
                      aria-label={t('common.delete')}
                      className="text-[var(--text-muted)] hover:text-[var(--color-danger)] bg-transparent border-0 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </section>
      ) : null}

      {/* Tab 3: Ayah Reflection Journal */}
      {activeTab === 'journal' ? (
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <GlassCard className="p-5 text-start lg:col-span-5">
            <h2 className="mb-4 text-base font-extrabold text-[var(--text-primary)]">
              {t('spiritual.journal.title')}
            </h2>

            <form onSubmit={handleCreateReflection} className="flex flex-col gap-3">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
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

              <label className="inline-flex items-center gap-2 text-sm text-[var(--text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={refFavorite}
                  onChange={(e) => setRefFavorite(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-accent)]"
                />
                <span>{t('spiritual.journal.favorite')}</span>
              </label>

              <Button type="submit" isLoading={createReflectionMutation.isPending}>
                {t('spiritual.journal.saveReflection')}
              </Button>
            </form>
          </GlassCard>

          <GlassCard className="p-5 text-start lg:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-[var(--text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={favoritesOnly}
                  onChange={(e) => setFavoritesOnly(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-accent)]"
                />
                <span>{t('spiritual.journal.favoritesOnly')}</span>
              </label>
            </div>

            {!reflectionsQuery.data || reflectionsQuery.data.length === 0 ? (
              <EmptyState
                icon={<BookHeart className="h-5 w-5" />}
                message={t('spiritual.journal.empty')}
              />
            ) : (
              <div className="flex flex-col gap-3">
                {reflectionsQuery.data.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-[var(--glass-border)] bg-white/85 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="violet">
                        {item.surahName} : {item.ayahNumber}
                      </Badge>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            toggleFavoriteMutation.mutate({
                              id: item.id,
                              isFavorite: !item.isFavorite,
                            })
                          }
                          aria-label={t('spiritual.journal.favorite')}
                          className="bg-transparent border-0 p-1 cursor-pointer"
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
                          className="text-[var(--text-muted)] hover:text-[var(--color-danger)] bg-transparent border-0 p-1 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {item.ayahText ? (
                      <p
                        dir="rtl"
                        className="mt-2.5 rounded-xl bg-[var(--bg-canvas)] p-3 text-right text-base font-medium text-[var(--text-primary)]"
                      >
                        {item.ayahText}
                      </p>
                    ) : null}

                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {item.reflection}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </section>
      ) : null}
    </div>
  );
}

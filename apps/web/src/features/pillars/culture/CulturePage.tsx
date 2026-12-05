import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { BookStatus } from '@routine/shared';
import { BookOpen, Check, ExternalLink, FileText, Headphones, StickyNote, Trash2 } from 'lucide-react';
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
import { cultureApi, type BookDto } from '../pillarsApi';

type CultureTab = 'books' | 'articles' | 'podcasts';

export function CulturePage() {
  const { t } = useTranslation('pillars');
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();

  const today = getTodayDateKey(user?.timezone);
  const [activeTab, setActiveTab] = useState<CultureTab>('books');
  const [bookFilter, setBookFilter] = useState<'all' | BookStatus>('all');
  const [expandedBookId, setExpandedBookId] = useState<string | null>(null);

  // Queries
  const booksQuery = useQuery({
    queryKey: queryKeys.culture.books(bookFilter === 'all' ? undefined : bookFilter),
    queryFn: () => cultureApi.listBooks(bookFilter === 'all' ? undefined : bookFilter),
  });

  const articlesQuery = useQuery({
    queryKey: queryKeys.culture.articles(),
    queryFn: () => cultureApi.listArticles(),
  });

  const podcastsQuery = useQuery({
    queryKey: queryKeys.culture.podcasts(),
    queryFn: () => cultureApi.listPodcasts(),
  });

  const invalidateCulture = () => {
    void queryClient.invalidateQueries({ queryKey: ['pillars', 'culture'] });
    void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary(today) });
  };

  // Book form state
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookStatus, setBookStatus] = useState<BookStatus>('reading');
  const [totalPages, setTotalPages] = useState(250);
  const [currentPage, setCurrentPage] = useState(0);

  const createBookMutation = useMutation({
    mutationFn: () =>
      cultureApi.createBook({
        title: bookTitle.trim(),
        author: bookAuthor.trim(),
        status: bookStatus,
        totalPages: Number(totalPages),
        currentPage: Number(currentPage),
      }),
    onSuccess: () => {
      setBookTitle('');
      setBookAuthor('');
      setCurrentPage(0);
      invalidateCulture();
    },
  });

  const updateBookMutation = useMutation({
    mutationFn: ({ id, currentPage: page, status }: { id: string; currentPage?: number; status?: BookStatus }) =>
      cultureApi.updateBook(id, {
        ...(page !== undefined ? { currentPage: page } : {}),
        ...(status !== undefined ? { status } : {}),
      }),
    onSuccess: invalidateCulture,
  });

  const deleteBookMutation = useMutation({
    mutationFn: (id: string) => cultureApi.deleteBook(id),
    onSuccess: invalidateCulture,
  });

  // Takeaway state per book
  const [takeawayText, setTakeawayText] = useState('');
  const [takeawayPage, setTakeawayPage] = useState('');

  const addTakeawayMutation = useMutation({
    mutationFn: (bookId: string) =>
      cultureApi.addTakeaway(bookId, {
        content: takeawayText.trim(),
        ...(takeawayPage ? { pageNumber: Number(takeawayPage) } : {}),
      }),
    onSuccess: () => {
      setTakeawayText('');
      setTakeawayPage('');
      invalidateCulture();
    },
  });

  const deleteTakeawayMutation = useMutation({
    mutationFn: ({ bookId, takeawayId }: { bookId: string; takeawayId: string }) =>
      cultureApi.deleteTakeaway(bookId, takeawayId),
    onSuccess: invalidateCulture,
  });

  // Article form state
  const [articleTitle, setArticleTitle] = useState('');
  const [articleUrl, setArticleUrl] = useState('');
  const [articleSource, setArticleSource] = useState('');

  const createArticleMutation = useMutation({
    mutationFn: () =>
      cultureApi.createArticle({
        title: articleTitle.trim(),
        ...(articleUrl.trim() ? { url: articleUrl.trim() } : {}),
        ...(articleSource.trim() ? { source: articleSource.trim() } : {}),
        status: 'want_to_read',
      }),
    onSuccess: () => {
      setArticleTitle('');
      setArticleUrl('');
      setArticleSource('');
      invalidateCulture();
    },
  });

  const toggleArticleMutation = useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: boolean }) =>
      cultureApi.updateArticle(id, { status: completed ? 'completed' : 'want_to_read' }),
    onSuccess: invalidateCulture,
  });

  const deleteArticleMutation = useMutation({
    mutationFn: (id: string) => cultureApi.deleteArticle(id),
    onSuccess: invalidateCulture,
  });

  // Podcast form state
  const [showName, setShowName] = useState('');
  const [episodeTitle, setEpisodeTitle] = useState('');
  const [episodeUrl, setEpisodeUrl] = useState('');
  const [podcastNotes, setPodcastNotes] = useState('');

  const createPodcastMutation = useMutation({
    mutationFn: () =>
      cultureApi.createPodcast({
        showName: showName.trim(),
        episodeTitle: episodeTitle.trim(),
        ...(episodeUrl.trim() ? { episodeUrl: episodeUrl.trim() } : {}),
        ...(podcastNotes.trim() ? { takeaways: podcastNotes.trim() } : {}),
        status: 'to_listen',
      }),
    onSuccess: () => {
      setShowName('');
      setEpisodeTitle('');
      setEpisodeUrl('');
      setPodcastNotes('');
      invalidateCulture();
    },
  });

  const togglePodcastMutation = useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: boolean }) =>
      cultureApi.updatePodcast(id, { status: completed ? 'completed' : 'to_listen' }),
    onSuccess: invalidateCulture,
  });

  const deletePodcastMutation = useMutation({
    mutationFn: (id: string) => cultureApi.deletePodcast(id),
    onSuccess: invalidateCulture,
  });

  const handleCreateBook = (event: FormEvent) => {
    event.preventDefault();
    if (!bookTitle.trim() || !bookAuthor.trim()) return;
    createBookMutation.mutate();
  };

  const handleAdvancePages = (book: BookDto, delta: number) => {
    const next = Math.min(book.totalPages, Math.max(0, book.currentPage + delta));
    updateBookMutation.mutate({ id: book.id, currentPage: next });
  };

  return (
    <div className="flex flex-col gap-6">
      <PillarPageHeader
        icon={<BookOpen className="h-5 w-5" />}
        title={t('culture.title')}
        subtitle={t('culture.subtitle')}
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist">
        {(
          [
            ['books', BookOpen],
            ['articles', FileText],
            ['podcasts', Headphones],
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
              <span>{t(`culture.tabs.${tabKey}`)}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Books & Takeaways */}
      {activeTab === 'books' ? (
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <GlassCard className="p-5 text-start lg:col-span-4">
            <h2 className="mb-4 text-base font-extrabold text-[var(--text-primary)]">
              {t('culture.books.addBook')}
            </h2>

            <form onSubmit={handleCreateBook} className="flex flex-col gap-3">
              <Input
                label={t('culture.books.title')}
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                required
              />
              <Input
                label={t('culture.books.author')}
                value={bookAuthor}
                onChange={(e) => setBookAuthor(e.target.value)}
                required
              />

              <label className="flex flex-col gap-1 text-start">
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  {t('culture.books.status')}
                </span>
                <select
                  value={bookStatus}
                  onChange={(e) => setBookStatus(e.target.value as BookStatus)}
                  className="min-h-10 rounded-xl border border-[var(--glass-border)] bg-white px-3 text-sm"
                >
                  <option value="reading">{t('culture.books.statuses.reading')}</option>
                  <option value="want_to_read">{t('culture.books.statuses.want_to_read')}</option>
                  <option value="completed">{t('culture.books.statuses.completed')}</option>
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label={t('culture.books.totalPages')}
                  type="number"
                  min={1}
                  max={10000}
                  value={totalPages}
                  onChange={(e) => setTotalPages(Number(e.target.value))}
                />
                <Input
                  label={t('culture.books.currentPage')}
                  type="number"
                  min={0}
                  max={totalPages}
                  value={currentPage}
                  onChange={(e) => setCurrentPage(Number(e.target.value))}
                />
              </div>

              <Button type="submit" isLoading={createBookMutation.isPending}>
                {t('culture.books.addBook')}
              </Button>
            </form>
          </GlassCard>

          <GlassCard className="p-5 text-start lg:col-span-8">
            <div className="mb-4 flex flex-wrap gap-1.5">
              {(['all', 'reading', 'want_to_read', 'completed'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setBookFilter(status)}
                  className={`rounded-full px-3 py-1 text-xs font-bold cursor-pointer ${
                    bookFilter === status
                      ? 'brand-gradient-bg text-white'
                      : 'border border-[var(--glass-border)] bg-white text-[var(--text-secondary)]'
                  }`}
                >
                  {status === 'all' ? t('common.all') : t(`culture.books.statuses.${status}`)}
                </button>
              ))}
            </div>

            {!booksQuery.data || booksQuery.data.length === 0 ? (
              <EmptyState icon={<BookOpen className="h-5 w-5" />} message={t('culture.books.empty')} />
            ) : (
              <div className="flex flex-col gap-3">
                {booksQuery.data.map((book) => {
                  const isExpanded = expandedBookId === book.id;
                  return (
                    <div
                      key={book.id}
                      className="rounded-2xl border border-[var(--glass-border)] bg-white/85 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
                            {book.title}
                          </h3>
                          <p className="text-xs text-[var(--text-muted)]">{book.author}</p>
                        </div>

                        <div className="flex items-center gap-2">
                          <Badge
                            tone={
                              book.status === 'completed'
                                ? 'success'
                                : book.status === 'reading'
                                  ? 'violet'
                                  : 'rose'
                            }
                          >
                            {t(`culture.books.statuses.${book.status}`)}
                          </Badge>
                          <button
                            type="button"
                            onClick={() => deleteBookMutation.mutate(book.id)}
                            aria-label={t('common.delete')}
                            className="text-[var(--text-muted)] hover:text-[var(--color-danger)] bg-transparent border-0 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-3">
                        <div className="mb-1 flex items-center justify-between text-xs font-semibold tabular-nums">
                          <span className="text-[var(--text-secondary)]">
                            {book.currentPage} / {book.totalPages}
                          </span>
                          <span className="text-[var(--color-primary)]">{book.progressPercent}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-primary-soft)]">
                          <div
                            className="brand-gradient-bg h-full rounded-full transition-all duration-300"
                            style={{ width: `${book.progressPercent}%` }}
                          />
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handleAdvancePages(book, 10)}
                          >
                            +10 p
                          </Button>
                          {book.status !== 'completed' ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                updateBookMutation.mutate({ id: book.id, status: 'completed' })
                              }
                            >
                              {t('common.completed')}
                            </Button>
                          ) : null}
                        </div>

                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setExpandedBookId(isExpanded ? null : book.id)}
                        >
                          <StickyNote className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {t('culture.books.takeaways')} ({book.takeaways.length})
                          </span>
                        </Button>
                      </div>

                      {isExpanded ? (
                        <div className="mt-4 border-t border-[var(--glass-border)] pt-3">
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              if (!takeawayText.trim()) return;
                              addTakeawayMutation.mutate(book.id);
                            }}
                            className="flex flex-col gap-2 sm:flex-row"
                          >
                            <input
                              type="text"
                              value={takeawayText}
                              onChange={(e) => setTakeawayText(e.target.value)}
                              placeholder={t('culture.books.addTakeawayPlaceholder')}
                              className="flex-1 min-h-9 rounded-xl border border-[var(--glass-border)] bg-white px-3 text-xs"
                              required
                            />
                            <input
                              type="number"
                              min={1}
                              max={book.totalPages}
                              value={takeawayPage}
                              onChange={(e) => setTakeawayPage(e.target.value)}
                              placeholder={t('culture.books.pageOptional')}
                              className="w-20 min-h-9 rounded-xl border border-[var(--glass-border)] bg-white px-2 text-xs tabular-nums"
                            />
                            <Button type="submit" size="sm">
                              {t('culture.books.saveNote')}
                            </Button>
                          </form>

                          <div className="mt-3 flex flex-col gap-2">
                            {book.takeaways.map((note) => (
                              <div
                                key={note.id}
                                className="flex items-start justify-between gap-2 rounded-xl bg-[var(--bg-canvas)] p-2.5 text-xs"
                              >
                                <p className="text-[var(--text-secondary)]">
                                  {note.pageNumber ? (
                                    <span className="me-1.5 font-bold text-[var(--color-primary)] tabular-nums">
                                      p.{note.pageNumber}:
                                    </span>
                                  ) : null}
                                  {note.content}
                                </p>
                                <button
                                  type="button"
                                  onClick={() =>
                                    deleteTakeawayMutation.mutate({
                                      bookId: book.id,
                                      takeawayId: note.id,
                                    })
                                  }
                                  aria-label={t('common.delete')}
                                  className="text-[var(--text-muted)] hover:text-[var(--color-danger)] bg-transparent border-0 cursor-pointer"
                                >
                                  ×
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </GlassCard>
        </section>
      ) : null}

      {/* Tab 2: Articles Wishlist */}
      {activeTab === 'articles' ? (
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <GlassCard className="p-5 text-start lg:col-span-4">
            <h2 className="mb-4 text-base font-extrabold text-[var(--text-primary)]">
              {t('culture.articles.addArticle')}
            </h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!articleTitle.trim()) return;
                createArticleMutation.mutate();
              }}
              className="flex flex-col gap-3"
            >
              <Input
                label={t('culture.articles.title')}
                value={articleTitle}
                onChange={(e) => setArticleTitle(e.target.value)}
                required
              />
              <Input
                label={t('culture.articles.url')}
                type="url"
                value={articleUrl}
                onChange={(e) => setArticleUrl(e.target.value)}
              />
              <Input
                label={t('culture.articles.source')}
                value={articleSource}
                onChange={(e) => setArticleSource(e.target.value)}
              />
              <Button type="submit" isLoading={createArticleMutation.isPending}>
                {t('culture.articles.addArticle')}
              </Button>
            </form>
          </GlassCard>

          <GlassCard className="p-5 text-start lg:col-span-8">
            {!articlesQuery.data || articlesQuery.data.length === 0 ? (
              <EmptyState
                icon={<FileText className="h-5 w-5" />}
                message={t('culture.articles.empty')}
              />
            ) : (
              <div className="flex flex-col gap-2.5">
                {articlesQuery.data.map((article) => {
                  const done = article.status === 'completed';
                  return (
                    <div
                      key={article.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--glass-border)] bg-white/85 p-3.5"
                    >
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            toggleArticleMutation.mutate({ id: article.id, completed: !done })
                          }
                          aria-label={article.title}
                          className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border cursor-pointer ${
                            done
                              ? 'brand-gradient-bg border-transparent text-white'
                              : 'border-[var(--glass-border)] bg-white text-transparent'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <div>
                          <p
                            className={`text-sm font-bold ${
                              done
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {article.title}
                          </p>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-[var(--text-muted)]">
                            {article.source ? <span>{article.source}</span> : null}
                            {article.url ? (
                              <a
                                href={article.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[var(--color-primary)]"
                              >
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => deleteArticleMutation.mutate(article.id)}
                        aria-label={t('common.delete')}
                        className="text-[var(--text-muted)] hover:text-[var(--color-danger)] bg-transparent border-0 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </GlassCard>
        </section>
      ) : null}

      {/* Tab 3: Podcasts Hub */}
      {activeTab === 'podcasts' ? (
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <GlassCard className="p-5 text-start lg:col-span-4">
            <h2 className="mb-4 text-base font-extrabold text-[var(--text-primary)]">
              {t('culture.podcasts.addPodcast')}
            </h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!showName.trim() || !episodeTitle.trim()) return;
                createPodcastMutation.mutate();
              }}
              className="flex flex-col gap-3"
            >
              <Input
                label={t('culture.podcasts.showName')}
                value={showName}
                onChange={(e) => setShowName(e.target.value)}
                required
              />
              <Input
                label={t('culture.podcasts.episodeTitle')}
                value={episodeTitle}
                onChange={(e) => setEpisodeTitle(e.target.value)}
                required
              />
              <Input
                label={t('culture.podcasts.episodeUrl')}
                type="url"
                value={episodeUrl}
                onChange={(e) => setEpisodeUrl(e.target.value)}
              />
              <label className="flex flex-col gap-1.5 text-start">
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  {t('culture.podcasts.takeaways')}
                </span>
                <textarea
                  rows={3}
                  value={podcastNotes}
                  onChange={(e) => setPodcastNotes(e.target.value)}
                  className="w-full rounded-xl border border-[var(--glass-border)] bg-white/95 p-3 text-sm"
                />
              </label>

              <Button type="submit" isLoading={createPodcastMutation.isPending}>
                {t('culture.podcasts.addPodcast')}
              </Button>
            </form>
          </GlassCard>

          <GlassCard className="p-5 text-start lg:col-span-8">
            {!podcastsQuery.data || podcastsQuery.data.length === 0 ? (
              <EmptyState
                icon={<Headphones className="h-5 w-5" />}
                message={t('culture.podcasts.empty')}
              />
            ) : (
              <div className="flex flex-col gap-3">
                {podcastsQuery.data.map((podcast) => {
                  const done = podcast.status === 'completed';
                  return (
                    <div
                      key={podcast.id}
                      className="rounded-2xl border border-[var(--glass-border)] bg-white/85 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              togglePodcastMutation.mutate({ id: podcast.id, completed: !done })
                            }
                            aria-label={podcast.episodeTitle}
                            className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border cursor-pointer ${
                              done
                                ? 'brand-gradient-bg border-transparent text-white'
                                : 'border-[var(--glass-border)] bg-white text-transparent'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <div>
                            <p className="text-xs font-bold text-[var(--color-primary)]">
                              {podcast.showName}
                            </p>
                            <p className="text-sm font-extrabold text-[var(--text-primary)]">
                              {podcast.episodeTitle}
                            </p>
                            {podcast.takeaways ? (
                              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                                {podcast.takeaways}
                              </p>
                            ) : null}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => deletePodcastMutation.mutate(podcast.id)}
                          aria-label={t('common.delete')}
                          className="text-[var(--text-muted)] hover:text-[var(--color-danger)] bg-transparent border-0 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </GlassCard>
        </section>
      ) : null}
    </div>
  );
}

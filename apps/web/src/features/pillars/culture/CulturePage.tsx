import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { BookStatus } from '@routine/shared';
import {
  BookOpen,
  Check,
  ExternalLink,
  FileText,
  Headphones,
  Pencil,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { GlassCard } from '../../../components/ui/GlassCard';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { PaginationBar } from '../../../components/ui/PaginationBar';
import { PillarPageHeader } from '../../../components/ui/PillarPageHeader';
import { queryKeys } from '../../../lib/queryKeys';
import {
  cultureApi,
  type ArticleDto,
  type BookDto,
  type PodcastDto,
} from '../pillarsApi';
import { invalidateRoutineSync } from '../syncQueries';

type CultureTab = 'books' | 'articles' | 'podcasts';
const PAGE_SIZE = 12;

export function CulturePage() {
  const { t } = useTranslation('pillars');
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<CultureTab>('books');
  const [bookFilter, setBookFilter] = useState<'all' | BookStatus>('all');
  const [expandedBookId, setExpandedBookId] = useState<string | null>(null);
  const [booksPage, setBooksPage] = useState(1);
  const [articlesPage, setArticlesPage] = useState(1);
  const [podcastsPage, setPodcastsPage] = useState(1);

  // Queries (tab-gated so inactive tabs don't fetch on mount)
  const booksQuery = useQuery({
    queryKey: queryKeys.culture.books(bookFilter === 'all' ? undefined : bookFilter),
    queryFn: () => cultureApi.listBooks(bookFilter === 'all' ? undefined : bookFilter),
    enabled: activeTab === 'books',
  });

  const articlesQuery = useQuery({
    queryKey: queryKeys.culture.articles(),
    queryFn: () => cultureApi.listArticles(),
    enabled: activeTab === 'articles',
  });

  const podcastsQuery = useQuery({
    queryKey: queryKeys.culture.podcasts(),
    queryFn: () => cultureApi.listPodcasts(),
    enabled: activeTab === 'podcasts',
  });

  const invalidateCulture = () => {
    void queryClient.invalidateQueries({ queryKey: ['pillars', 'culture'] });
    invalidateRoutineSync(queryClient);
  };

  // Edit modals state
  const [editingBook, setEditingBook] = useState<BookDto | null>(null);
  const [editBookTitle, setEditBookTitle] = useState('');
  const [editBookAuthor, setEditBookAuthor] = useState('');
  const [editBookStatus, setEditBookStatus] = useState<BookStatus>('reading');
  const [editBookTotalPages, setEditBookTotalPages] = useState(250);
  const [editBookCurrentPage, setEditBookCurrentPage] = useState(0);

  const openEditBookModal = (book: BookDto) => {
    setEditingBook(book);
    setEditBookTitle(book.title);
    setEditBookAuthor(book.author);
    setEditBookStatus(book.status);
    setEditBookTotalPages(book.totalPages);
    setEditBookCurrentPage(book.currentPage);
  };

  const [editingArticle, setEditingArticle] = useState<ArticleDto | null>(null);
  const [editArticleTitle, setEditArticleTitle] = useState('');
  const [editArticleUrl, setEditArticleUrl] = useState('');
  const [editArticleSource, setEditArticleSource] = useState('');

  const openEditArticleModal = (article: ArticleDto) => {
    setEditingArticle(article);
    setEditArticleTitle(article.title);
    setEditArticleUrl(article.url ?? '');
    setEditArticleSource(article.source ?? '');
  };

  const [editingPodcast, setEditingPodcast] = useState<PodcastDto | null>(null);
  const [editShowName, setEditShowName] = useState('');
  const [editEpisodeTitle, setEditEpisodeTitle] = useState('');
  const [editEpisodeUrl, setEditEpisodeUrl] = useState('');
  const [editPodcastNotes, setEditPodcastNotes] = useState('');

  const openEditPodcastModal = (podcast: PodcastDto) => {
    setEditingPodcast(podcast);
    setEditShowName(podcast.showName);
    setEditEpisodeTitle(podcast.episodeTitle);
    setEditEpisodeUrl(podcast.episodeUrl ?? '');
    setEditPodcastNotes(podcast.takeaways ?? '');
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

  const updateBookDetailsMutation = useMutation({
    mutationFn: () =>
      cultureApi.updateBook(editingBook!.id, {
        title: editBookTitle.trim(),
        author: editBookAuthor.trim(),
        status: editBookStatus,
        totalPages: Number(editBookTotalPages),
        currentPage: Math.min(Number(editBookTotalPages), Number(editBookCurrentPage)),
      }),
    onSuccess: () => {
      setEditingBook(null);
      invalidateCulture();
    },
  });

  const updateArticleDetailsMutation = useMutation({
    mutationFn: () =>
      cultureApi.updateArticle(editingArticle!.id, {
        title: editArticleTitle.trim(),
        url: editArticleUrl.trim() || null,
        source: editArticleSource.trim() || null,
      }),
    onSuccess: () => {
      setEditingArticle(null);
      invalidateCulture();
    },
  });

  const updatePodcastDetailsMutation = useMutation({
    mutationFn: () =>
      cultureApi.updatePodcast(editingPodcast!.id, {
        showName: editShowName.trim(),
        episodeTitle: editEpisodeTitle.trim(),
        episodeUrl: editEpisodeUrl.trim() || null,
        takeaways: editPodcastNotes.trim() || null,
      }),
    onSuccess: () => {
      setEditingPodcast(null);
      invalidateCulture();
    },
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
              className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all cursor-pointer ${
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
          <GlassCard className="p-4 sm:p-5 text-start lg:col-span-4">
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
                  className="min-h-11 rounded-xl border border-[var(--glass-border)] bg-white px-3 text-sm"
                >
                  <option value="reading">{t('culture.books.statuses.reading')}</option>
                  <option value="want_to_read">{t('culture.books.statuses.want_to_read')}</option>
                  <option value="completed">{t('culture.books.statuses.completed')}</option>
                </select>
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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

          <GlassCard className="p-4 sm:p-5 text-start lg:col-span-8">
            <div className="mb-4 flex flex-wrap gap-2">
              {(['all', 'reading', 'want_to_read', 'completed'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => {
                    setBookFilter(status);
                    setBooksPage(1);
                  }}
                  className={`min-h-11 min-w-11 rounded-full px-4 py-2 text-xs font-bold cursor-pointer ${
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
              <>
                <div className="flex flex-col gap-3">
                  {booksQuery.data
                    .slice((booksPage - 1) * PAGE_SIZE, booksPage * PAGE_SIZE)
                    .map((book) => {
                  const isExpanded = expandedBookId === book.id;
                  return (
                    <div
                      key={book.id}
                      className="rounded-2xl border border-[var(--glass-border)] bg-white/85 p-3.5 sm:p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <h3 className="break-words text-sm font-extrabold text-[var(--text-primary)]">
                            {book.title}
                          </h3>
                          <p className="break-words text-xs text-[var(--text-muted)]">{book.author}</p>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-1">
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
                            onClick={() => openEditBookModal(book)}
                            aria-label={t('culture.books.editBook')}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)] bg-transparent border-0 cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteBookMutation.mutate(book.id)}
                            aria-label={t('common.delete')}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)] bg-transparent border-0 cursor-pointer"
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
                            className="brand-gradient-bg h-full w-full origin-left rtl:origin-right rounded-full transition-transform duration-300 ease-out"
                            style={{
                              transform: `scaleX(${Math.min(1, Math.max(0, book.progressPercent / 100))})`,
                            }}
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
                              className="min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--glass-border)] bg-white px-3 text-xs"
                              required
                            />
                            <input
                              type="number"
                              min={1}
                              max={book.totalPages}
                              value={takeawayPage}
                              onChange={(e) => setTakeawayPage(e.target.value)}
                              placeholder={t('culture.books.pageOptional')}
                              className="min-h-11 w-full sm:w-24 rounded-xl border border-[var(--glass-border)] bg-white px-2.5 text-xs tabular-nums"
                            />
                            <Button type="submit" size="sm">
                              {t('culture.books.saveNote')}
                            </Button>
                          </form>

                          <div className="mt-3 flex flex-col gap-2">
                            {book.takeaways.map((note) => (
                              <div
                                key={note.id}
                                className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-canvas)] ps-3 pe-1 py-1.5 text-xs"
                              >
                                <p className="min-w-0 break-words text-[var(--text-secondary)]">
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
                                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base text-[var(--text-muted)] hover:text-[var(--color-danger)] bg-transparent border-0 cursor-pointer"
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
              <PaginationBar
                page={booksPage}
                totalItems={booksQuery.data.length}
                pageSize={PAGE_SIZE}
                onPageChange={setBooksPage}
              />
              </>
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
              <>
                <div className="flex flex-col gap-2.5">
                  {articlesQuery.data
                    .slice((articlesPage - 1) * PAGE_SIZE, articlesPage * PAGE_SIZE)
                    .map((article) => {
                  const done = article.status === 'completed';
                  return (
                    <div
                      key={article.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--glass-border)] bg-white/85 p-3.5"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            toggleArticleMutation.mutate({ id: article.id, completed: !done })
                          }
                          aria-label={article.title}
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
                            className={`break-words text-sm font-bold ${
                              done
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {article.title}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                            {article.source ? (
                              <span className="break-words">{article.source}</span>
                            ) : null}
                            {(() => {
                              let safeArticleUrl: string | null = null;
                              if (article.url) {
                                try {
                                  const parsed = new URL(article.url);
                                  if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
                                    safeArticleUrl = parsed.toString();
                                  }
                                } catch {
                                  safeArticleUrl = null;
                                }
                              }
                              return safeArticleUrl ? (
                                <a
                                  href={safeArticleUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={article.title}
                                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
                                >
                                  <ExternalLink className="h-4 w-4" />
                                </a>
                              ) : null;
                            })()}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditArticleModal(article)}
                          aria-label={t('culture.articles.editArticle')}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)] bg-transparent border-0 cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteArticleMutation.mutate(article.id)}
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
                page={articlesPage}
                totalItems={articlesQuery.data.length}
                pageSize={PAGE_SIZE}
                onPageChange={setArticlesPage}
              />
              </>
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
              <>
                <div className="flex flex-col gap-3">
                  {podcastsQuery.data
                    .slice((podcastsPage - 1) * PAGE_SIZE, podcastsPage * PAGE_SIZE)
                    .map((podcast) => {
                  const done = podcast.status === 'completed';
                  return (
                    <div
                      key={podcast.id}
                      className="rounded-2xl border border-[var(--glass-border)] bg-white/85 p-3.5 sm:p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 flex-1 items-start gap-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              togglePodcastMutation.mutate({ id: podcast.id, completed: !done })
                            }
                            aria-label={podcast.episodeTitle}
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
                            <p className="break-words text-xs font-bold text-[var(--color-primary)]">
                              {podcast.showName}
                            </p>
                            <p className="break-words text-sm font-extrabold text-[var(--text-primary)]">
                              {podcast.episodeTitle}
                            </p>
                            {podcast.takeaways ? (
                              <p className="mt-1.5 break-words text-xs leading-relaxed text-[var(--text-secondary)]">
                                {podcast.takeaways}
                              </p>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditPodcastModal(podcast)}
                            aria-label={t('culture.podcasts.editPodcast')}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)] bg-transparent border-0 cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deletePodcastMutation.mutate(podcast.id)}
                            aria-label={t('common.delete')}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)] bg-transparent border-0 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <PaginationBar
                page={podcastsPage}
                totalItems={podcastsQuery.data.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPodcastsPage}
              />
              </>
            )}
          </GlassCard>
        </section>
      ) : null}

      {/* Edit Book Modal */}
      <Modal
        open={Boolean(editingBook)}
        onClose={() => setEditingBook(null)}
        title={t('culture.books.editBook')}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!editBookTitle.trim() || !editBookAuthor.trim()) return;
            updateBookDetailsMutation.mutate();
          }}
          className="flex flex-col gap-3"
        >
          <Input
            label={t('culture.books.title')}
            value={editBookTitle}
            onChange={(e) => setEditBookTitle(e.target.value)}
            required
          />
          <Input
            label={t('culture.books.author')}
            value={editBookAuthor}
            onChange={(e) => setEditBookAuthor(e.target.value)}
            required
          />
          <label className="flex flex-col gap-1 text-start">
            <span className="text-sm font-semibold text-[var(--text-primary)]">
              {t('culture.books.status')}
            </span>
            <select
              value={editBookStatus}
              onChange={(e) => setEditBookStatus(e.target.value as BookStatus)}
              className="min-h-11 rounded-xl border border-[var(--glass-border)] bg-white px-3 text-sm"
            >
              <option value="reading">{t('culture.books.statuses.reading')}</option>
              <option value="want_to_read">{t('culture.books.statuses.want_to_read')}</option>
              <option value="completed">{t('culture.books.statuses.completed')}</option>
            </select>
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label={t('culture.books.totalPages')}
              type="number"
              min={1}
              max={10000}
              value={editBookTotalPages}
              onChange={(e) => setEditBookTotalPages(Number(e.target.value))}
            />
            <Input
              label={t('culture.books.currentPage')}
              type="number"
              min={0}
              max={editBookTotalPages}
              value={editBookCurrentPage}
              onChange={(e) => setEditBookCurrentPage(Number(e.target.value))}
            />
          </div>
          <div className="mt-2 flex flex-wrap-reverse justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditingBook(null)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" isLoading={updateBookDetailsMutation.isPending}>
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Article Modal */}
      <Modal
        open={Boolean(editingArticle)}
        onClose={() => setEditingArticle(null)}
        title={t('culture.articles.editArticle')}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!editArticleTitle.trim()) return;
            updateArticleDetailsMutation.mutate();
          }}
          className="flex flex-col gap-3"
        >
          <Input
            label={t('culture.articles.title')}
            value={editArticleTitle}
            onChange={(e) => setEditArticleTitle(e.target.value)}
            required
          />
          <Input
            label={t('culture.articles.url')}
            type="url"
            value={editArticleUrl}
            onChange={(e) => setEditArticleUrl(e.target.value)}
          />
          <Input
            label={t('culture.articles.source')}
            value={editArticleSource}
            onChange={(e) => setEditArticleSource(e.target.value)}
          />
          <div className="mt-2 flex flex-wrap-reverse justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditingArticle(null)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" isLoading={updateArticleDetailsMutation.isPending}>
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Podcast Modal */}
      <Modal
        open={Boolean(editingPodcast)}
        onClose={() => setEditingPodcast(null)}
        title={t('culture.podcasts.editPodcast')}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!editShowName.trim() || !editEpisodeTitle.trim()) return;
            updatePodcastDetailsMutation.mutate();
          }}
          className="flex flex-col gap-3"
        >
          <Input
            label={t('culture.podcasts.showName')}
            value={editShowName}
            onChange={(e) => setEditShowName(e.target.value)}
            required
          />
          <Input
            label={t('culture.podcasts.episodeTitle')}
            value={editEpisodeTitle}
            onChange={(e) => setEditEpisodeTitle(e.target.value)}
            required
          />
          <Input
            label={t('culture.podcasts.episodeUrl')}
            type="url"
            value={editEpisodeUrl}
            onChange={(e) => setEditEpisodeUrl(e.target.value)}
          />
          <label className="flex flex-col gap-1.5 text-start">
            <span className="text-sm font-semibold text-[var(--text-primary)]">
              {t('culture.podcasts.takeaways')}
            </span>
            <textarea
              rows={3}
              value={editPodcastNotes}
              onChange={(e) => setEditPodcastNotes(e.target.value)}
              className="w-full rounded-xl border border-[var(--glass-border)] bg-white/95 p-3 text-sm"
            />
          </label>
          <div className="mt-2 flex flex-wrap-reverse justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditingPodcast(null)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" isLoading={updatePodcastDetailsMutation.isPending}>
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

import crypto from 'node:crypto';
import type {
  AddBookTakeawayInput,
  ArticleStatus,
  BookStatus,
  CreateArticleInput,
  CreateBookInput,
  CreatePodcastInput,
  PodcastStatus,
  UpdateArticleInput,
  UpdateBookInput,
  UpdatePodcastInput,
} from '@routine/shared';
import type { BookRecord, CultureRepository } from '../repositories/culture.repository.js';
import { ApiError } from '../utils/api-error.js';

function enrichBook(book: BookRecord) {
  const progressPercent =
    book.totalPages > 0 ? Math.min(100, Math.round((book.currentPage / book.totalPages) * 100)) : 0;
  return {
    ...book,
    progressPercent,
  };
}

export class CultureService {
  constructor(private readonly cultureRepo: CultureRepository) {}

  async listBooks(userId: string, status?: BookStatus) {
    const books = await this.cultureRepo.listBooks(userId, status);
    return books.map(enrichBook);
  }

  async createBook(userId: string, input: CreateBookInput) {
    const now = new Date();
    const isCompleted = input.status === 'completed' || input.currentPage === input.totalPages;
    const effectiveStatus: BookStatus = isCompleted ? 'completed' : input.status;
    const effectiveCurrentPage = effectiveStatus === 'completed' ? input.totalPages : input.currentPage;

    const book = await this.cultureRepo.createBook(userId, {
      title: input.title,
      author: input.author,
      status: effectiveStatus,
      totalPages: input.totalPages,
      currentPage: effectiveCurrentPage,
      category: input.category ?? null,
      startedAt: effectiveStatus !== 'want_to_read' || effectiveCurrentPage > 0 ? now : null,
      finishedAt: effectiveStatus === 'completed' ? now : null,
    });
    return enrichBook(book);
  }

  async updateBook(userId: string, id: string, input: UpdateBookInput) {
    const existing = await this.cultureRepo.findBookById(userId, id);
    if (!existing) {
      throw ApiError.notFound('Book not found.', 'BOOK_NOT_FOUND');
    }

    const nextTotalPages = input.totalPages ?? existing.totalPages;
    const nextCurrentPage = input.currentPage ?? existing.currentPage;
    if (nextCurrentPage > nextTotalPages) {
      throw ApiError.badRequest(
        'Current page cannot exceed total pages.',
        undefined,
        'INVALID_PAGE_PROGRESS',
      );
    }

    const now = new Date();
    const patch: Parameters<CultureRepository['updateBook']>[2] = {};
    if (input.title !== undefined) patch.title = input.title;
    if (input.author !== undefined) patch.author = input.author;
    if (input.category !== undefined) patch.category = input.category;
    if (input.totalPages !== undefined) patch.totalPages = input.totalPages;
    if (input.currentPage !== undefined) patch.currentPage = input.currentPage;

    let nextStatus = input.status ?? existing.status;
    if (input.currentPage !== undefined && nextCurrentPage === nextTotalPages) {
      nextStatus = 'completed';
    }
    if (input.status === 'completed' && input.currentPage === undefined) {
      patch.currentPage = nextTotalPages;
    }

    patch.status = nextStatus;
    if (nextStatus === 'reading' && !existing.startedAt) {
      patch.startedAt = now;
    }
    if (nextStatus === 'completed') {
      patch.startedAt = existing.startedAt ?? now;
      patch.finishedAt = existing.finishedAt ?? now;
    } else if (input.status !== undefined) {
      patch.finishedAt = null;
    }

    const updated = await this.cultureRepo.updateBook(userId, id, patch);
    if (!updated) {
      throw ApiError.notFound('Book not found.', 'BOOK_NOT_FOUND');
    }
    return enrichBook(updated);
  }

  async deleteBook(userId: string, id: string) {
    const deleted = await this.cultureRepo.deleteBook(userId, id);
    if (!deleted) {
      throw ApiError.notFound('Book not found.', 'BOOK_NOT_FOUND');
    }
  }

  async addBookTakeaway(userId: string, bookId: string, input: AddBookTakeawayInput) {
    const book = await this.cultureRepo.findBookById(userId, bookId);
    if (!book) {
      throw ApiError.notFound('Book not found.', 'BOOK_NOT_FOUND');
    }

    const nextTakeaways = [
      ...book.takeaways,
      {
        id: crypto.randomUUID(),
        content: input.content,
        pageNumber: input.pageNumber ?? null,
        createdAt: new Date(),
      },
    ];

    const updated = await this.cultureRepo.updateBook(userId, bookId, { takeaways: nextTakeaways });
    if (!updated) {
      throw ApiError.notFound('Book not found.', 'BOOK_NOT_FOUND');
    }
    return enrichBook(updated);
  }

  async deleteBookTakeaway(userId: string, bookId: string, takeawayId: string) {
    const book = await this.cultureRepo.findBookById(userId, bookId);
    if (!book) {
      throw ApiError.notFound('Book not found.', 'BOOK_NOT_FOUND');
    }
    const nextTakeaways = book.takeaways.filter((t) => t.id !== takeawayId);
    if (nextTakeaways.length === book.takeaways.length) {
      throw ApiError.notFound('Takeaway note not found.', 'TAKEAWAY_NOT_FOUND');
    }

    const updated = await this.cultureRepo.updateBook(userId, bookId, { takeaways: nextTakeaways });
    if (!updated) {
      throw ApiError.notFound('Book not found.', 'BOOK_NOT_FOUND');
    }
    return enrichBook(updated);
  }

  async listArticles(userId: string, status?: ArticleStatus) {
    return this.cultureRepo.listArticles(userId, status);
  }

  async createArticle(userId: string, input: CreateArticleInput) {
    return this.cultureRepo.createArticle(userId, {
      title: input.title,
      url: input.url ?? null,
      source: input.source ?? null,
      status: input.status,
      notes: input.notes ?? null,
      completedAt: input.status === 'completed' ? new Date() : null,
    });
  }

  async updateArticle(userId: string, id: string, input: UpdateArticleInput) {
    const existing = await this.cultureRepo.findArticleById(userId, id);
    if (!existing) {
      throw ApiError.notFound('Article not found.', 'ARTICLE_NOT_FOUND');
    }

    const patch: Parameters<CultureRepository['updateArticle']>[2] = {};
    if (input.title !== undefined) patch.title = input.title;
    if (input.url !== undefined) patch.url = input.url;
    if (input.source !== undefined) patch.source = input.source;
    if (input.notes !== undefined) patch.notes = input.notes;
    if (input.status !== undefined) {
      patch.status = input.status;
      patch.completedAt =
        input.status === 'completed' ? (existing.completedAt ?? new Date()) : null;
    }

    const updated = await this.cultureRepo.updateArticle(userId, id, patch);
    if (!updated) {
      throw ApiError.notFound('Article not found.', 'ARTICLE_NOT_FOUND');
    }
    return updated;
  }

  async deleteArticle(userId: string, id: string) {
    const deleted = await this.cultureRepo.deleteArticle(userId, id);
    if (!deleted) {
      throw ApiError.notFound('Article not found.', 'ARTICLE_NOT_FOUND');
    }
  }

  async listPodcasts(userId: string, status?: PodcastStatus) {
    return this.cultureRepo.listPodcasts(userId, status);
  }

  async createPodcast(userId: string, input: CreatePodcastInput) {
    return this.cultureRepo.createPodcast(userId, {
      showName: input.showName,
      episodeTitle: input.episodeTitle,
      episodeUrl: input.episodeUrl ?? null,
      status: input.status,
      durationMinutes: input.durationMinutes ?? null,
      takeaways: input.takeaways ?? null,
      completedAt: input.status === 'completed' ? new Date() : null,
    });
  }

  async updatePodcast(userId: string, id: string, input: UpdatePodcastInput) {
    const existing = await this.cultureRepo.findPodcastById(userId, id);
    if (!existing) {
      throw ApiError.notFound('Podcast episode not found.', 'PODCAST_NOT_FOUND');
    }

    const patch: Parameters<CultureRepository['updatePodcast']>[2] = {};
    if (input.showName !== undefined) patch.showName = input.showName;
    if (input.episodeTitle !== undefined) patch.episodeTitle = input.episodeTitle;
    if (input.episodeUrl !== undefined) patch.episodeUrl = input.episodeUrl;
    if (input.durationMinutes !== undefined) patch.durationMinutes = input.durationMinutes;
    if (input.takeaways !== undefined) patch.takeaways = input.takeaways;
    if (input.status !== undefined) {
      patch.status = input.status;
      patch.completedAt =
        input.status === 'completed' ? (existing.completedAt ?? new Date()) : null;
    }

    const updated = await this.cultureRepo.updatePodcast(userId, id, patch);
    if (!updated) {
      throw ApiError.notFound('Podcast episode not found.', 'PODCAST_NOT_FOUND');
    }
    return updated;
  }

  async deletePodcast(userId: string, id: string) {
    const deleted = await this.cultureRepo.deletePodcast(userId, id);
    if (!deleted) {
      throw ApiError.notFound('Podcast episode not found.', 'PODCAST_NOT_FOUND');
    }
  }
}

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
import type { RequestHandler } from 'express';
import type { CultureService } from '../services/culture.service.js';
import {
  getValidatedParams,
  getValidatedQuery,
  requireAuthUserId,
} from '../utils/auth-context.js';

export interface CulturePillarController {
  listBooks: RequestHandler;
  createBook: RequestHandler;
  updateBook: RequestHandler;
  deleteBook: RequestHandler;
  addTakeaway: RequestHandler;
  deleteTakeaway: RequestHandler;
  listArticles: RequestHandler;
  createArticle: RequestHandler;
  updateArticle: RequestHandler;
  deleteArticle: RequestHandler;
  listPodcasts: RequestHandler;
  createPodcast: RequestHandler;
  updatePodcast: RequestHandler;
  deletePodcast: RequestHandler;
}

export function createCulturePillarController(
  cultureService: CultureService,
): CulturePillarController {
  return {
    listBooks: async (request, response, next) => {
      try {
        const query = getValidatedQuery<{ status?: BookStatus }>(request);
        const books = await cultureService.listBooks(requireAuthUserId(request), query.status);
        response.status(200).json({ books });
      } catch (error) {
        next(error);
      }
    },

    createBook: async (request, response, next) => {
      try {
        const book = await cultureService.createBook(
          requireAuthUserId(request),
          request.body as CreateBookInput,
        );
        response.status(201).json({ book });
      } catch (error) {
        next(error);
      }
    },

    updateBook: async (request, response, next) => {
      try {
        const { id } = getValidatedParams<{ id: string }>(request);
        const book = await cultureService.updateBook(
          requireAuthUserId(request),
          id,
          request.body as UpdateBookInput,
        );
        response.status(200).json({ book });
      } catch (error) {
        next(error);
      }
    },

    deleteBook: async (request, response, next) => {
      try {
        const { id } = getValidatedParams<{ id: string }>(request);
        await cultureService.deleteBook(requireAuthUserId(request), id);
        response.status(200).json({ message: 'Book deleted.' });
      } catch (error) {
        next(error);
      }
    },

    addTakeaway: async (request, response, next) => {
      try {
        const { id } = getValidatedParams<{ id: string }>(request);
        const book = await cultureService.addBookTakeaway(
          requireAuthUserId(request),
          id,
          request.body as AddBookTakeawayInput,
        );
        response.status(201).json({ book });
      } catch (error) {
        next(error);
      }
    },

    deleteTakeaway: async (request, response, next) => {
      try {
        const { id, takeawayId } = getValidatedParams<{ id: string; takeawayId: string }>(
          request,
        );
        const book = await cultureService.deleteBookTakeaway(
          requireAuthUserId(request),
          id,
          takeawayId,
        );
        response.status(200).json({ book });
      } catch (error) {
        next(error);
      }
    },

    listArticles: async (request, response, next) => {
      try {
        const query = getValidatedQuery<{ status?: ArticleStatus }>(request);
        const articles = await cultureService.listArticles(
          requireAuthUserId(request),
          query.status,
        );
        response.status(200).json({ articles });
      } catch (error) {
        next(error);
      }
    },

    createArticle: async (request, response, next) => {
      try {
        const article = await cultureService.createArticle(
          requireAuthUserId(request),
          request.body as CreateArticleInput,
        );
        response.status(201).json({ article });
      } catch (error) {
        next(error);
      }
    },

    updateArticle: async (request, response, next) => {
      try {
        const { id } = getValidatedParams<{ id: string }>(request);
        const article = await cultureService.updateArticle(
          requireAuthUserId(request),
          id,
          request.body as UpdateArticleInput,
        );
        response.status(200).json({ article });
      } catch (error) {
        next(error);
      }
    },

    deleteArticle: async (request, response, next) => {
      try {
        const { id } = getValidatedParams<{ id: string }>(request);
        await cultureService.deleteArticle(requireAuthUserId(request), id);
        response.status(200).json({ message: 'Article deleted.' });
      } catch (error) {
        next(error);
      }
    },

    listPodcasts: async (request, response, next) => {
      try {
        const query = getValidatedQuery<{ status?: PodcastStatus }>(request);
        const podcasts = await cultureService.listPodcasts(
          requireAuthUserId(request),
          query.status,
        );
        response.status(200).json({ podcasts });
      } catch (error) {
        next(error);
      }
    },

    createPodcast: async (request, response, next) => {
      try {
        const podcast = await cultureService.createPodcast(
          requireAuthUserId(request),
          request.body as CreatePodcastInput,
        );
        response.status(201).json({ podcast });
      } catch (error) {
        next(error);
      }
    },

    updatePodcast: async (request, response, next) => {
      try {
        const { id } = getValidatedParams<{ id: string }>(request);
        const podcast = await cultureService.updatePodcast(
          requireAuthUserId(request),
          id,
          request.body as UpdatePodcastInput,
        );
        response.status(200).json({ podcast });
      } catch (error) {
        next(error);
      }
    },

    deletePodcast: async (request, response, next) => {
      try {
        const { id } = getValidatedParams<{ id: string }>(request);
        await cultureService.deletePodcast(requireAuthUserId(request), id);
        response.status(200).json({ message: 'Podcast deleted.' });
      } catch (error) {
        next(error);
      }
    },
  };
}

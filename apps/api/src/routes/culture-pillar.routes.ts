import {
  AddBookTakeawaySchema,
  ArticleStatusSchema,
  BookStatusSchema,
  CreateArticleSchema,
  CreateBookSchema,
  CreatePodcastSchema,
  EntityIdSchema,
  PodcastStatusSchema,
  UpdateArticleSchema,
  UpdateBookSchema,
  UpdatePodcastSchema,
} from '@routine/shared';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { createCulturePillarController } from '../controllers/culture-pillar.controller.js';
import { validateRequest } from '../middleware/validate.js';
import type { CultureService } from '../services/culture.service.js';

export interface CulturePillarRouterDeps {
  cultureService: CultureService;
  authenticate: RequestHandler;
}

const IdParams = z.object({ id: EntityIdSchema });
const TakeawayParams = z.object({ id: EntityIdSchema, takeawayId: EntityIdSchema });
const BookQuery = z.object({ status: BookStatusSchema.optional() });
const ArticleQuery = z.object({ status: ArticleStatusSchema.optional() });
const PodcastQuery = z.object({ status: PodcastStatusSchema.optional() });

export function createCulturePillarRouter(deps: CulturePillarRouterDeps): Router {
  const router = Router();
  const controller = createCulturePillarController(deps.cultureService);

  router.use('/api/v1/pillars/culture', deps.authenticate);

  router.get(
    '/api/v1/pillars/culture/books',
    validateRequest({ query: BookQuery }),
    controller.listBooks,
  );
  router.post(
    '/api/v1/pillars/culture/books',
    validateRequest({ body: CreateBookSchema }),
    controller.createBook,
  );
  router.patch(
    '/api/v1/pillars/culture/books/:id',
    validateRequest({ params: IdParams, body: UpdateBookSchema }),
    controller.updateBook,
  );
  router.delete(
    '/api/v1/pillars/culture/books/:id',
    validateRequest({ params: IdParams }),
    controller.deleteBook,
  );
  router.post(
    '/api/v1/pillars/culture/books/:id/takeaways',
    validateRequest({ params: IdParams, body: AddBookTakeawaySchema }),
    controller.addTakeaway,
  );
  router.delete(
    '/api/v1/pillars/culture/books/:id/takeaways/:takeawayId',
    validateRequest({ params: TakeawayParams }),
    controller.deleteTakeaway,
  );

  router.get(
    '/api/v1/pillars/culture/articles',
    validateRequest({ query: ArticleQuery }),
    controller.listArticles,
  );
  router.post(
    '/api/v1/pillars/culture/articles',
    validateRequest({ body: CreateArticleSchema }),
    controller.createArticle,
  );
  router.patch(
    '/api/v1/pillars/culture/articles/:id',
    validateRequest({ params: IdParams, body: UpdateArticleSchema }),
    controller.updateArticle,
  );
  router.delete(
    '/api/v1/pillars/culture/articles/:id',
    validateRequest({ params: IdParams }),
    controller.deleteArticle,
  );

  router.get(
    '/api/v1/pillars/culture/podcasts',
    validateRequest({ query: PodcastQuery }),
    controller.listPodcasts,
  );
  router.post(
    '/api/v1/pillars/culture/podcasts',
    validateRequest({ body: CreatePodcastSchema }),
    controller.createPodcast,
  );
  router.patch(
    '/api/v1/pillars/culture/podcasts/:id',
    validateRequest({ params: IdParams, body: UpdatePodcastSchema }),
    controller.updatePodcast,
  );
  router.delete(
    '/api/v1/pillars/culture/podcasts/:id',
    validateRequest({ params: IdParams }),
    controller.deletePodcast,
  );

  return router;
}

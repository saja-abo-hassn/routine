import type {
  CreateAyahReflectionInput,
  CreateQuranProgressInput,
  UpdateAdhkarCounterInput,
  UpdateAyahReflectionInput,
  UpdateQuranProgressInput,
} from '@routine/shared';
import type { RequestHandler } from 'express';
import type { SpiritualService } from '../services/spiritual.service.js';
import {
  getValidatedParams,
  getValidatedQuery,
  requireAuthUserId,
} from '../utils/auth-context.js';

export interface SpiritualPillarController {
  getAdhkarCatalog: RequestHandler;
  getDailyAdhkar: RequestHandler;
  updateAdhkarCounter: RequestHandler;
  listQuran: RequestHandler;
  createQuran: RequestHandler;
  updateQuran: RequestHandler;
  deleteQuran: RequestHandler;
  listReflections: RequestHandler;
  createReflection: RequestHandler;
  updateReflection: RequestHandler;
  deleteReflection: RequestHandler;
}

export function createSpiritualPillarController(
  spiritualService: SpiritualService,
): SpiritualPillarController {
  return {
    getAdhkarCatalog: (_request, response) => {
      response.setHeader('Cache-Control', 'private, max-age=3600');
      response.status(200).json(spiritualService.getAdhkarCatalog());
    },

    getDailyAdhkar: async (request, response, next) => {
      try {
        const { dateKey } = getValidatedParams<{ dateKey: string }>(request);
        const result = await spiritualService.getDailyAdhkar(requireAuthUserId(request), dateKey);
        response.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },

    updateAdhkarCounter: async (request, response, next) => {
      try {
        const { dateKey } = getValidatedParams<{ dateKey: string }>(request);
        const result = await spiritualService.updateAdhkarCounter(
          requireAuthUserId(request),
          dateKey,
          request.body as UpdateAdhkarCounterInput,
        );
        response.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },

    listQuran: async (request, response, next) => {
      try {
        const query = getValidatedQuery<{
          date?: string;
          month?: string;
          dimension?: 'read' | 'memorized' | 'understood';
        }>(request);
        const filter: {
          dateKey?: string;
          monthKey?: string;
          dimension?: 'read' | 'memorized' | 'understood';
        } = {};
        if (query.date) filter.dateKey = query.date;
        if (query.month) filter.monthKey = query.month;
        if (query.dimension) filter.dimension = query.dimension;

        const result = await spiritualService.listQuranProgress(
          requireAuthUserId(request),
          filter,
        );
        response.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },

    createQuran: async (request, response, next) => {
      try {
        const entry = await spiritualService.createQuranProgress(
          requireAuthUserId(request),
          request.body as CreateQuranProgressInput,
        );
        response.status(201).json({ entry });
      } catch (error) {
        next(error);
      }
    },

    updateQuran: async (request, response, next) => {
      try {
        const { id } = getValidatedParams<{ id: string }>(request);
        const entry = await spiritualService.updateQuranProgress(
          requireAuthUserId(request),
          id,
          request.body as UpdateQuranProgressInput,
        );
        response.status(200).json({ entry });
      } catch (error) {
        next(error);
      }
    },

    deleteQuran: async (request, response, next) => {
      try {
        const { id } = getValidatedParams<{ id: string }>(request);
        await spiritualService.deleteQuranProgress(requireAuthUserId(request), id);
        response.status(200).json({ message: 'Quran progress entry deleted.' });
      } catch (error) {
        next(error);
      }
    },

    listReflections: async (request, response, next) => {
      try {
        const query = getValidatedQuery<{ favorite?: 'true' | 'false' }>(request);
        const reflections = await spiritualService.listReflections(requireAuthUserId(request), {
          ...(query.favorite === 'true' ? { favoriteOnly: true } : {}),
        });
        response.status(200).json({ reflections });
      } catch (error) {
        next(error);
      }
    },

    createReflection: async (request, response, next) => {
      try {
        const reflection = await spiritualService.createReflection(
          requireAuthUserId(request),
          request.body as CreateAyahReflectionInput,
        );
        response.status(201).json({ reflection });
      } catch (error) {
        next(error);
      }
    },

    updateReflection: async (request, response, next) => {
      try {
        const { id } = getValidatedParams<{ id: string }>(request);
        const reflection = await spiritualService.updateReflection(
          requireAuthUserId(request),
          id,
          request.body as UpdateAyahReflectionInput,
        );
        response.status(200).json({ reflection });
      } catch (error) {
        next(error);
      }
    },

    deleteReflection: async (request, response, next) => {
      try {
        const { id } = getValidatedParams<{ id: string }>(request);
        await spiritualService.deleteReflection(requireAuthUserId(request), id);
        response.status(200).json({ message: 'Reflection deleted.' });
      } catch (error) {
        next(error);
      }
    },
  };
}

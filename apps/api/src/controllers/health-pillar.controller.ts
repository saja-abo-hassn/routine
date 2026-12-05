import type {
  CreateWeightLogInput,
  CreateWorkoutLogInput,
  UpdateWorkoutLogInput,
  UpsertDailyMealsInput,
  UpsertHealthProfileInput,
} from '@routine/shared';
import type { RequestHandler } from 'express';
import type { HealthService } from '../services/health.service.js';
import {
  getValidatedParams,
  getValidatedQuery,
  requireAuthUserId,
} from '../utils/auth-context.js';
import { getTodayDateKey } from '../utils/date-key.js';

export interface HealthPillarController {
  getProfile: RequestHandler;
  upsertProfile: RequestHandler;
  getWeights: RequestHandler;
  logWeight: RequestHandler;
  deleteWeight: RequestHandler;
  getMeals: RequestHandler;
  upsertMeals: RequestHandler;
  listWorkouts: RequestHandler;
  createWorkout: RequestHandler;
  updateWorkout: RequestHandler;
  deleteWorkout: RequestHandler;
}

export function createHealthPillarController(
  healthService: HealthService,
): HealthPillarController {
  return {
    getProfile: async (request, response, next) => {
      try {
        const result = await healthService.getProfile(requireAuthUserId(request));
        response.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },

    upsertProfile: async (request, response, next) => {
      try {
        const result = await healthService.upsertProfile(
          requireAuthUserId(request),
          request.body as UpsertHealthProfileInput,
        );
        response.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },

    getWeights: async (request, response, next) => {
      try {
        const query = getValidatedQuery<{ month?: string }>(request);
        const monthKey = query.month ?? getTodayDateKey().slice(0, 7);
        const result = await healthService.getWeightProgress(
          requireAuthUserId(request),
          monthKey,
        );
        response.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },

    logWeight: async (request, response, next) => {
      try {
        const entry = await healthService.logWeight(
          requireAuthUserId(request),
          request.body as CreateWeightLogInput,
        );
        response.status(201).json({ entry });
      } catch (error) {
        next(error);
      }
    },

    deleteWeight: async (request, response, next) => {
      try {
        const { id } = getValidatedParams<{ id: string }>(request);
        await healthService.deleteWeightLog(requireAuthUserId(request), id);
        response.status(200).json({ message: 'Weight entry deleted.' });
      } catch (error) {
        next(error);
      }
    },

    getMeals: async (request, response, next) => {
      try {
        const { dateKey } = getValidatedParams<{ dateKey: string }>(request);
        const result = await healthService.getDailyMeals(requireAuthUserId(request), dateKey);
        response.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },

    upsertMeals: async (request, response, next) => {
      try {
        const { dateKey } = getValidatedParams<{ dateKey: string }>(request);
        const result = await healthService.upsertDailyMeals(
          requireAuthUserId(request),
          dateKey,
          request.body as UpsertDailyMealsInput,
        );
        response.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },

    listWorkouts: async (request, response, next) => {
      try {
        const query = getValidatedQuery<{ month?: string; weekOf?: string }>(request);
        const today = getTodayDateKey();
        const referenceDate = query.weekOf ?? today;
        const monthKey = query.month ?? referenceDate.slice(0, 7);
        const result = await healthService.listWorkouts(
          requireAuthUserId(request),
          monthKey,
          referenceDate,
        );
        response.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },

    createWorkout: async (request, response, next) => {
      try {
        const workout = await healthService.createWorkout(
          requireAuthUserId(request),
          request.body as CreateWorkoutLogInput,
        );
        response.status(201).json({ workout });
      } catch (error) {
        next(error);
      }
    },

    updateWorkout: async (request, response, next) => {
      try {
        const { id } = getValidatedParams<{ id: string }>(request);
        const workout = await healthService.updateWorkout(
          requireAuthUserId(request),
          id,
          request.body as UpdateWorkoutLogInput,
        );
        response.status(200).json({ workout });
      } catch (error) {
        next(error);
      }
    },

    deleteWorkout: async (request, response, next) => {
      try {
        const { id } = getValidatedParams<{ id: string }>(request);
        await healthService.deleteWorkout(requireAuthUserId(request), id);
        response.status(200).json({ message: 'Workout deleted.' });
      } catch (error) {
        next(error);
      }
    },
  };
}

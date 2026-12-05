import type {
  CareCategory,
  CreateCareRoutineInput,
  LogWaterIntakeInput,
  ToggleCareStepInput,
  UpdateCareRoutineInput,
  UpdateWaterSettingsInput,
} from '@routine/shared';
import type { RequestHandler } from 'express';
import type { SelfCareService } from '../services/self-care.service.js';
import {
  getValidatedParams,
  getValidatedQuery,
  requireAuthUserId,
} from '../utils/auth-context.js';

export interface SelfCarePillarController {
  listRoutines: RequestHandler;
  createRoutine: RequestHandler;
  updateRoutine: RequestHandler;
  deleteRoutine: RequestHandler;
  getDailyLogs: RequestHandler;
  toggleDailyStep: RequestHandler;
  getWater: RequestHandler;
  logWater: RequestHandler;
  updateWater: RequestHandler;
}

export function createSelfCarePillarController(
  selfCareService: SelfCareService,
): SelfCarePillarController {
  return {
    listRoutines: async (request, response, next) => {
      try {
        const query = getValidatedQuery<{ category?: CareCategory }>(request);
        const routines = await selfCareService.listRoutines(
          requireAuthUserId(request),
          query.category,
        );
        response.status(200).json({ routines });
      } catch (error) {
        next(error);
      }
    },

    createRoutine: async (request, response, next) => {
      try {
        const routine = await selfCareService.createRoutine(
          requireAuthUserId(request),
          request.body as CreateCareRoutineInput,
        );
        response.status(201).json({ routine });
      } catch (error) {
        next(error);
      }
    },

    updateRoutine: async (request, response, next) => {
      try {
        const { id } = getValidatedParams<{ id: string }>(request);
        const routine = await selfCareService.updateRoutine(
          requireAuthUserId(request),
          id,
          request.body as UpdateCareRoutineInput,
        );
        response.status(200).json({ routine });
      } catch (error) {
        next(error);
      }
    },

    deleteRoutine: async (request, response, next) => {
      try {
        const { id } = getValidatedParams<{ id: string }>(request);
        await selfCareService.deleteRoutine(requireAuthUserId(request), id);
        response.status(200).json({ message: 'Care routine deleted.' });
      } catch (error) {
        next(error);
      }
    },

    getDailyLogs: async (request, response, next) => {
      try {
        const { dateKey } = getValidatedParams<{ dateKey: string }>(request);
        const status = await selfCareService.getDailyCareStatus(
          requireAuthUserId(request),
          dateKey,
        );
        response.status(200).json(status);
      } catch (error) {
        next(error);
      }
    },

    toggleDailyStep: async (request, response, next) => {
      try {
        const { dateKey } = getValidatedParams<{ dateKey: string }>(request);
        const status = await selfCareService.toggleCareStep(
          requireAuthUserId(request),
          dateKey,
          request.body as ToggleCareStepInput,
        );
        response.status(200).json(status);
      } catch (error) {
        next(error);
      }
    },

    getWater: async (request, response, next) => {
      try {
        const { dateKey } = getValidatedParams<{ dateKey: string }>(request);
        const water = await selfCareService.getWaterLog(requireAuthUserId(request), dateKey);
        response.status(200).json(water);
      } catch (error) {
        next(error);
      }
    },

    logWater: async (request, response, next) => {
      try {
        const { dateKey } = getValidatedParams<{ dateKey: string }>(request);
        const water = await selfCareService.logWaterIntake(
          requireAuthUserId(request),
          dateKey,
          request.body as LogWaterIntakeInput,
        );
        response.status(200).json(water);
      } catch (error) {
        next(error);
      }
    },

    updateWater: async (request, response, next) => {
      try {
        const { dateKey } = getValidatedParams<{ dateKey: string }>(request);
        const water = await selfCareService.updateWaterSettings(
          requireAuthUserId(request),
          dateKey,
          request.body as UpdateWaterSettingsInput,
        );
        response.status(200).json(water);
      } catch (error) {
        next(error);
      }
    },
  };
}

import type {
  CreateRoutineBlockInput,
  ToggleRoutineBlockInput,
  UpdateRoutineBlockInput,
  UpsertRoutineTemplateInput,
} from '@routine/shared';
import type { RequestHandler } from 'express';
import type { RoutineService } from '../services/routine.service.js';
import { getValidatedParams, requireAuthUserId } from '../utils/auth-context.js';

export interface RoutineController {
  getToday: RequestHandler;
  getByDate: RequestHandler;
  addBlock: RequestHandler;
  updateBlock: RequestHandler;
  deleteBlock: RequestHandler;
  toggleBlock: RequestHandler;
  getTemplate: RequestHandler;
  upsertTemplate: RequestHandler;
}

export function createRoutineController(routineService: RoutineService): RoutineController {
  return {
    getToday: async (request, response, next) => {
      try {
        const result = await routineService.getTodayRoutine(requireAuthUserId(request));
        response.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },

    getByDate: async (request, response, next) => {
      try {
        const { dateKey } = getValidatedParams<{ dateKey: string }>(request);
        const routine = await routineService.getRoutineByDate(requireAuthUserId(request), dateKey);
        response.status(200).json({ routine });
      } catch (error) {
        next(error);
      }
    },

    addBlock: async (request, response, next) => {
      try {
        const { dateKey } = getValidatedParams<{ dateKey: string }>(request);
        const result = await routineService.addBlock(
          requireAuthUserId(request),
          dateKey,
          request.body as CreateRoutineBlockInput,
        );
        response.status(201).json(result);
      } catch (error) {
        next(error);
      }
    },

    updateBlock: async (request, response, next) => {
      try {
        const { dateKey, blockId } = getValidatedParams<{ dateKey: string; blockId: string }>(
          request,
        );
        const result = await routineService.updateBlock(
          requireAuthUserId(request),
          dateKey,
          blockId,
          request.body as UpdateRoutineBlockInput,
        );
        response.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },

    deleteBlock: async (request, response, next) => {
      try {
        const { dateKey, blockId } = getValidatedParams<{ dateKey: string; blockId: string }>(
          request,
        );
        const result = await routineService.deleteBlock(
          requireAuthUserId(request),
          dateKey,
          blockId,
        );
        response.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },

    toggleBlock: async (request, response, next) => {
      try {
        const { dateKey, blockId } = getValidatedParams<{ dateKey: string; blockId: string }>(
          request,
        );
        const { isCompleted } = request.body as ToggleRoutineBlockInput;
        const result = await routineService.toggleBlock(
          requireAuthUserId(request),
          dateKey,
          blockId,
          isCompleted,
        );
        response.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },

    getTemplate: async (request, response, next) => {
      try {
        const template = await routineService.getTemplate(requireAuthUserId(request));
        response.status(200).json({ template });
      } catch (error) {
        next(error);
      }
    },

    upsertTemplate: async (request, response, next) => {
      try {
        const template = await routineService.upsertTemplate(
          requireAuthUserId(request),
          request.body as UpsertRoutineTemplateInput,
        );
        response.status(200).json({ template });
      } catch (error) {
        next(error);
      }
    },
  };
}

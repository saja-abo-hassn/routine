import type { RequestHandler } from 'express';
import type { UserRepository } from '../repositories/auth.repository.js';
import type { StreakService } from '../services/streak.service.js';
import { getValidatedParams, requireAuthUserId } from '../utils/auth-context.js';
import { getMonthKeyFromDateKey, getTodayDateKey } from '../utils/date-key.js';

export interface StreakController {
  listMonths: RequestHandler;
  getCurrentMonth: RequestHandler;
  getMonth: RequestHandler;
}

export function createStreakController(
  streakService: StreakService,
  userRepo: Pick<UserRepository, 'findById'>,
): StreakController {
  return {
    listMonths: async (request, response, next) => {
      try {
        const months = await streakService.listMonths(requireAuthUserId(request));
        response.status(200).json({ months });
      } catch (error) {
        next(error);
      }
    },

    getCurrentMonth: async (request, response, next) => {
      try {
        const userId = requireAuthUserId(request);
        const user = await userRepo.findById(userId);
        const currentMonthKey = getMonthKeyFromDateKey(getTodayDateKey(user?.timezone ?? 'UTC'));
        const streak = await streakService.getMonth(userId, currentMonthKey);
        response.status(200).json({ streak });
      } catch (error) {
        next(error);
      }
    },

    getMonth: async (request, response, next) => {
      try {
        const { monthKey } = getValidatedParams<{ monthKey: string }>(request);
        const streak = await streakService.getMonth(requireAuthUserId(request), monthKey);
        response.status(200).json({ streak });
      } catch (error) {
        next(error);
      }
    },
  };
}

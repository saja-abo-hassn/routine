import type { UpdatePreferencesRequest, UpdateProfileRequest } from '@routine/shared';
import type { RequestHandler } from 'express';
import type { UserService } from '../services/user.service.js';
import { ApiError } from '../utils/api-error.js';

export interface UserController {
  getMe: RequestHandler;
  checkUsernameAvailable: RequestHandler;
  updatePreferences: RequestHandler;
  updateProfile: RequestHandler;
}

export function createUserController(userService: UserService): UserController {
  const getMe: RequestHandler = async (request, response, next) => {
    try {
      if (!request.auth) {
        throw ApiError.unauthorized();
      }
      const user = await userService.getProfile(request.auth.userId);
      response.status(200).json({ user });
    } catch (error) {
      next(error);
    }
  };

  const checkUsernameAvailable: RequestHandler = async (request, response, next) => {
    try {
      if (!request.auth) {
        throw ApiError.unauthorized();
      }
      const username = String(request.query.username ?? '');
      const result = await userService.isUsernameAvailable(username, request.auth.userId);
      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  const updatePreferences: RequestHandler = async (request, response, next) => {
    try {
      if (!request.auth) {
        throw ApiError.unauthorized();
      }
      const user = await userService.updatePreferences(
        request.auth.userId,
        request.body as UpdatePreferencesRequest,
      );
      response.status(200).json({ user });
    } catch (error) {
      next(error);
    }
  };

  const updateProfile: RequestHandler = async (request, response, next) => {
    try {
      if (!request.auth) {
        throw ApiError.unauthorized();
      }
      const user = await userService.updateProfile(
        request.auth.userId,
        request.body as UpdateProfileRequest,
      );
      response.status(200).json({ user });
    } catch (error) {
      next(error);
    }
  };

  return {
    getMe,
    checkUsernameAvailable,
    updatePreferences,
    updateProfile,
  };
}

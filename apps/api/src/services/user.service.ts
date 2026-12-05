import type { AuthUser, UpdatePreferencesRequest } from '@routine/shared';
import type { UserRepository } from '../repositories/auth.repository.js';
import { ApiError } from '../utils/api-error.js';
import { toAuthUser } from './auth.service.js';

export class UserService {
  constructor(private readonly users: UserRepository) {}

  async getProfile(userId: string): Promise<AuthUser> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw ApiError.notFound('User profile not found.', 'USER_NOT_FOUND');
    }
    return toAuthUser(user);
  }

  async updatePreferences(
    userId: string,
    patch: UpdatePreferencesRequest,
  ): Promise<AuthUser> {
    const updated = await this.users.updatePreferences(userId, patch);
    if (!updated) {
      throw ApiError.notFound('User profile not found.', 'USER_NOT_FOUND');
    }
    return toAuthUser(updated);
  }
}

import type { AuthUser, UpdatePreferencesRequest, UpdateProfileRequest } from '@routine/shared';
import type { UserRepository } from '../repositories/auth.repository.js';
import { ApiError } from '../utils/api-error.js';
import { toAuthUser } from './auth.service.js';

function isMongoDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 11000
  );
}

export class UserService {
  constructor(private readonly users: UserRepository) {}

  async getProfile(userId: string): Promise<AuthUser> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw ApiError.notFound('User profile not found.', 'USER_NOT_FOUND');
    }
    return toAuthUser(user);
  }

  async isUsernameAvailable(
    username: string,
    currentUserId: string,
  ): Promise<{ available: boolean; normalized: string }> {
    const normalized = username.trim().toLowerCase();
    if (!this.users.findByUsername) {
      return { available: true, normalized };
    }
    const existing = await this.users.findByUsername(normalized);
    return {
      available: !existing || existing.id === currentUserId,
      normalized,
    };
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

  async updateProfile(userId: string, patch: UpdateProfileRequest): Promise<AuthUser> {
    if (patch.username && this.users.findByUsername) {
      const existing = await this.users.findByUsername(patch.username.toLowerCase());
      if (existing && existing.id !== userId) {
        throw ApiError.conflict('This username is already taken.', 'USERNAME_TAKEN');
      }
    }

    try {
      const updated = this.users.updateProfile
        ? await this.users.updateProfile(userId, patch)
        : await this.users.updatePreferences(userId, patch);
      if (!updated) {
        throw ApiError.notFound('User profile not found.', 'USER_NOT_FOUND');
      }
      return toAuthUser(updated);
    } catch (error) {
      if (isMongoDuplicateKeyError(error)) {
        throw ApiError.conflict('This username is already taken.', 'USERNAME_TAKEN');
      }
      throw error;
    }
  }
}

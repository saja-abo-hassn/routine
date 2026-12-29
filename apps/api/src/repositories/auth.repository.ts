import type { Language, UpdatePreferencesRequest, UpdateProfileRequest } from '@routine/shared';
import { Types } from 'mongoose';
import { PasswordResetTokenModel } from '../models/password-reset-token.model.js';
import { RefreshTokenModel } from '../models/refresh-token.model.js';
import { UserModel, type UserDocument } from '../models/user.model.js';

export interface UserRecord {
  id: string;
  fullName: string;
  email: string;
  username?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  preferredLanguage: Language;
  timezone: string;
  dailyWaterTargetMl: number;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserWithPasswordRecord extends UserRecord {
  passwordHash: string;
}

export interface CreateUserInput {
  fullName: string;
  email: string;
  passwordHash: string;
  preferredLanguage: Language;
  timezone: string;
}

export interface UserRepository {
  create(input: CreateUserInput): Promise<UserRecord>;
  findById(id: string): Promise<UserRecord | null>;
  findByIds?(ids: string[]): Promise<UserRecord[]>;
  findByEmail(email: string): Promise<UserRecord | null>;
  findByUsername?(username: string): Promise<UserRecord | null>;
  searchByUsername?(query: string, excludeUserIds: string[], limit?: number): Promise<UserRecord[]>;
  findByEmailWithPassword(email: string): Promise<UserWithPasswordRecord | null>;
  updateLastLogin(id: string, at: Date): Promise<void>;
  updatePasswordHash(id: string, passwordHash: string): Promise<void>;
  updatePreferences(id: string, patch: UpdatePreferencesRequest): Promise<UserRecord | null>;
  updateProfile?(id: string, patch: UpdateProfileRequest): Promise<UserRecord | null>;
}

export interface RefreshTokenRecord {
  id: string;
  userId: string;
  tokenHash: string;
  familyId: string;
  expiresAt: Date;
  revokedAt: Date | null;
  replacedByTokenHash: string | null;
  userAgent: string | null;
}

export interface CreateRefreshTokenInput {
  userId: string;
  tokenHash: string;
  familyId: string;
  expiresAt: Date;
  userAgent: string | null;
}

export interface RefreshTokenRepository {
  create(input: CreateRefreshTokenInput): Promise<RefreshTokenRecord>;
  findByTokenHash(tokenHash: string): Promise<RefreshTokenRecord | null>;
  markRotated(tokenHash: string, replacedByTokenHash: string, revokedAt: Date): Promise<void>;
  consumeForRotation?(
    tokenHash: string,
    replacedByTokenHash: string,
    now: Date,
  ): Promise<boolean>;
  revokeByTokenHash(tokenHash: string, revokedAt: Date): Promise<void>;
  revokeFamily(familyId: string, revokedAt: Date): Promise<void>;
  revokeAllForUser(userId: string, revokedAt: Date): Promise<void>;
}

export interface PasswordResetTokenRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
}

export interface CreatePasswordResetTokenInput {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}

export interface PasswordResetTokenRepository {
  invalidateUnusedForUser(userId: string, usedAt: Date): Promise<void>;
  create(input: CreatePasswordResetTokenInput): Promise<PasswordResetTokenRecord>;
  findValidByTokenHash(tokenHash: string, now: Date): Promise<PasswordResetTokenRecord | null>;
  consumeValidByTokenHash?(tokenHash: string, now: Date): Promise<PasswordResetTokenRecord | null>;
  markUsed(id: string, usedAt: Date): Promise<void>;
}

function mapUser(doc: UserDocument): UserRecord {
  return {
    id: doc._id.toString(),
    fullName: doc.fullName,
    email: doc.email,
    username: doc.username ?? null,
    bio: doc.bio ?? '',
    avatarUrl: doc.avatarUrl ?? null,
    preferredLanguage: doc.preferredLanguage,
    timezone: doc.timezone,
    dailyWaterTargetMl: doc.dailyWaterTargetMl,
    lastLoginAt: doc.lastLoginAt ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isValidObjectId(id: string): boolean {
  return Types.ObjectId.isValid(id);
}

export class MongooseUserRepository implements UserRepository {
  async create(input: CreateUserInput): Promise<UserRecord> {
    const doc = await UserModel.create(input);
    return mapUser(doc);
  }

  async findById(id: string): Promise<UserRecord | null> {
    if (!isValidObjectId(id)) return null;
    const doc = await UserModel.findById(id);
    return doc ? mapUser(doc) : null;
  }

  async findByIds(ids: string[]): Promise<UserRecord[]> {
    const validIds = [...new Set(ids)].filter(isValidObjectId);
    if (validIds.length === 0) return [];
    const docs = await UserModel.find({ _id: { $in: validIds } });
    return docs.map(mapUser);
  }

  async findByEmail(email: string): Promise<UserRecord | null> {
    const doc = await UserModel.findOne({ email: email.toLowerCase() });
    return doc ? mapUser(doc) : null;
  }

  async findByUsername(username: string): Promise<UserRecord | null> {
    const doc = await UserModel.findOne({ username: username.trim().toLowerCase() });
    return doc ? mapUser(doc) : null;
  }

  async searchByUsername(
    query: string,
    excludeUserIds: string[],
    limit = 20,
  ): Promise<UserRecord[]> {
    const normalized = query.trim().replace(/^@+/, '').toLowerCase();
    if (normalized.length < 2) return [];
    const excludeObjIds = excludeUserIds.filter(isValidObjectId).map((id) => new Types.ObjectId(id));
    const docs = await UserModel.find({
      _id: { $nin: excludeObjIds },
      username: { $type: 'string', $regex: escapeRegex(normalized) },
    })
      .sort({ username: 1 })
      .limit(limit);
    return docs.map(mapUser);
  }

  async findByEmailWithPassword(email: string): Promise<UserWithPasswordRecord | null> {
    const doc = await UserModel.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!doc) return null;
    return {
      ...mapUser(doc),
      passwordHash: doc.passwordHash,
    };
  }

  async updateLastLogin(id: string, at: Date): Promise<void> {
    if (!isValidObjectId(id)) return;
    await UserModel.updateOne({ _id: id }, { $set: { lastLoginAt: at } });
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    if (!isValidObjectId(id)) return;
    await UserModel.updateOne({ _id: id }, { $set: { passwordHash } });
  }

  async updatePreferences(id: string, patch: UpdatePreferencesRequest): Promise<UserRecord | null> {
    if (!isValidObjectId(id)) return null;
    const update: Record<string, unknown> = {};
    if (patch.fullName !== undefined) update.fullName = patch.fullName;
    if (patch.preferredLanguage !== undefined) update.preferredLanguage = patch.preferredLanguage;
    if (patch.timezone !== undefined) update.timezone = patch.timezone;
    if (patch.dailyWaterTargetMl !== undefined) update.dailyWaterTargetMl = patch.dailyWaterTargetMl;

    const doc = await UserModel.findByIdAndUpdate(
      id,
      { $set: update },
      { new: true, runValidators: true },
    );
    return doc ? mapUser(doc) : null;
  }

  async updateProfile(id: string, patch: UpdateProfileRequest): Promise<UserRecord | null> {
    if (!isValidObjectId(id)) return null;
    const $set: Record<string, unknown> = {};
    const $unset: Record<string, 1> = {};

    if (patch.fullName !== undefined) $set.fullName = patch.fullName;
    if (patch.preferredLanguage !== undefined) $set.preferredLanguage = patch.preferredLanguage;
    if (patch.timezone !== undefined) $set.timezone = patch.timezone;
    if (patch.dailyWaterTargetMl !== undefined) $set.dailyWaterTargetMl = patch.dailyWaterTargetMl;
    if (patch.bio !== undefined) $set.bio = patch.bio ?? '';
    if (patch.avatarUrl !== undefined) {
      $set.avatarUrl = patch.avatarUrl && patch.avatarUrl.length > 0 ? patch.avatarUrl : null;
    }
    if (patch.username !== undefined) {
      if (patch.username === null) {
        $unset.username = 1;
      } else {
        $set.username = patch.username.toLowerCase();
      }
    }

    const updateDoc: Record<string, unknown> = {};
    if (Object.keys($set).length > 0) updateDoc.$set = $set;
    if (Object.keys($unset).length > 0) updateDoc.$unset = $unset;

    const doc = await UserModel.findByIdAndUpdate(id, updateDoc, {
      new: true,
      runValidators: true,
    });
    return doc ? mapUser(doc) : null;
  }
}

export class MongooseRefreshTokenRepository implements RefreshTokenRepository {
  async create(input: CreateRefreshTokenInput): Promise<RefreshTokenRecord> {
    const doc = await RefreshTokenModel.create({
      userId: new Types.ObjectId(input.userId),
      tokenHash: input.tokenHash,
      familyId: input.familyId,
      expiresAt: input.expiresAt,
      userAgent: input.userAgent,
    });
    return {
      id: doc._id.toString(),
      userId: doc.userId.toString(),
      tokenHash: doc.tokenHash,
      familyId: doc.familyId,
      expiresAt: doc.expiresAt,
      revokedAt: doc.revokedAt,
      replacedByTokenHash: doc.replacedByTokenHash,
      userAgent: doc.userAgent,
    };
  }

  async findByTokenHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    const doc = await RefreshTokenModel.findOne({ tokenHash });
    if (!doc) return null;
    return {
      id: doc._id.toString(),
      userId: doc.userId.toString(),
      tokenHash: doc.tokenHash,
      familyId: doc.familyId,
      expiresAt: doc.expiresAt,
      revokedAt: doc.revokedAt,
      replacedByTokenHash: doc.replacedByTokenHash,
      userAgent: doc.userAgent,
    };
  }

  async markRotated(tokenHash: string, replacedByTokenHash: string, revokedAt: Date): Promise<void> {
    await RefreshTokenModel.updateOne(
      { tokenHash, revokedAt: null },
      { $set: { revokedAt, replacedByTokenHash } },
    );
  }

  async consumeForRotation(
    tokenHash: string,
    replacedByTokenHash: string,
    now: Date,
  ): Promise<boolean> {
    const res = await RefreshTokenModel.updateOne(
      { tokenHash, revokedAt: null, expiresAt: { $gt: now } },
      { $set: { revokedAt: now, replacedByTokenHash } },
    );
    return (res.modifiedCount ?? 0) === 1;
  }

  async revokeByTokenHash(tokenHash: string, revokedAt: Date): Promise<void> {
    await RefreshTokenModel.updateOne(
      { tokenHash, revokedAt: null },
      { $set: { revokedAt } },
    );
  }

  async revokeFamily(familyId: string, revokedAt: Date): Promise<void> {
    await RefreshTokenModel.updateMany(
      { familyId, revokedAt: null },
      { $set: { revokedAt } },
    );
  }

  async revokeAllForUser(userId: string, revokedAt: Date): Promise<void> {
    if (!isValidObjectId(userId)) return;
    await RefreshTokenModel.updateMany(
      { userId: new Types.ObjectId(userId), revokedAt: null },
      { $set: { revokedAt } },
    );
  }
}

export class MongoosePasswordResetTokenRepository implements PasswordResetTokenRepository {
  async invalidateUnusedForUser(userId: string, usedAt: Date): Promise<void> {
    if (!isValidObjectId(userId)) return;
    await PasswordResetTokenModel.updateMany(
      { userId: new Types.ObjectId(userId), usedAt: null },
      { $set: { usedAt } },
    );
  }

  async create(input: CreatePasswordResetTokenInput): Promise<PasswordResetTokenRecord> {
    const doc = await PasswordResetTokenModel.create({
      userId: new Types.ObjectId(input.userId),
      tokenHash: input.tokenHash,
      expiresAt: input.expiresAt,
    });
    return {
      id: doc._id.toString(),
      userId: doc.userId.toString(),
      tokenHash: doc.tokenHash,
      expiresAt: doc.expiresAt,
      usedAt: doc.usedAt,
    };
  }

  async findValidByTokenHash(
    tokenHash: string,
    now: Date,
  ): Promise<PasswordResetTokenRecord | null> {
    const doc = await PasswordResetTokenModel.findOne({
      tokenHash,
      usedAt: null,
      expiresAt: { $gt: now },
    });
    if (!doc) return null;
    return {
      id: doc._id.toString(),
      userId: doc.userId.toString(),
      tokenHash: doc.tokenHash,
      expiresAt: doc.expiresAt,
      usedAt: doc.usedAt,
    };
  }

  async consumeValidByTokenHash(
    tokenHash: string,
    now: Date,
  ): Promise<PasswordResetTokenRecord | null> {
    const doc = await PasswordResetTokenModel.findOneAndUpdate(
      {
        tokenHash,
        usedAt: null,
        expiresAt: { $gt: now },
      },
      { $set: { usedAt: now } },
      { new: true },
    );
    if (!doc) return null;
    return {
      id: doc._id.toString(),
      userId: doc.userId.toString(),
      tokenHash: doc.tokenHash,
      expiresAt: doc.expiresAt,
      usedAt: doc.usedAt,
    };
  }

  async markUsed(id: string, usedAt: Date): Promise<void> {
    if (!isValidObjectId(id)) return;
    await PasswordResetTokenModel.updateOne({ _id: id }, { $set: { usedAt } });
  }
}

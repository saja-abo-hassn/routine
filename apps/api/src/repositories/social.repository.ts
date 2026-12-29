import type {
  DayShareMode,
  EncouragementReaction,
  GoalsShareScope,
  NotificationType,
  PillarKey,
  UpsertSharePolicyInput,
} from '@routine/shared';
import { Types } from 'mongoose';
import {
  EncouragementModel,
  FriendshipModel,
  NotificationModel,
  SharePolicyModel,
  type EncouragementDocument,
  type FriendshipDocument,
  type FriendshipStatus,
  type NotificationDocument,
  type SharePolicyDocument,
} from '../models/social.models.js';

export function makePairKey(userA: string, userB: string): string {
  return [userA, userB].sort().join(':');
}

export interface FriendshipRecord {
  id: string;
  pairKey: string;
  users: [string, string];
  requesterId: string;
  recipientId: string;
  status: FriendshipStatus;
  blockedById: string | null;
  acceptedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface SharePolicyRecord {
  id: string;
  ownerId: string;
  friendId: string;
  enabled: boolean;
  shareRoutine: boolean;
  goalsScope: GoalsShareScope;
  allowedPillars: PillarKey[];
  allowedGoalIds: string[];
  dayMode: DayShareMode;
  allowedWeekdays: number[];
  allowedDates: string[];
  updatedAt: Date;
}

export interface EncouragementRecord {
  id: string;
  ownerId: string;
  senderId: string;
  dateKey: string;
  reaction: EncouragementReaction;
  message: string | null;
  createdAt: Date;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  actorId: string;
  type: NotificationType;
  friendshipId: string | null;
  encouragementId: string | null;
  reaction: EncouragementReaction | null;
  messagePreview: string | null;
  dateKey: string | null;
  isRead: boolean;
  createdAt: Date;
}

export interface CreateFriendshipInput {
  requesterId: string;
  recipientId: string;
  status: FriendshipStatus;
}

export interface CreateEncouragementRecordInput {
  ownerId: string;
  senderId: string;
  dateKey: string;
  reaction: EncouragementReaction;
  message: string | null;
}

export interface CreateNotificationRecordInput {
  userId: string;
  actorId: string;
  type: NotificationType;
  friendshipId?: string | null;
  encouragementId?: string | null;
  reaction?: EncouragementReaction | null;
  messagePreview?: string | null;
  dateKey?: string | null;
}

export interface SocialRepository {
  findFriendshipByPair(userA: string, userB: string): Promise<FriendshipRecord | null>;
  findFriendshipById(id: string): Promise<FriendshipRecord | null>;
  listFriendshipsForUser(userId: string): Promise<FriendshipRecord[]>;
  createFriendship(input: CreateFriendshipInput): Promise<FriendshipRecord>;
  acceptFriendship(id: string, acceptedAt: Date): Promise<FriendshipRecord | null>;
  deleteFriendship(id: string): Promise<boolean>;
  upsertBlock(blockerId: string, targetId: string): Promise<FriendshipRecord>;

  findSharePolicy(ownerId: string, friendId: string): Promise<SharePolicyRecord | null>;
  listSharePoliciesByOwner(ownerId: string): Promise<SharePolicyRecord[]>;
  listActiveSharePoliciesForFriend(friendId: string): Promise<SharePolicyRecord[]>;
  upsertSharePolicy(
    ownerId: string,
    friendId: string,
    input: UpsertSharePolicyInput,
  ): Promise<SharePolicyRecord>;
  deleteSharePoliciesBetween(userA: string, userB: string): Promise<void>;

  createEncouragement(input: CreateEncouragementRecordInput): Promise<EncouragementRecord>;
  listEncouragementsForOwnerDate(ownerId: string, dateKey: string): Promise<EncouragementRecord[]>;
  listRecentEncouragementsForOwner(ownerId: string, limit: number): Promise<EncouragementRecord[]>;

  createNotification(input: CreateNotificationRecordInput): Promise<NotificationRecord>;
  listNotificationsForUser(userId: string, limit: number): Promise<NotificationRecord[]>;
  countUnreadNotifications(userId: string): Promise<number>;
  markNotificationRead(userId: string, notificationId: string): Promise<boolean>;
  markAllNotificationsRead(userId: string): Promise<void>;
}

function isValidObjectId(id: string): boolean {
  return Types.ObjectId.isValid(id);
}

function mapFriendship(doc: FriendshipDocument): FriendshipRecord {
  const [u0, u1] = doc.users.map((u) => u.toString());
  return {
    id: doc._id.toString(),
    pairKey: doc.pairKey,
    users: [u0!, u1!],
    requesterId: doc.requesterId.toString(),
    recipientId: doc.recipientId.toString(),
    status: doc.status,
    blockedById: doc.blockedById ? doc.blockedById.toString() : null,
    acceptedAt: doc.acceptedAt ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function mapPolicy(doc: SharePolicyDocument): SharePolicyRecord {
  return {
    id: doc._id.toString(),
    ownerId: doc.ownerId.toString(),
    friendId: doc.friendId.toString(),
    enabled: doc.enabled,
    shareRoutine: doc.shareRoutine,
    goalsScope: doc.goalsScope,
    allowedPillars: [...doc.allowedPillars],
    allowedGoalIds: [...doc.allowedGoalIds],
    dayMode: doc.dayMode,
    allowedWeekdays: [...doc.allowedWeekdays],
    allowedDates: [...doc.allowedDates],
    updatedAt: doc.updatedAt,
  };
}

function mapEncouragement(doc: EncouragementDocument): EncouragementRecord {
  return {
    id: doc._id.toString(),
    ownerId: doc.ownerId.toString(),
    senderId: doc.senderId.toString(),
    dateKey: doc.dateKey,
    reaction: doc.reaction,
    message: doc.message ?? null,
    createdAt: doc.createdAt,
  };
}

function mapNotification(doc: NotificationDocument): NotificationRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    actorId: doc.actorId.toString(),
    type: doc.type,
    friendshipId: doc.friendshipId ? doc.friendshipId.toString() : null,
    encouragementId: doc.encouragementId ? doc.encouragementId.toString() : null,
    reaction: doc.reaction ?? null,
    messagePreview: doc.messagePreview ?? null,
    dateKey: doc.dateKey ?? null,
    isRead: doc.isRead,
    createdAt: doc.createdAt,
  };
}

export class MongooseSocialRepository implements SocialRepository {
  async findFriendshipByPair(userA: string, userB: string): Promise<FriendshipRecord | null> {
    if (!isValidObjectId(userA) || !isValidObjectId(userB)) return null;
    const doc = await FriendshipModel.findOne({ pairKey: makePairKey(userA, userB) });
    return doc ? mapFriendship(doc) : null;
  }

  async findFriendshipById(id: string): Promise<FriendshipRecord | null> {
    if (!isValidObjectId(id)) return null;
    const doc = await FriendshipModel.findById(id);
    return doc ? mapFriendship(doc) : null;
  }

  async listFriendshipsForUser(userId: string): Promise<FriendshipRecord[]> {
    if (!isValidObjectId(userId)) return [];
    const docs = await FriendshipModel.find({ users: new Types.ObjectId(userId) }).sort({
      updatedAt: -1,
    });
    return docs.map(mapFriendship);
  }

  async createFriendship(input: CreateFriendshipInput): Promise<FriendshipRecord> {
    const doc = await FriendshipModel.create({
      pairKey: makePairKey(input.requesterId, input.recipientId),
      users: [new Types.ObjectId(input.requesterId), new Types.ObjectId(input.recipientId)],
      requesterId: new Types.ObjectId(input.requesterId),
      recipientId: new Types.ObjectId(input.recipientId),
      status: input.status,
      blockedById: null,
      acceptedAt: null,
    });
    return mapFriendship(doc);
  }

  async acceptFriendship(id: string, acceptedAt: Date): Promise<FriendshipRecord | null> {
    if (!isValidObjectId(id)) return null;
    const doc = await FriendshipModel.findByIdAndUpdate(
      id,
      { $set: { status: 'accepted', acceptedAt } },
      { new: true },
    );
    return doc ? mapFriendship(doc) : null;
  }

  async deleteFriendship(id: string): Promise<boolean> {
    if (!isValidObjectId(id)) return false;
    const result = await FriendshipModel.deleteOne({ _id: id });
    return (result.deletedCount ?? 0) > 0;
  }

  async upsertBlock(blockerId: string, targetId: string): Promise<FriendshipRecord> {
    const pairKey = makePairKey(blockerId, targetId);
    const doc = await FriendshipModel.findOneAndUpdate(
      { pairKey },
      {
        $set: {
          pairKey,
          users: [new Types.ObjectId(blockerId), new Types.ObjectId(targetId)],
          requesterId: new Types.ObjectId(blockerId),
          recipientId: new Types.ObjectId(targetId),
          status: 'blocked',
          blockedById: new Types.ObjectId(blockerId),
          acceptedAt: null,
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
    return mapFriendship(doc);
  }

  async findSharePolicy(ownerId: string, friendId: string): Promise<SharePolicyRecord | null> {
    if (!isValidObjectId(ownerId) || !isValidObjectId(friendId)) return null;
    const doc = await SharePolicyModel.findOne({
      ownerId: new Types.ObjectId(ownerId),
      friendId: new Types.ObjectId(friendId),
    });
    return doc ? mapPolicy(doc) : null;
  }

  async listSharePoliciesByOwner(ownerId: string): Promise<SharePolicyRecord[]> {
    if (!isValidObjectId(ownerId)) return [];
    const docs = await SharePolicyModel.find({ ownerId: new Types.ObjectId(ownerId) });
    return docs.map(mapPolicy);
  }

  async listActiveSharePoliciesForFriend(friendId: string): Promise<SharePolicyRecord[]> {
    if (!isValidObjectId(friendId)) return [];
    const docs = await SharePolicyModel.find({
      friendId: new Types.ObjectId(friendId),
      enabled: true,
    });
    return docs.map(mapPolicy);
  }

  async upsertSharePolicy(
    ownerId: string,
    friendId: string,
    input: UpsertSharePolicyInput,
  ): Promise<SharePolicyRecord> {
    const doc = await SharePolicyModel.findOneAndUpdate(
      { ownerId: new Types.ObjectId(ownerId), friendId: new Types.ObjectId(friendId) },
      {
        $set: {
          enabled: input.enabled,
          shareRoutine: input.shareRoutine,
          goalsScope: input.goalsScope,
          allowedPillars: input.allowedPillars,
          allowedGoalIds: input.allowedGoalIds,
          dayMode: input.dayMode,
          allowedWeekdays: input.allowedWeekdays,
          allowedDates: input.allowedDates,
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
    return mapPolicy(doc);
  }

  async deleteSharePoliciesBetween(userA: string, userB: string): Promise<void> {
    if (!isValidObjectId(userA) || !isValidObjectId(userB)) return;
    await SharePolicyModel.deleteMany({
      $or: [
        { ownerId: new Types.ObjectId(userA), friendId: new Types.ObjectId(userB) },
        { ownerId: new Types.ObjectId(userB), friendId: new Types.ObjectId(userA) },
      ],
    });
  }

  async createEncouragement(input: CreateEncouragementRecordInput): Promise<EncouragementRecord> {
    const doc = await EncouragementModel.create({
      ownerId: new Types.ObjectId(input.ownerId),
      senderId: new Types.ObjectId(input.senderId),
      dateKey: input.dateKey,
      reaction: input.reaction,
      message: input.message,
    });
    return mapEncouragement(doc);
  }

  async listEncouragementsForOwnerDate(
    ownerId: string,
    dateKey: string,
  ): Promise<EncouragementRecord[]> {
    if (!isValidObjectId(ownerId)) return [];
    const docs = await EncouragementModel.find({
      ownerId: new Types.ObjectId(ownerId),
      dateKey,
    })
      .sort({ createdAt: -1 })
      .limit(50);
    return docs.map(mapEncouragement);
  }

  async listRecentEncouragementsForOwner(
    ownerId: string,
    limit: number,
  ): Promise<EncouragementRecord[]> {
    if (!isValidObjectId(ownerId)) return [];
    const docs = await EncouragementModel.find({ ownerId: new Types.ObjectId(ownerId) })
      .sort({ createdAt: -1 })
      .limit(limit);
    return docs.map(mapEncouragement);
  }

  async createNotification(input: CreateNotificationRecordInput): Promise<NotificationRecord> {
    const doc = await NotificationModel.create({
      userId: new Types.ObjectId(input.userId),
      actorId: new Types.ObjectId(input.actorId),
      type: input.type,
      friendshipId: input.friendshipId && isValidObjectId(input.friendshipId)
        ? new Types.ObjectId(input.friendshipId)
        : null,
      encouragementId: input.encouragementId && isValidObjectId(input.encouragementId)
        ? new Types.ObjectId(input.encouragementId)
        : null,
      reaction: input.reaction ?? null,
      messagePreview: input.messagePreview ?? null,
      dateKey: input.dateKey ?? null,
      isRead: false,
    });
    return mapNotification(doc);
  }

  async listNotificationsForUser(userId: string, limit: number): Promise<NotificationRecord[]> {
    if (!isValidObjectId(userId)) return [];
    const docs = await NotificationModel.find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .limit(limit);
    return docs.map(mapNotification);
  }

  async countUnreadNotifications(userId: string): Promise<number> {
    if (!isValidObjectId(userId)) return 0;
    return NotificationModel.countDocuments({
      userId: new Types.ObjectId(userId),
      isRead: false,
    });
  }

  async markNotificationRead(userId: string, notificationId: string): Promise<boolean> {
    if (!isValidObjectId(userId) || !isValidObjectId(notificationId)) return false;
    const result = await NotificationModel.updateOne(
      { _id: notificationId, userId: new Types.ObjectId(userId) },
      { $set: { isRead: true } },
    );
    return (result.matchedCount ?? 0) > 0;
  }

  async markAllNotificationsRead(userId: string): Promise<void> {
    if (!isValidObjectId(userId)) return;
    await NotificationModel.updateMany(
      { userId: new Types.ObjectId(userId), isRead: false },
      { $set: { isRead: true } },
    );
  }
}

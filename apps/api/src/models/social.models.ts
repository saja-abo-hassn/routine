import { Schema, model, type Document, type Types } from 'mongoose';
import type {
  DayShareMode,
  EncouragementReaction,
  GoalsShareScope,
  NotificationType,
  PillarKey,
} from '@routine/shared';

export type FriendshipStatus = 'pending' | 'accepted' | 'blocked';

export interface FriendshipDocument extends Document {
  _id: Types.ObjectId;
  pairKey: string;
  users: Types.ObjectId[];
  requesterId: Types.ObjectId;
  recipientId: Types.ObjectId;
  status: FriendshipStatus;
  blockedById: Types.ObjectId | null;
  acceptedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const FriendshipSchema = new Schema<FriendshipDocument>(
  {
    pairKey: { type: String, required: true, unique: true, trim: true },
    users: { type: [Schema.Types.ObjectId], ref: 'User', required: true, index: true },
    requesterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    recipientId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'blocked'],
      required: true,
      index: true,
    },
    blockedById: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    acceptedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

export const FriendshipModel = model<FriendshipDocument>('Friendship', FriendshipSchema);

export interface SharePolicyDocument extends Document {
  _id: Types.ObjectId;
  ownerId: Types.ObjectId;
  friendId: Types.ObjectId;
  enabled: boolean;
  shareRoutine: boolean;
  goalsScope: GoalsShareScope;
  allowedPillars: PillarKey[];
  allowedGoalIds: string[];
  dayMode: DayShareMode;
  allowedWeekdays: number[];
  allowedDates: string[];
  createdAt: Date;
  updatedAt: Date;
}

const SharePolicySchema = new Schema<SharePolicyDocument>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    friendId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    enabled: { type: Boolean, default: false },
    shareRoutine: { type: Boolean, default: false },
    goalsScope: { type: String, enum: ['none', 'all', 'selected'], default: 'none' },
    allowedPillars: {
      type: [String],
      enum: ['health', 'work', 'spiritual', 'self_care', 'culture'],
      default: [],
    },
    allowedGoalIds: { type: [String], default: [] },
    dayMode: { type: String, enum: ['none', 'weekdays', 'dates', 'both'], default: 'none' },
    allowedWeekdays: { type: [Number], default: [] },
    allowedDates: { type: [String], default: [] },
  },
  { timestamps: true, versionKey: false },
);

SharePolicySchema.index({ ownerId: 1, friendId: 1 }, { unique: true });
SharePolicySchema.index({ friendId: 1, enabled: 1 });

export const SharePolicyModel = model<SharePolicyDocument>('SharePolicy', SharePolicySchema);

export interface EncouragementDocument extends Document {
  _id: Types.ObjectId;
  ownerId: Types.ObjectId;
  senderId: Types.ObjectId;
  dateKey: string;
  reaction: EncouragementReaction;
  message: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const EncouragementSchema = new Schema<EncouragementDocument>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    dateKey: { type: String, required: true, trim: true },
    reaction: { type: String, enum: ['heart', 'clap', 'muscle'], required: true },
    message: { type: String, trim: true, maxlength: 200, default: null },
  },
  { timestamps: true, versionKey: false },
);

EncouragementSchema.index({ ownerId: 1, dateKey: 1, createdAt: -1 });
EncouragementSchema.index({ ownerId: 1, createdAt: -1 });

export const EncouragementModel = model<EncouragementDocument>(
  'Encouragement',
  EncouragementSchema,
);

export interface NotificationDocument extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  actorId: Types.ObjectId;
  type: NotificationType;
  friendshipId: Types.ObjectId | null;
  encouragementId: Types.ObjectId | null;
  reaction: EncouragementReaction | null;
  messagePreview: string | null;
  dateKey: string | null;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<NotificationDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['friend_request', 'friend_accepted', 'encouragement'],
      required: true,
    },
    friendshipId: { type: Schema.Types.ObjectId, default: null },
    encouragementId: { type: Schema.Types.ObjectId, default: null },
    reaction: { type: String, enum: ['heart', 'clap', 'muscle'], default: null },
    messagePreview: { type: String, maxlength: 200, default: null },
    dateKey: { type: String, default: null },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

NotificationSchema.index({ userId: 1, createdAt: -1 });
NotificationSchema.index({ userId: 1, isRead: 1 });

export const NotificationModel = model<NotificationDocument>('Notification', NotificationSchema);

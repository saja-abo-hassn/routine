import type {
  AuthUser,
  CreateEncouragementInput,
  DayShareMode,
  EncouragementReaction,
  GoalsShareScope,
  NotificationType,
  PillarKey,
  PublicUserProfile,
  SendFriendRequestInput,
  UpdateProfileRequest,
  UpsertSharePolicyInput,
} from '@routine/shared';
import { apiClient } from '../../lib/apiClient';
import { useAuthStore } from '../../stores/authStore';

export interface SharePolicyDto {
  enabled: boolean;
  shareRoutine: boolean;
  goalsScope: GoalsShareScope;
  allowedPillars: PillarKey[];
  allowedGoalIds: string[];
  dayMode: DayShareMode;
  allowedWeekdays: number[];
  allowedDates: string[];
  updatedAt: string | null;
}

export interface SearchUserResultDto {
  user: PublicUserProfile;
  relationshipStatus: 'none' | 'pending_sent' | 'pending_received' | 'accepted';
  friendshipId: string | null;
}

export interface FriendItemDto {
  friendshipId: string;
  user: PublicUserProfile;
  acceptedAt: string | null;
  mySharePolicy: SharePolicyDto;
  theyShareWithMe: boolean;
}

export interface FriendRequestItemDto {
  friendshipId: string;
  user: PublicUserProfile;
  createdAt: string;
}

export interface BlockedUserItemDto {
  friendshipId: string;
  user: PublicUserProfile;
  updatedAt: string;
}

export interface FriendsOverviewResponse {
  friends: FriendItemDto[];
  incomingRequests: FriendRequestItemDto[];
  outgoingRequests: FriendRequestItemDto[];
  blockedUsers: BlockedUserItemDto[];
}

export interface ShareTargetItemDto {
  key: string;
  pillar: PillarKey;
  title: string;
  subtitle?: string;
}

export interface SharedDaysResponse {
  owner: PublicUserProfile;
  monthKey: string;
  allowedDates: string[];
  defaultDateKey: string | null;
  shareSummary: {
    shareRoutine: boolean;
    goalsScope: GoalsShareScope;
    dayMode: DayShareMode;
    allowedWeekdays: number[];
  };
}

export interface SharedRoutineItemDto {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  linkedPillar: 'none' | PillarKey;
  linkedAction: string;
  isCompleted: boolean;
}

export interface EncouragementDto {
  id: string;
  ownerId: string;
  sender: PublicUserProfile;
  dateKey: string;
  reaction: EncouragementReaction;
  message: string | null;
  createdAt: string;
}

export interface SharedDayViewResponse {
  owner: PublicUserProfile;
  dateKey: string;
  readOnly: true;
  summary: {
    completedCount: number;
    incompleteCount: number;
    totalCount: number;
    completionPercent: number;
  };
  items: SharedRoutineItemDto[];
  encouragements: EncouragementDto[];
}

export interface NotificationDto {
  id: string;
  type: NotificationType;
  actor: PublicUserProfile;
  friendshipId: string | null;
  encouragementId: string | null;
  reaction: EncouragementReaction | null;
  messagePreview: string | null;
  dateKey: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationsResponse {
  notifications: NotificationDto[];
  unreadCount: number;
}

export const socialApi = {
  checkUsernameAvailable: async (username: string) =>
    (
      await apiClient.get<{ available: boolean; normalized: string }>(
        '/api/v1/users/username-available',
        { params: { username } },
      )
    ).data,

  updateProfile: async (payload: UpdateProfileRequest) => {
    const { data } = await apiClient.patch<{ user: AuthUser }>(
      '/api/v1/users/me/profile',
      payload,
    );
    useAuthStore.getState().setUser(data.user);
    return data.user;
  },

  searchUsers: async (q: string) =>
    (
      await apiClient.get<{ results: SearchUserResultDto[] }>('/api/v1/social/search', {
        params: { q },
      })
    ).data.results,

  listFriends: async () =>
    (await apiClient.get<FriendsOverviewResponse>('/api/v1/social/friends')).data,

  sendFriendRequest: async (payload: SendFriendRequestInput) =>
    (await apiClient.post('/api/v1/social/friends/requests', payload)).data,

  respondFriendRequest: async (friendshipId: string, action: 'accept' | 'reject') =>
    (await apiClient.patch(`/api/v1/social/friends/requests/${friendshipId}`, { action })).data,

  removeFriendship: async (friendshipId: string) =>
    (await apiClient.delete(`/api/v1/social/friends/${friendshipId}`)).data,

  blockUser: async (targetUserId: string) =>
    (await apiClient.post('/api/v1/social/blocks', { targetUserId })).data,

  unblockUser: async (targetUserId: string) =>
    (await apiClient.delete(`/api/v1/social/blocks/${targetUserId}`)).data,

  getShareTargets: async () =>
    (await apiClient.get<{ targets: ShareTargetItemDto[] }>('/api/v1/social/share-targets')).data
      .targets,

  getSharePolicy: async (friendId: string) =>
    (
      await apiClient.get<{ policy: SharePolicyDto }>(
        `/api/v1/social/share-policies/${friendId}`,
      )
    ).data.policy,

  upsertSharePolicy: async (friendId: string, payload: UpsertSharePolicyInput) =>
    (
      await apiClient.put<{ policy: SharePolicyDto }>(
        `/api/v1/social/share-policies/${friendId}`,
        payload,
      )
    ).data.policy,

  getSharedDays: async (friendId: string, month?: string) =>
    (
      await apiClient.get<SharedDaysResponse>(`/api/v1/social/friends/${friendId}/shared-days`, {
        params: month ? { month } : undefined,
      })
    ).data,

  getSharedDayView: async (friendId: string, dateKey: string) =>
    (
      await apiClient.get<SharedDayViewResponse>(
        `/api/v1/social/friends/${friendId}/shared-view/${dateKey}`,
      )
    ).data,

  sendEncouragement: async (friendId: string, payload: CreateEncouragementInput) =>
    (
      await apiClient.post<{ encouragement: EncouragementDto }>(
        `/api/v1/social/friends/${friendId}/encourage`,
        payload,
      )
    ).data.encouragement,

  listReceivedEncouragements: async () =>
    (
      await apiClient.get<{ encouragements: EncouragementDto[] }>(
        '/api/v1/social/encouragements/received',
      )
    ).data.encouragements,

  listNotifications: async () =>
    (await apiClient.get<NotificationsResponse>('/api/v1/social/notifications')).data,

  markNotificationRead: async (notificationId: string) =>
    (await apiClient.patch(`/api/v1/social/notifications/${notificationId}/read`)).data,

  markAllNotificationsRead: async () =>
    (await apiClient.patch('/api/v1/social/notifications/read-all')).data,
};

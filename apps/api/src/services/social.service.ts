import {
  hasEffectiveShareContent,
  hasEffectiveShareDays,
  isSharePolicyComplete,
  type CreateEncouragementInput,
  type DayShareMode,
  type EncouragementReaction,
  type GoalsShareScope,
  type LinkedAction,
  type NotificationType,
  type PillarKey,
  type PublicUserProfile,
  type SendFriendRequestInput,
  type UpsertSharePolicyInput,
} from '@routine/shared';
import type { UserRecord, UserRepository } from '../repositories/auth.repository.js';
import type { CultureRepository } from '../repositories/culture.repository.js';
import type { HealthRepository } from '../repositories/health.repository.js';
import type { SelfCareRepository } from '../repositories/self-care.repository.js';
import type {
  EncouragementRecord,
  FriendshipRecord,
  SharePolicyRecord,
  SocialRepository,
} from '../repositories/social.repository.js';
import type { SpiritualRepository } from '../repositories/spiritual.repository.js';
import type { WorkRepository } from '../repositories/work.repository.js';
import { ApiError } from '../utils/api-error.js';
import {
  getDayOfWeekFromDateKey,
  getMonthKeyFromDateKey,
  getTodayDateKey,
} from '../utils/date-key.js';
import { normalizeSyncedEntityId } from './pillar-task-registry.js';
import type { RoutineService } from './routine.service.js';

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

export interface ShareTargetItemDto {
  key: string;
  pillar: PillarKey;
  title: string;
  subtitle?: string;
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

export function toPublicProfile(user: UserRecord): PublicUserProfile {
  return {
    id: user.id,
    fullName: user.fullName,
    username: user.username ?? null,
    bio: user.bio ?? '',
    avatarUrl: user.avatarUrl ?? null,
  };
}

export function createDefaultSharePolicyDto(): SharePolicyDto {
  return {
    enabled: false,
    shareRoutine: false,
    goalsScope: 'none',
    allowedPillars: [],
    allowedGoalIds: [],
    dayMode: 'none',
    allowedWeekdays: [],
    allowedDates: [],
    updatedAt: null,
  };
}

function toSharePolicyDto(policy: SharePolicyRecord | null): SharePolicyDto {
  if (!policy) return createDefaultSharePolicyDto();
  return {
    enabled: policy.enabled,
    shareRoutine: policy.shareRoutine,
    goalsScope: policy.goalsScope,
    allowedPillars: [...policy.allowedPillars],
    allowedGoalIds: [...policy.allowedGoalIds],
    dayMode: policy.dayMode,
    allowedWeekdays: [...policy.allowedWeekdays],
    allowedDates: [...policy.allowedDates],
    updatedAt: policy.updatedAt.toISOString(),
  };
}

export function hasActiveContentShare(policy: SharePolicyRecord | null | undefined): boolean {
  return isSharePolicyComplete(policy);
}

export function isDateAllowedByPolicy(policy: SharePolicyRecord, dateKey: string): boolean {
  if (!policy.enabled || policy.dayMode === 'none') return false;
  const weekday = getDayOfWeekFromDateKey(dateKey);
  const weekdayMatch = policy.allowedWeekdays.includes(weekday);
  const dateMatch = policy.allowedDates.includes(dateKey);
  if (policy.dayMode === 'weekdays') return weekdayMatch;
  if (policy.dayMode === 'dates') return dateMatch;
  return weekdayMatch || dateMatch;
}

export function isBlockAllowedByPolicy(
  policy: SharePolicyRecord,
  block: { linkedPillar: string; linkedAction: LinkedAction; linkedEntityId: string | null },
): boolean {
  if (!policy.enabled) return false;
  if (block.linkedPillar === 'none') {
    return policy.shareRoutine === true;
  }
  if (policy.goalsScope === 'none') return false;
  if (policy.goalsScope === 'all') return true;
  const pillar = block.linkedPillar as PillarKey;
  if (policy.allowedPillars.includes(pillar)) return true;
  if (block.linkedEntityId) {
    const normalized = normalizeSyncedEntityId(pillar, block.linkedAction, block.linkedEntityId);
    const candidates = [normalized, block.linkedEntityId].filter((v): v is string => Boolean(v));
    for (const candidate of candidates) {
      const exactKey = `${pillar}::${candidate}`;
      if (policy.allowedGoalIds.includes(exactKey)) {
        return true;
      }
      // Sharing a whole self-care routine (`self_care::care:<routineId>`) includes all its steps
      if (pillar === 'self_care' && candidate.startsWith('care:')) {
        const parts = candidate.split(':');
        if (parts.length >= 3 && policy.allowedGoalIds.includes(`self_care::care:${parts[1]}`)) {
          return true;
        }
      }
    }
  }
  return false;
}

function getAllowedDatesInMonth(policy: SharePolicyRecord, monthKey: string): string[] {
  const [year, month] = monthKey.split('-').map(Number);
  if (!year || !month) return [];
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const result: string[] = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateKey = `${monthKey}-${String(day).padStart(2, '0')}`;
    if (isDateAllowedByPolicy(policy, dateKey)) {
      result.push(dateKey);
    }
  }
  return result;
}

export interface SocialServiceDeps {
  socialRepo: SocialRepository;
  userRepo: UserRepository;
  routineService: Pick<RoutineService, 'getRoutineByDate'>;
  workRepo?: Pick<WorkRepository, 'listTasks' | 'listAppointments'>;
  healthRepo?: Pick<HealthRepository, 'listWorkoutLogs'>;
  selfCareRepo?: Pick<SelfCareRepository, 'listRoutines'>;
  cultureRepo?: Pick<CultureRepository, 'listBooks' | 'listArticles' | 'listPodcasts'>;
  spiritualRepo?: Pick<SpiritualRepository, 'listQuranProgress'>;
}

export class SocialService {
  private readonly socialRepo: SocialRepository;
  private readonly userRepo: UserRepository;
  private readonly routineService: Pick<RoutineService, 'getRoutineByDate'>;
  private readonly workRepo: SocialServiceDeps['workRepo'];
  private readonly healthRepo: SocialServiceDeps['healthRepo'];
  private readonly selfCareRepo: SocialServiceDeps['selfCareRepo'];
  private readonly cultureRepo: SocialServiceDeps['cultureRepo'];
  private readonly spiritualRepo: SocialServiceDeps['spiritualRepo'];

  constructor(deps: SocialServiceDeps) {
    this.socialRepo = deps.socialRepo;
    this.userRepo = deps.userRepo;
    this.routineService = deps.routineService;
    this.workRepo = deps.workRepo;
    this.healthRepo = deps.healthRepo;
    this.selfCareRepo = deps.selfCareRepo;
    this.cultureRepo = deps.cultureRepo;
    this.spiritualRepo = deps.spiritualRepo;
  }

  private async getUserMap(ids: string[]): Promise<Map<string, UserRecord>> {
    const unique = [...new Set(ids)];
    const map = new Map<string, UserRecord>();
    if (unique.length === 0) return map;
    if (this.userRepo.findByIds) {
      const users = await this.userRepo.findByIds(unique);
      for (const u of users) map.set(u.id, u);
      return map;
    }
    for (const id of unique) {
      const u = await this.userRepo.findById(id);
      if (u) map.set(u.id, u);
    }
    return map;
  }

  private getOtherUserId(friendship: FriendshipRecord, currentUserId: string): string {
    return friendship.users[0] === currentUserId ? friendship.users[1] : friendship.users[0];
  }

  private unknownProfile(id: string): PublicUserProfile {
    return {
      id,
      fullName: 'Routine User',
      username: null,
      bio: '',
      avatarUrl: null,
    };
  }

  private async assertAcceptedFriendship(userA: string, userB: string): Promise<FriendshipRecord> {
    if (userA === userB) {
      throw ApiError.badRequest('Cannot target your own account.', undefined, 'SELF_TARGET');
    }
    const friendship = await this.socialRepo.findFriendshipByPair(userA, userB);
    if (!friendship || friendship.status !== 'accepted') {
      throw ApiError.forbidden(
        'You do not have permission to access this user.',
        'NOT_FRIENDS',
      );
    }
    return friendship;
  }

  private async assertCanViewOwnerPolicy(
    viewerId: string,
    ownerId: string,
  ): Promise<{ owner: UserRecord; policy: SharePolicyRecord }> {
    await this.assertAcceptedFriendship(viewerId, ownerId);
    const owner = await this.userRepo.findById(ownerId);
    if (!owner) {
      throw ApiError.notFound('User not found.', 'USER_NOT_FOUND');
    }
    const policy = await this.socialRepo.findSharePolicy(ownerId, viewerId);
    if (!policy || !policy.enabled) {
      throw ApiError.forbidden('Sharing is not enabled for you.', 'SHARING_DISABLED');
    }
    if (!policy.shareRoutine && policy.goalsScope === 'none') {
      throw ApiError.forbidden('No items are shared with you.', 'SHARING_DISABLED');
    }
    if (policy.dayMode === 'none') {
      throw ApiError.forbidden('No days are shared with you.', 'SHARING_DISABLED');
    }
    return { owner, policy };
  }

  private async assertCanViewOwnerDay(
    viewerId: string,
    ownerId: string,
    dateKey: string,
  ): Promise<{ owner: UserRecord; policy: SharePolicyRecord }> {
    const { owner, policy } = await this.assertCanViewOwnerPolicy(viewerId, ownerId);
    if (!isDateAllowedByPolicy(policy, dateKey)) {
      throw ApiError.forbidden('This day is not shared with you.', 'DAY_NOT_ALLOWED');
    }
    return { owner, policy };
  }

  async searchUsers(currentUserId: string, rawQuery: string) {
    if (!this.userRepo.searchByUsername) {
      return [];
    }
    const cleaned = rawQuery.trim().replace(/^@+/, '').toLowerCase();
    if (cleaned.length < 2) return [];

    const existingRelations = await this.socialRepo.listFriendshipsForUser(currentUserId);
    const relationByUserId = new Map<string, FriendshipRecord>();
    const blockedUserIds: string[] = [];

    for (const rel of existingRelations) {
      const otherId = this.getOtherUserId(rel, currentUserId);
      relationByUserId.set(otherId, rel);
      if (rel.status === 'blocked') {
        blockedUserIds.push(otherId);
      }
    }

    const foundUsers = await this.userRepo.searchByUsername(
      cleaned,
      [currentUserId, ...blockedUserIds],
      20,
    );

    return foundUsers.map((user) => {
      const rel = relationByUserId.get(user.id);
      let relationshipStatus: 'none' | 'pending_sent' | 'pending_received' | 'accepted' = 'none';
      if (rel?.status === 'accepted') {
        relationshipStatus = 'accepted';
      } else if (rel?.status === 'pending') {
        relationshipStatus =
          rel.requesterId === currentUserId ? 'pending_sent' : 'pending_received';
      }
      return {
        user: toPublicProfile(user),
        relationshipStatus,
        friendshipId: rel?.id ?? null,
      };
    });
  }

  async listFriendsOverview(currentUserId: string) {
    const [friendships, myPolicies, incomingPolicies] = await Promise.all([
      this.socialRepo.listFriendshipsForUser(currentUserId),
      this.socialRepo.listSharePoliciesByOwner(currentUserId),
      this.socialRepo.listActiveSharePoliciesForFriend(currentUserId),
    ]);

    const otherIds = friendships.map((f) => this.getOtherUserId(f, currentUserId));
    const userMap = await this.getUserMap(otherIds);

    const myPolicyByFriendId = new Map(myPolicies.map((p) => [p.friendId, p]));
    const incomingPolicyByOwnerId = new Map(incomingPolicies.map((p) => [p.ownerId, p]));

    const friends: {
      friendshipId: string;
      user: PublicUserProfile;
      acceptedAt: string | null;
      mySharePolicy: SharePolicyDto;
      theyShareWithMe: boolean;
    }[] = [];
    const incomingRequests: {
      friendshipId: string;
      user: PublicUserProfile;
      createdAt: string;
    }[] = [];
    const outgoingRequests: {
      friendshipId: string;
      user: PublicUserProfile;
      createdAt: string;
    }[] = [];
    const blockedUsers: {
      friendshipId: string;
      user: PublicUserProfile;
      updatedAt: string;
    }[] = [];

    for (const rel of friendships) {
      const otherId = this.getOtherUserId(rel, currentUserId);
      const otherUser = userMap.get(otherId);
      const profile = otherUser ? toPublicProfile(otherUser) : this.unknownProfile(otherId);

      if (rel.status === 'accepted') {
        const incoming = incomingPolicyByOwnerId.get(otherId);
        friends.push({
          friendshipId: rel.id,
          user: profile,
          acceptedAt: rel.acceptedAt ? rel.acceptedAt.toISOString() : null,
          mySharePolicy: toSharePolicyDto(myPolicyByFriendId.get(otherId) ?? null),
          theyShareWithMe: hasActiveContentShare(incoming),
        });
      } else if (rel.status === 'pending') {
        if (rel.recipientId === currentUserId) {
          incomingRequests.push({
            friendshipId: rel.id,
            user: profile,
            createdAt: rel.createdAt.toISOString(),
          });
        } else {
          outgoingRequests.push({
            friendshipId: rel.id,
            user: profile,
            createdAt: rel.createdAt.toISOString(),
          });
        }
      } else if (rel.status === 'blocked' && rel.blockedById === currentUserId) {
        blockedUsers.push({
          friendshipId: rel.id,
          user: profile,
          updatedAt: rel.updatedAt.toISOString(),
        });
      }
    }

    return {
      friends,
      incomingRequests,
      outgoingRequests,
      blockedUsers,
    };
  }

  async sendFriendRequest(currentUserId: string, input: SendFriendRequestInput) {
    let targetUser: UserRecord | null = null;
    if (input.targetUserId) {
      targetUser = await this.userRepo.findById(input.targetUserId);
    } else if (input.username && this.userRepo.findByUsername) {
      const normalized = input.username.trim().replace(/^@+/, '').toLowerCase();
      targetUser = await this.userRepo.findByUsername(normalized);
    }

    if (!targetUser) {
      throw ApiError.notFound('User not found.', 'USER_NOT_FOUND');
    }
    if (targetUser.id === currentUserId) {
      throw ApiError.badRequest(
        'You cannot send a friend request to yourself.',
        undefined,
        'SELF_FRIEND_REQUEST',
      );
    }

    const existing = await this.socialRepo.findFriendshipByPair(currentUserId, targetUser.id);
    if (existing) {
      if (existing.status === 'blocked') {
        throw ApiError.forbidden('Unable to send a friend request to this user.', 'BLOCKED');
      }
      if (existing.status === 'accepted') {
        throw ApiError.conflict('You are already friends.', 'ALREADY_FRIENDS');
      }
      throw ApiError.conflict('A friend request already exists.', 'REQUEST_ALREADY_EXISTS');
    }

    const friendship = await this.socialRepo.createFriendship({
      requesterId: currentUserId,
      recipientId: targetUser.id,
      status: 'pending',
    });

    await this.socialRepo.createNotification({
      userId: targetUser.id,
      actorId: currentUserId,
      type: 'friend_request',
      friendshipId: friendship.id,
    });

    return {
      friendshipId: friendship.id,
      status: friendship.status,
      user: toPublicProfile(targetUser),
    };
  }

  async respondToFriendRequest(
    currentUserId: string,
    friendshipId: string,
    action: 'accept' | 'reject',
  ) {
    const friendship = await this.socialRepo.findFriendshipById(friendshipId);
    if (!friendship || friendship.status !== 'pending') {
      throw ApiError.notFound('Friend request not found.', 'REQUEST_NOT_FOUND');
    }
    if (friendship.recipientId !== currentUserId) {
      throw ApiError.forbidden('Only the recipient can respond to this request.', 'FORBIDDEN');
    }

    if (action === 'reject') {
      await this.socialRepo.deleteFriendship(friendship.id);
      return { status: 'rejected' as const };
    }

    const accepted = await this.socialRepo.acceptFriendship(friendship.id, new Date());
    await this.socialRepo.createNotification({
      userId: friendship.requesterId,
      actorId: currentUserId,
      type: 'friend_accepted',
      friendshipId: friendship.id,
    });

    return {
      status: accepted?.status ?? 'accepted',
      friendshipId: friendship.id,
    };
  }

  async removeFriendship(currentUserId: string, friendshipId: string) {
    const friendship = await this.socialRepo.findFriendshipById(friendshipId);
    if (!friendship || !friendship.users.includes(currentUserId)) {
      throw ApiError.notFound('Friendship not found.', 'FRIENDSHIP_NOT_FOUND');
    }
    if (friendship.status === 'blocked') {
      throw ApiError.forbidden('Use unblock to manage blocked users.', 'FORBIDDEN');
    }
    await this.socialRepo.deleteSharePoliciesBetween(friendship.users[0], friendship.users[1]);
    await this.socialRepo.deleteFriendship(friendship.id);
    return { removed: true };
  }

  async blockUser(currentUserId: string, targetUserId: string) {
    if (currentUserId === targetUserId) {
      throw ApiError.badRequest('You cannot block yourself.', undefined, 'SELF_BLOCK');
    }
    const target = await this.userRepo.findById(targetUserId);
    if (!target) {
      throw ApiError.notFound('User not found.', 'USER_NOT_FOUND');
    }
    await this.socialRepo.deleteSharePoliciesBetween(currentUserId, targetUserId);
    const blocked = await this.socialRepo.upsertBlock(currentUserId, targetUserId);
    return { friendshipId: blocked.id, status: blocked.status };
  }

  async unblockUser(currentUserId: string, targetUserId: string) {
    const rel = await this.socialRepo.findFriendshipByPair(currentUserId, targetUserId);
    if (!rel || rel.status !== 'blocked' || rel.blockedById !== currentUserId) {
      throw ApiError.notFound('Blocked user not found.', 'BLOCK_NOT_FOUND');
    }
    await this.socialRepo.deleteFriendship(rel.id);
    return { unblocked: true };
  }

  async getShareTargets(ownerId: string): Promise<ShareTargetItemDto[]> {
    const owner = await this.userRepo.findById(ownerId);
    const timezone = owner?.timezone ?? 'UTC';
    const today = getTodayDateKey(timezone);
    const monthKey = getMonthKeyFromDateKey(today);

    const targets: ShareTargetItemDto[] = [];
    const seenKeys = new Set<string>();
    const addTarget = (item: ShareTargetItemDto) => {
      if (seenKeys.has(item.key)) return;
      seenKeys.add(item.key);
      targets.push(item);
    };

    try {
      const todayRoutine = await this.routineService.getRoutineByDate(ownerId, today, undefined, {
        readOnly: true,
      });
      for (const block of todayRoutine.blocks) {
        if (block.linkedPillar === 'none' || !block.linkedEntityId) continue;
        const normalized = normalizeSyncedEntityId(
          block.linkedPillar,
          block.linkedAction,
          block.linkedEntityId,
        );
        if (!normalized) continue;
        addTarget({
          key: `${block.linkedPillar}::${normalized}`,
          pillar: block.linkedPillar,
          title: block.title,
          subtitle: today,
        });
      }
    } catch {
      // Continue enumerating pillar repositories even if routine lookup fails
    }

    if (this.workRepo) {
      const [tasks, appointments] = await Promise.all([
        this.workRepo.listTasks(ownerId, { monthKey }),
        this.workRepo.listAppointments(ownerId, { monthKey }),
      ]);
      for (const task of tasks) {
        addTarget({
          key: `work::${task.id}`,
          pillar: 'work',
          title: task.title,
          subtitle: task.dateKey,
        });
      }
      for (const appt of appointments) {
        addTarget({
          key: `work::appt:${appt.id}`,
          pillar: 'work',
          title: appt.title,
          subtitle: appt.dateKey,
        });
      }
    }

    if (this.healthRepo) {
      const workouts = await this.healthRepo.listWorkoutLogs(ownerId, { monthKey });
      for (const w of workouts) {
        addTarget({
          key: `health::${w.id}`,
          pillar: 'health',
          title: w.title,
          subtitle: w.dateKey,
        });
      }
    }

    if (this.selfCareRepo) {
      const routines = await this.selfCareRepo.listRoutines(ownerId);
      for (const r of routines) {
        if (!r.isActive) continue;
        addTarget({
          key: `self_care::care:${r.id}`,
          pillar: 'self_care',
          title: r.title,
          subtitle: r.category,
        });
      }
    }

    if (this.cultureRepo) {
      const [books, articles, podcasts] = await Promise.all([
        this.cultureRepo.listBooks(ownerId),
        this.cultureRepo.listArticles(ownerId),
        this.cultureRepo.listPodcasts(ownerId),
      ]);
      for (const b of books) {
        addTarget({ key: `culture::book:${b.id}`, pillar: 'culture', title: b.title });
      }
      for (const a of articles) {
        addTarget({ key: `culture::article:${a.id}`, pillar: 'culture', title: a.title });
      }
      for (const p of podcasts) {
        addTarget({
          key: `culture::podcast:${p.id}`,
          pillar: 'culture',
          title: p.episodeTitle,
          subtitle: p.showName,
        });
      }
    }

    if (this.spiritualRepo) {
      addTarget({ key: 'spiritual::adhkar:morning', pillar: 'spiritual', title: 'أذكار الصباح' });
      addTarget({ key: 'spiritual::adhkar:evening', pillar: 'spiritual', title: 'أذكار المساء' });
      addTarget({ key: 'spiritual::adhkar:sleep', pillar: 'spiritual', title: 'أذكار النوم' });
      const quranEntries = await this.spiritualRepo.listQuranProgress(ownerId, { monthKey });
      for (const q of quranEntries) {
        addTarget({
          key: `spiritual::quran:${q.id}`,
          pillar: 'spiritual',
          title: `${q.surahName} (${q.fromAyah}–${q.toAyah})`,
          subtitle: q.dateKey,
        });
      }
    }

    return targets;
  }

  async getSharePolicy(ownerId: string, friendId: string): Promise<SharePolicyDto> {
    await this.assertAcceptedFriendship(ownerId, friendId);
    const existing = await this.socialRepo.findSharePolicy(ownerId, friendId);
    return toSharePolicyDto(existing);
  }

  async upsertSharePolicy(
    ownerId: string,
    friendId: string,
    input: UpsertSharePolicyInput,
  ): Promise<SharePolicyDto> {
    await this.assertAcceptedFriendship(ownerId, friendId);
    const sanitized: UpsertSharePolicyInput = {
      enabled: input.enabled,
      shareRoutine: input.shareRoutine,
      goalsScope: input.goalsScope,
      allowedPillars: [...new Set(input.allowedPillars)],
      allowedGoalIds: [...new Set(input.allowedGoalIds)],
      dayMode: input.dayMode,
      allowedWeekdays: [...new Set(input.allowedWeekdays)].sort((a, b) => a - b),
      allowedDates: [...new Set(input.allowedDates)].sort(),
    };
    if (sanitized.enabled) {
      if (!hasEffectiveShareContent(sanitized)) {
        throw ApiError.badRequest(
          'Select daily routine or at least one goal or pillar when sharing is enabled.',
          undefined,
          'MISSING_SHARE_CONTENT',
        );
      }
      if (!hasEffectiveShareDays(sanitized)) {
        throw ApiError.badRequest(
          'Select at least one weekday or specific date when sharing is enabled.',
          undefined,
          'MISSING_SHARE_DAYS',
        );
      }
    }
    const saved = await this.socialRepo.upsertSharePolicy(ownerId, friendId, sanitized);
    return toSharePolicyDto(saved);
  }

  async getSharedDaysForFriend(viewerId: string, ownerId: string, requestedMonth?: string) {
    const { owner, policy } = await this.assertCanViewOwnerPolicy(viewerId, ownerId);
    const today = getTodayDateKey(owner.timezone);
    const monthKey = requestedMonth ?? getMonthKeyFromDateKey(today);
    const allowedDates = getAllowedDatesInMonth(policy, monthKey);
    const defaultDateKey = allowedDates.includes(today)
      ? today
      : (allowedDates[allowedDates.length - 1] ?? null);

    return {
      owner: toPublicProfile(owner),
      monthKey,
      allowedDates,
      defaultDateKey,
      shareSummary: {
        shareRoutine: policy.shareRoutine,
        goalsScope: policy.goalsScope,
        dayMode: policy.dayMode,
        allowedWeekdays: [...policy.allowedWeekdays],
      },
    };
  }

  private async hydrateEncouragements(records: EncouragementRecord[]): Promise<EncouragementDto[]> {
    const userMap = await this.getUserMap(records.map((r) => r.senderId));
    return records.map((r) => {
      const sender = userMap.get(r.senderId);
      return {
        id: r.id,
        ownerId: r.ownerId,
        sender: sender ? toPublicProfile(sender) : this.unknownProfile(r.senderId),
        dateKey: r.dateKey,
        reaction: r.reaction,
        message: r.message,
        createdAt: r.createdAt.toISOString(),
      };
    });
  }

  async getSharedDayView(viewerId: string, ownerId: string, dateKey: string) {
    const { owner, policy } = await this.assertCanViewOwnerDay(viewerId, ownerId, dateKey);
    const routine = await this.routineService.getRoutineByDate(ownerId, dateKey, undefined, {
      readOnly: true,
    });

    // STRICT server-side filtering + read-only projection (notes stripped)
    const items: SharedRoutineItemDto[] = routine.blocks
      .filter((block) => isBlockAllowedByPolicy(policy, block))
      .map((block) => ({
        id: block.id,
        title: block.title,
        startTime: block.startTime,
        endTime: block.endTime,
        linkedPillar: block.linkedPillar,
        linkedAction: block.linkedAction,
        isCompleted: block.isCompleted,
      }));

    const totalCount = items.length;
    const completedCount = items.filter((item) => item.isCompleted).length;
    const incompleteCount = totalCount - completedCount;
    const completionPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    const encouragementRecords = await this.socialRepo.listEncouragementsForOwnerDate(
      ownerId,
      dateKey,
    );
    const encouragements = await this.hydrateEncouragements(encouragementRecords);

    return {
      owner: toPublicProfile(owner),
      dateKey,
      readOnly: true as const,
      summary: {
        completedCount,
        incompleteCount,
        totalCount,
        completionPercent,
      },
      items,
      encouragements,
    };
  }

  async sendEncouragement(
    senderId: string,
    ownerId: string,
    input: CreateEncouragementInput,
  ): Promise<EncouragementDto> {
    // Enforce exact same friend + sharing + allowed-day permissions before writing encouragement!
    await this.assertCanViewOwnerDay(senderId, ownerId, input.dateKey);

    const message = input.message && input.message.length > 0 ? input.message : null;
    const record = await this.socialRepo.createEncouragement({
      ownerId,
      senderId,
      dateKey: input.dateKey,
      reaction: input.reaction,
      message,
    });

    await this.socialRepo.createNotification({
      userId: ownerId,
      actorId: senderId,
      type: 'encouragement',
      encouragementId: record.id,
      reaction: record.reaction,
      messagePreview: message,
      dateKey: record.dateKey,
    });

    const [hydrated] = await this.hydrateEncouragements([record]);
    return hydrated!;
  }

  async listReceivedEncouragements(userId: string): Promise<EncouragementDto[]> {
    const records = await this.socialRepo.listRecentEncouragementsForOwner(userId, 30);
    return this.hydrateEncouragements(records);
  }

  async listNotifications(userId: string): Promise<{
    notifications: NotificationDto[];
    unreadCount: number;
  }> {
    const [records, unreadCount] = await Promise.all([
      this.socialRepo.listNotificationsForUser(userId, 40),
      this.socialRepo.countUnreadNotifications(userId),
    ]);
    const actorMap = await this.getUserMap(records.map((r) => r.actorId));
    const notifications: NotificationDto[] = records.map((r) => {
      const actor = actorMap.get(r.actorId);
      return {
        id: r.id,
        type: r.type,
        actor: actor ? toPublicProfile(actor) : this.unknownProfile(r.actorId),
        friendshipId: r.friendshipId,
        encouragementId: r.encouragementId,
        reaction: r.reaction,
        messagePreview: r.messagePreview,
        dateKey: r.dateKey,
        isRead: r.isRead,
        createdAt: r.createdAt.toISOString(),
      };
    });
    return { notifications, unreadCount };
  }

  async markNotificationRead(userId: string, notificationId: string) {
    const updated = await this.socialRepo.markNotificationRead(userId, notificationId);
    if (!updated) {
      throw ApiError.notFound('Notification not found.', 'NOTIFICATION_NOT_FOUND');
    }
    return { markedRead: true };
  }

  async markAllNotificationsRead(userId: string) {
    await this.socialRepo.markAllNotificationsRead(userId);
    return { markedAllRead: true };
  }
}

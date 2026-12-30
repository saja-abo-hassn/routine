import crypto from 'node:crypto';
import type { UpdatePreferencesRequest, UpdateProfileRequest, UpsertSharePolicyInput } from '@routine/shared';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { createAuthenticateMiddleware } from '../middleware/authenticate.js';
import type { CreateUserInput, UserRecord, UserRepository, UserWithPasswordRecord } from '../repositories/auth.repository.js';
import type {
  CreateEncouragementRecordInput,
  CreateFriendshipInput,
  CreateNotificationRecordInput,
  EncouragementRecord,
  FriendshipRecord,
  NotificationRecord,
  SharePolicyRecord,
  SocialRepository,
} from '../repositories/social.repository.js';
import { makePairKey } from '../repositories/social.repository.js';
import { SocialService } from '../services/social.service.js';
import { UserService } from '../services/user.service.js';
import { signAccessToken } from '../utils/jwt.js';

const SECRET = 'social-test-secret-key-at-least-32-chars';

class InMemoryUserRepo implements UserRepository {
  readonly items = new Map<string, UserRecord>();

  async create(input: CreateUserInput): Promise<UserRecord> {
    const now = new Date();
    const user: UserRecord = {
      id: crypto.randomUUID(),
      fullName: input.fullName,
      email: input.email.toLowerCase(),
      username: null,
      bio: '',
      avatarUrl: null,
      preferredLanguage: input.preferredLanguage,
      timezone: input.timezone,
      dailyWaterTargetMl: 2500,
      lastLoginAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.items.set(user.id, user);
    return { ...user };
  }

  async findById(id: string): Promise<UserRecord | null> {
    const found = this.items.get(id);
    return found ? { ...found } : null;
  }

  async findByIds(ids: string[]): Promise<UserRecord[]> {
    return ids.map((id) => this.items.get(id)).filter((u): u is UserRecord => Boolean(u)).map((u) => ({ ...u }));
  }

  async findByEmail(email: string): Promise<UserRecord | null> {
    for (const u of this.items.values()) {
      if (u.email === email.toLowerCase()) return { ...u };
    }
    return null;
  }

  async findByUsername(username: string): Promise<UserRecord | null> {
    const normalized = username.trim().toLowerCase();
    for (const u of this.items.values()) {
      if (u.username === normalized) return { ...u };
    }
    return null;
  }

  async searchByUsername(query: string, excludeUserIds: string[], limit = 20): Promise<UserRecord[]> {
    const cleaned = query.trim().replace(/^@+/, '').toLowerCase();
    const excluded = new Set(excludeUserIds);
    return [...this.items.values()]
      .filter((u) => !excluded.has(u.id) && typeof u.username === 'string' && u.username.includes(cleaned))
      .slice(0, limit)
      .map((u) => ({ ...u }));
  }

  async findByEmailWithPassword(): Promise<UserWithPasswordRecord | null> {
    return null;
  }

  async updateLastLogin(): Promise<void> {}
  async updatePasswordHash(): Promise<void> {}

  async updatePreferences(id: string, patch: UpdatePreferencesRequest): Promise<UserRecord | null> {
    const found = this.items.get(id);
    if (!found) return null;
    if (patch.fullName !== undefined) found.fullName = patch.fullName;
    if (patch.preferredLanguage !== undefined) found.preferredLanguage = patch.preferredLanguage;
    if (patch.timezone !== undefined) found.timezone = patch.timezone;
    if (patch.dailyWaterTargetMl !== undefined) found.dailyWaterTargetMl = patch.dailyWaterTargetMl;
    found.updatedAt = new Date();
    return { ...found };
  }

  async updateProfile(id: string, patch: UpdateProfileRequest): Promise<UserRecord | null> {
    const found = this.items.get(id);
    if (!found) return null;
    if (patch.fullName !== undefined) found.fullName = patch.fullName;
    if (patch.username !== undefined) found.username = patch.username ? patch.username.toLowerCase() : null;
    if (patch.bio !== undefined) found.bio = patch.bio ?? '';
    if (patch.avatarUrl !== undefined) found.avatarUrl = patch.avatarUrl || null;
    if (patch.preferredLanguage !== undefined) found.preferredLanguage = patch.preferredLanguage;
    if (patch.timezone !== undefined) found.timezone = patch.timezone;
    if (patch.dailyWaterTargetMl !== undefined) found.dailyWaterTargetMl = patch.dailyWaterTargetMl;
    found.updatedAt = new Date();
    return { ...found };
  }
}

class InMemorySocialRepo implements SocialRepository {
  readonly friendships = new Map<string, FriendshipRecord>();
  readonly policies = new Map<string, SharePolicyRecord>();
  readonly encouragements: EncouragementRecord[] = [];
  readonly notifications = new Map<string, NotificationRecord>();

  async findFriendshipByPair(userA: string, userB: string): Promise<FriendshipRecord | null> {
    const pairKey = makePairKey(userA, userB);
    for (const f of this.friendships.values()) {
      if (f.pairKey === pairKey) return { ...f };
    }
    return null;
  }

  async findFriendshipById(id: string): Promise<FriendshipRecord | null> {
    const f = this.friendships.get(id);
    return f ? { ...f } : null;
  }

  async listFriendshipsForUser(userId: string): Promise<FriendshipRecord[]> {
    return [...this.friendships.values()].filter((f) => f.users.includes(userId)).map((f) => ({ ...f }));
  }

  async createFriendship(input: CreateFriendshipInput): Promise<FriendshipRecord> {
    const now = new Date();
    const record: FriendshipRecord = {
      id: crypto.randomUUID(),
      pairKey: makePairKey(input.requesterId, input.recipientId),
      users: [input.requesterId, input.recipientId],
      requesterId: input.requesterId,
      recipientId: input.recipientId,
      status: input.status,
      blockedById: null,
      acceptedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.friendships.set(record.id, record);
    return { ...record };
  }

  async acceptFriendship(id: string, acceptedAt: Date): Promise<FriendshipRecord | null> {
    const f = this.friendships.get(id);
    if (!f) return null;
    f.status = 'accepted';
    f.acceptedAt = acceptedAt;
    f.updatedAt = acceptedAt;
    return { ...f };
  }

  async deleteFriendship(id: string): Promise<boolean> {
    return this.friendships.delete(id);
  }

  async upsertBlock(blockerId: string, targetId: string): Promise<FriendshipRecord> {
    const existing = await this.findFriendshipByPair(blockerId, targetId);
    const now = new Date();
    if (existing) {
      const f = this.friendships.get(existing.id)!;
      f.status = 'blocked';
      f.blockedById = blockerId;
      f.acceptedAt = null;
      f.updatedAt = now;
      return { ...f };
    }
    const record: FriendshipRecord = {
      id: crypto.randomUUID(),
      pairKey: makePairKey(blockerId, targetId),
      users: [blockerId, targetId],
      requesterId: blockerId,
      recipientId: targetId,
      status: 'blocked',
      blockedById: blockerId,
      acceptedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.friendships.set(record.id, record);
    return { ...record };
  }

  async findSharePolicy(ownerId: string, friendId: string): Promise<SharePolicyRecord | null> {
    const p = this.policies.get(`${ownerId}:${friendId}`);
    return p ? { ...p } : null;
  }

  async listSharePoliciesByOwner(ownerId: string): Promise<SharePolicyRecord[]> {
    return [...this.policies.values()].filter((p) => p.ownerId === ownerId).map((p) => ({ ...p }));
  }

  async listActiveSharePoliciesForFriend(friendId: string): Promise<SharePolicyRecord[]> {
    return [...this.policies.values()]
      .filter((p) => p.friendId === friendId && p.enabled)
      .map((p) => ({ ...p }));
  }

  async upsertSharePolicy(
    ownerId: string,
    friendId: string,
    input: UpsertSharePolicyInput,
  ): Promise<SharePolicyRecord> {
    const key = `${ownerId}:${friendId}`;
    const existing = this.policies.get(key);
    const record: SharePolicyRecord = {
      id: existing?.id ?? crypto.randomUUID(),
      ownerId,
      friendId,
      enabled: input.enabled,
      shareRoutine: input.shareRoutine,
      goalsScope: input.goalsScope,
      allowedPillars: [...input.allowedPillars],
      allowedGoalIds: [...input.allowedGoalIds],
      dayMode: input.dayMode,
      allowedWeekdays: [...input.allowedWeekdays],
      allowedDates: [...input.allowedDates],
      updatedAt: new Date(),
    };
    this.policies.set(key, record);
    return { ...record };
  }

  async deleteSharePoliciesBetween(userA: string, userB: string): Promise<void> {
    this.policies.delete(`${userA}:${userB}`);
    this.policies.delete(`${userB}:${userA}`);
  }

  async createEncouragement(input: CreateEncouragementRecordInput): Promise<EncouragementRecord> {
    const record: EncouragementRecord = {
      id: crypto.randomUUID(),
      ownerId: input.ownerId,
      senderId: input.senderId,
      dateKey: input.dateKey,
      reaction: input.reaction,
      message: input.message,
      createdAt: new Date(),
    };
    this.encouragements.unshift(record);
    return { ...record };
  }

  async listEncouragementsForOwnerDate(ownerId: string, dateKey: string): Promise<EncouragementRecord[]> {
    return this.encouragements.filter((e) => e.ownerId === ownerId && e.dateKey === dateKey);
  }

  async listRecentEncouragementsForOwner(ownerId: string, limit: number): Promise<EncouragementRecord[]> {
    return this.encouragements.filter((e) => e.ownerId === ownerId).slice(0, limit);
  }

  async createNotification(input: CreateNotificationRecordInput): Promise<NotificationRecord> {
    const record: NotificationRecord = {
      id: crypto.randomUUID(),
      userId: input.userId,
      actorId: input.actorId,
      type: input.type,
      friendshipId: input.friendshipId ?? null,
      encouragementId: input.encouragementId ?? null,
      reaction: input.reaction ?? null,
      messagePreview: input.messagePreview ?? null,
      dateKey: input.dateKey ?? null,
      isRead: false,
      createdAt: new Date(),
    };
    this.notifications.set(record.id, record);
    return { ...record };
  }

  async listNotificationsForUser(userId: string, limit: number): Promise<NotificationRecord[]> {
    return [...this.notifications.values()]
      .filter((n) => n.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
  }

  async countUnreadNotifications(userId: string): Promise<number> {
    return [...this.notifications.values()].filter((n) => n.userId === userId && !n.isRead).length;
  }

  async markNotificationRead(userId: string, notificationId: string): Promise<boolean> {
    const n = this.notifications.get(notificationId);
    if (!n || n.userId !== userId) return false;
    n.isRead = true;
    return true;
  }

  async markAllNotificationsRead(userId: string): Promise<void> {
    for (const n of this.notifications.values()) {
      if (n.userId === userId) n.isRead = true;
    }
  }
}

async function setupSocialTestApp(rateLimitOverrides?: {
  searchMax?: number;
  friendRequestMax?: number;
  encouragementMax?: number;
}) {
  const userRepo = new InMemoryUserRepo();
  const socialRepo = new InMemorySocialRepo();

  const alice = await userRepo.create({
    fullName: 'Alice Hasan',
    email: 'alice@routine.test',
    passwordHash: 'hash',
    preferredLanguage: 'ar',
    timezone: 'UTC',
  });
  const bob = await userRepo.create({
    fullName: 'Bob Ali',
    email: 'bob@routine.test',
    passwordHash: 'hash',
    preferredLanguage: 'ar',
    timezone: 'UTC',
  });
  const stranger = await userRepo.create({
    fullName: 'Eve Stranger',
    email: 'eve@routine.test',
    passwordHash: 'hash',
    preferredLanguage: 'en',
    timezone: 'UTC',
  });

  const requestedDates: string[] = [];
  const requestedReadOnlyFlags: boolean[] = [];
  const routineService = {
    async getRoutineByDate(
      userId: string,
      dateKey: string,
      _now?: Date,
      options?: { readOnly?: boolean },
    ) {
      requestedDates.push(`${userId}:${dateKey}`);
      requestedReadOnlyFlags.push(Boolean(options?.readOnly));
      return {
        id: 'r1',
        userId,
        dateKey,
        monthKey: dateKey.slice(0, 7),
        isCompleted: false,
        completedBlocks: 1,
        totalBlocks: 3,
        completionPercent: 33,
        blocks: [
          {
            id: 'b-routine',
            startTime: '07:00',
            endTime: '07:30',
            title: 'Morning Coffee Planning',
            notes: 'PRIVATE NOTE',
            linkedPillar: 'none' as const,
            linkedAction: 'general' as const,
            linkedEntityId: null,
            isCompleted: false,
            completedAt: null,
            pillarCredited: false,
            creditedAt: null,
            order: 0,
          },
          {
            id: 'b-work',
            startTime: '09:00',
            endTime: '10:00',
            title: 'Ship Routine Feature',
            notes: 'SECRET WORK NOTE',
            linkedPillar: 'work' as const,
            linkedAction: 'task' as const,
            linkedEntityId: 'task-1',
            isCompleted: true,
            completedAt: new Date(),
            pillarCredited: true,
            creditedAt: new Date(),
            order: 1,
          },
          {
            id: 'b-health',
            startTime: '18:00',
            endTime: '18:45',
            title: 'Private Workout',
            notes: 'SECRET HEALTH NOTE',
            linkedPillar: 'health' as const,
            linkedAction: 'workout' as const,
            linkedEntityId: 'workout-secret',
            isCompleted: false,
            completedAt: null,
            pillarCredited: false,
            creditedAt: null,
            order: 2,
          },
        ],
      };
    },
  };

  const authenticate = createAuthenticateMiddleware(SECRET);
  const userService = new UserService(userRepo);
  const socialService = new SocialService({
    socialRepo,
    userRepo,
    routineService,
  });

  const app = createApp({
    webOrigin: 'http://localhost:5173',
    enableRequestLogger: false,
    users: {
      userService,
      authenticate,
      ...(rateLimitOverrides ? { rateLimiterOptions: { enabled: true, ...rateLimitOverrides } } : {}),
    },
    social: {
      socialService,
      authenticate,
      ...(rateLimitOverrides ? { rateLimiterOptions: { enabled: true, ...rateLimitOverrides } } : {}),
    },
  });

  const token = (user: UserRecord) =>
    signAccessToken({ sub: user.id, email: user.email }, SECRET, '15m');

  return {
    app,
    userRepo,
    socialRepo,
    alice,
    bob,
    stranger,
    tokenA: token(alice),
    tokenB: token(bob),
    tokenC: token(stranger),
    requestedDates,
    requestedReadOnlyFlags,
  };
}

describe('Profile, Friends, Server-Enforced Sharing & Notifications API', () => {
  it('enforces unique usernames, safe avatars, private-by-default sharing, selective goals, allowed days, revocation, and blocking', async () => {
    const { app, alice, bob, tokenA, tokenB, tokenC, requestedDates } = await setupSocialTestApp();

    // 1. Update profiles & enforce unique username
    const aliceProfile = await request(app)
      .patch('/api/v1/users/me/profile')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        username: 'Alice.Hasan',
        bio: 'Organizing my day',
        avatarUrl: 'data:image/png;base64,iVBORw0KGgo=',
      });
    expect(aliceProfile.status).toBe(200);
    expect(aliceProfile.body.user.username).toBe('alice.hasan');

    // XSS avatar blocked
    const xssAvatar = await request(app)
      .patch('/api/v1/users/me/profile')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ avatarUrl: 'data:image/svg+xml;base64,PHN2Zz4=' });
    expect(xssAvatar.status).toBe(400);

    // Duplicate username conflict (case-insensitive)
    const dupUsername = await request(app)
      .patch('/api/v1/users/me/profile')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ username: 'ALICE.HASAN' });
    expect(dupUsername.status).toBe(409);

    const bobProfile = await request(app)
      .patch('/api/v1/users/me/profile')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ username: 'bob_ali' });
    expect(bobProfile.status).toBe(200);

    // 2. Search by username (public profile never exposes email)
    const searchRes = await request(app)
      .get('/api/v1/social/search?q=alice')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.results).toHaveLength(1);
    expect(searchRes.body.results[0].user.email).toBeUndefined();

    // 3. Friend request -> notification -> accept -> notification
    const reqRes = await request(app)
      .post('/api/v1/social/friends/requests')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ username: '@alice.hasan' });
    expect(reqRes.status).toBe(201);
    const friendshipId = reqRes.body.friendshipId as string;

    const aliceNotifs1 = await request(app)
      .get('/api/v1/social/notifications')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(aliceNotifs1.body.unreadCount).toBe(1);
    expect(aliceNotifs1.body.notifications[0].type).toBe('friend_request');

    const acceptRes = await request(app)
      .patch(`/api/v1/social/friends/requests/${friendshipId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ action: 'accept' });
    expect(acceptRes.status).toBe(200);

    const bobNotifs = await request(app)
      .get('/api/v1/social/notifications')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(bobNotifs.body.notifications[0].type).toBe('friend_accepted');

    // 4. Private by default: Bob CANNOT view Alice's day right after accepting!
    const deniedDefault = await request(app)
      .get(`/api/v1/social/friends/${alice.id}/shared-view/2026-12-28`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(deniedDefault.status).toBe(403);
    expect(deniedDefault.body.error.code).toBe('SHARING_DISABLED');

    // Stranger CANNOT view Alice's day either
    const deniedStranger = await request(app)
      .get(`/api/v1/social/friends/${alice.id}/shared-view/2026-12-28`)
      .set('Authorization', `Bearer ${tokenC}`);
    expect(deniedStranger.status).toBe(403);
    expect(deniedStranger.body.error.code).toBe('NOT_FRIENDS');

    // 5. Alice shares ONLY routine + selected work task on 2026-12-28 (NOT health workout, NOT 2026-12-29)
    const policyRes = await request(app)
      .put(`/api/v1/social/share-policies/${bob.id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        enabled: true,
        shareRoutine: true,
        goalsScope: 'selected',
        allowedPillars: [],
        allowedGoalIds: ['work::task-1'],
        dayMode: 'dates',
        allowedWeekdays: [],
        allowedDates: ['2026-12-28'],
      });
    expect(policyRes.status).toBe(200);

    // Allowed day returns ONLY allowed items, strips private notes, and recomputes completion strictly on allowed items
    const allowedView = await request(app)
      .get(`/api/v1/social/friends/${alice.id}/shared-view/2026-12-28`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(allowedView.status).toBe(200);
    expect(allowedView.body.readOnly).toBe(true);
    expect(allowedView.body.summary).toEqual({
      completedCount: 1,
      incompleteCount: 1,
      totalCount: 2,
      completionPercent: 50,
    });
    const titles = allowedView.body.items.map((i: { title: string }) => i.title);
    expect(titles).toContain('Morning Coffee Planning');
    expect(titles).toContain('Ship Routine Feature');
    expect(titles).not.toContain('Private Workout');
    expect(allowedView.body.items[0].notes).toBeUndefined();

    // Disallowed day is strictly blocked BEFORE reading routine data!
    requestedDates.length = 0;
    const deniedDay = await request(app)
      .get(`/api/v1/social/friends/${alice.id}/shared-view/2026-12-29`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(deniedDay.status).toBe(403);
    expect(deniedDay.body.error.code).toBe('DAY_NOT_ALLOWED');
    expect(requestedDates).toHaveLength(0);

    // 6. Encouragement works on allowed day + creates notification, blocked on disallowed day
    const encAllowed = await request(app)
      .post(`/api/v1/social/friends/${alice.id}/encourage`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ dateKey: '2026-12-28', reaction: 'clap', message: 'Well done!' });
    expect(encAllowed.status).toBe(201);

    const encDenied = await request(app)
      .post(`/api/v1/social/friends/${alice.id}/encourage`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ dateKey: '2026-12-29', reaction: 'heart' });
    expect(encDenied.status).toBe(403);

    const aliceNotifs2 = await request(app)
      .get('/api/v1/social/notifications')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(aliceNotifs2.body.notifications[0].type).toBe('encouragement');

    // 7. Stopping sharing immediately revokes access
    await request(app)
      .put(`/api/v1/social/share-policies/${bob.id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        enabled: false,
        shareRoutine: false,
        goalsScope: 'none',
        allowedPillars: [],
        allowedGoalIds: [],
        dayMode: 'none',
        allowedWeekdays: [],
        allowedDates: [],
      });
    const afterStop = await request(app)
      .get(`/api/v1/social/friends/${alice.id}/shared-view/2026-12-28`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(afterStop.status).toBe(403);

    // 8. Blocking deletes share policy, hides from search, and forbids friend requests
    const blockRes = await request(app)
      .post('/api/v1/social/blocks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ targetUserId: bob.id });
    expect(blockRes.status).toBe(200);

    const searchAfterBlock = await request(app)
      .get('/api/v1/social/search?q=alice')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(searchAfterBlock.body.results).toHaveLength(0);

    const reqAfterBlock = await request(app)
      .post('/api/v1/social/friends/requests')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ username: 'alice.hasan' });
    expect(reqAfterBlock.status).toBe(403);
  });

  it('enforces rate limits on username search, friend requests, and encouragements and marks friend views strictly read-only', async () => {
    const { app, alice, bob, tokenA, tokenB, requestedReadOnlyFlags } = await setupSocialTestApp({
      searchMax: 2,
      friendRequestMax: 1,
      encouragementMax: 1,
    });

    await request(app)
      .patch('/api/v1/users/me/profile')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ username: 'alice_rl' });
    await request(app)
      .patch('/api/v1/users/me/profile')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ username: 'bob_rl' });

    // Fake PNG MIME header wrapping HTML script bytes is rejected with 400
    const fakeMime = await request(app)
      .patch('/api/v1/users/me/profile')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ avatarUrl: 'data:image/png;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==' });
    expect(fakeMime.status).toBe(400);

    // Search rate limiting (max 2)
    expect(
      (
        await request(app)
          .get('/api/v1/social/search?q=alice')
          .set('Authorization', `Bearer ${tokenB}`)
      ).status,
    ).toBe(200);
    expect(
      (
        await request(app)
          .get('/api/v1/social/search?q=alice')
          .set('Authorization', `Bearer ${tokenB}`)
      ).status,
    ).toBe(200);
    expect(
      (
        await request(app)
          .get('/api/v1/social/search?q=alice')
          .set('Authorization', `Bearer ${tokenB}`)
      ).status,
    ).toBe(429);

    // Friend request rate limiting (max 1)
    const req1 = await request(app)
      .post('/api/v1/social/friends/requests')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ username: 'alice_rl' });
    expect(req1.status).toBe(201);

    const req2 = await request(app)
      .post('/api/v1/social/friends/requests')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ username: 'alice_rl' });
    expect(req2.status).toBe(429);

    // Accept & share today so we can verify readOnly=true flag and encouragement rate limit
    await request(app)
      .patch(`/api/v1/social/friends/requests/${req1.body.friendshipId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ action: 'accept' });

    await request(app)
      .put(`/api/v1/social/share-policies/${bob.id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        enabled: true,
        shareRoutine: true,
        goalsScope: 'none',
        allowedPillars: [],
        allowedGoalIds: [],
        dayMode: 'dates',
        allowedWeekdays: [],
        allowedDates: ['2026-12-28'],
      });

    requestedReadOnlyFlags.length = 0;
    const sharedView = await request(app)
      .get(`/api/v1/social/friends/${alice.id}/shared-view/2026-12-28`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(sharedView.status).toBe(200);
    expect(requestedReadOnlyFlags).toEqual([true]);

    // Encouragement rate limiting (max 1)
    const enc1 = await request(app)
      .post(`/api/v1/social/friends/${alice.id}/encourage`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ dateKey: '2026-12-28', reaction: 'heart', message: 'First' });
    expect(enc1.status).toBe(201);

    const enc2 = await request(app)
      .post(`/api/v1/social/friends/${alice.id}/encourage`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ dateKey: '2026-12-28', reaction: 'clap', message: 'Spam' });
    expect(enc2.status).toBe(429);
  });

  it('rejects incomplete enabled share policies while keeping stop-sharing open, and enforces allowed friend vs disallowed friend vs non-friend on shared-days', async () => {
    const { app, userRepo, socialRepo, alice, bob, stranger, tokenA, tokenB, tokenC } =
      await setupSocialTestApp();

    const dave = await userRepo.create({
      fullName: 'Dave Disallowed',
      email: 'dave@routine.test',
      passwordHash: 'hash',
      preferredLanguage: 'en',
      timezone: 'UTC',
    });
    const tokenD = signAccessToken({ sub: dave.id, email: dave.email }, SECRET, '15m');

    // Accept friendships: Alice <-> Bob (allowed) and Alice <-> Dave (disallowed)
    const bobReq = await socialRepo.createFriendship({
      requesterId: bob.id,
      recipientId: alice.id,
      status: 'pending',
    });
    await socialRepo.acceptFriendship(bobReq.id, new Date());

    const daveReq = await socialRepo.createFriendship({
      requesterId: dave.id,
      recipientId: alice.id,
      status: 'pending',
    });
    await socialRepo.acceptFriendship(daveReq.id, new Date());

    // Attempting to save an enabled policy without days or without items must return 400
    const missingDaysRes = await request(app)
      .put(`/api/v1/social/share-policies/${bob.id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        enabled: true,
        shareRoutine: true,
        goalsScope: 'none',
        allowedPillars: [],
        allowedGoalIds: [],
        dayMode: 'none',
        allowedWeekdays: [],
        allowedDates: [],
      });
    expect(missingDaysRes.status).toBe(400);

    const missingContentRes = await request(app)
      .put(`/api/v1/social/share-policies/${bob.id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        enabled: true,
        shareRoutine: false,
        goalsScope: 'none',
        allowedPillars: [],
        allowedGoalIds: [],
        dayMode: 'dates',
        allowedWeekdays: [],
        allowedDates: ['2026-12-30'],
      });
    expect(missingContentRes.status).toBe(400);

    // Valid share policy for Bob only (explicit date)
    const validSave = await request(app)
      .put(`/api/v1/social/share-policies/${bob.id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        enabled: true,
        shareRoutine: true,
        goalsScope: 'none',
        allowedPillars: [],
        allowedGoalIds: [],
        dayMode: 'dates',
        allowedWeekdays: [],
        allowedDates: ['2026-12-30'],
      });
    expect(validSave.status).toBe(200);

    // Legacy incomplete policy saved directly in DB (dayMode='none') still returns 403 SHARING_DISABLED (78 bytes)
    await socialRepo.upsertSharePolicy(alice.id, dave.id, {
      enabled: true,
      shareRoutine: true,
      goalsScope: 'none',
      allowedPillars: [],
      allowedGoalIds: [],
      dayMode: 'none',
      allowedWeekdays: [],
      allowedDates: [],
    });

    // 1) Allowed friend (Bob) succeeds with allowedDates
    const allowedDaysRes = await request(app)
      .get(`/api/v1/social/friends/${alice.id}/shared-days?month=2026-12`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(allowedDaysRes.status).toBe(200);
    expect(allowedDaysRes.body.allowedDates).toEqual(['2026-12-30']);

    // 2) Disallowed friend (Dave) receives 403 SHARING_DISABLED
    const disallowedFriendRes = await request(app)
      .get(`/api/v1/social/friends/${alice.id}/shared-days?month=2026-12`)
      .set('Authorization', `Bearer ${tokenD}`);
    expect(disallowedFriendRes.status).toBe(403);
    expect(disallowedFriendRes.body.error.code).toBe('SHARING_DISABLED');

    // 3) Non-friend (Eve / stranger) receives 403 NOT_FRIENDS
    const nonFriendRes = await request(app)
      .get(`/api/v1/social/friends/${alice.id}/shared-days?month=2026-12`)
      .set('Authorization', `Bearer ${tokenC}`);
    expect(nonFriendRes.status).toBe(403);
    expect(nonFriendRes.body.error.code).toBe('NOT_FRIENDS');
    expect(stranger.id).not.toBe(alice.id);

    // Stopping sharing is always allowed even with empty selections
    const stopRes = await request(app)
      .put(`/api/v1/social/share-policies/${bob.id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        enabled: false,
        shareRoutine: false,
        goalsScope: 'none',
        allowedPillars: [],
        allowedGoalIds: [],
        dayMode: 'none',
        allowedWeekdays: [],
        allowedDates: [],
      });
    expect(stopRes.status).toBe(200);

    const afterStopRes = await request(app)
      .get(`/api/v1/social/friends/${alice.id}/shared-days?month=2026-12`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(afterStopRes.status).toBe(403);
    expect(afterStopRes.body.error.code).toBe('SHARING_DISABLED');
  });
});

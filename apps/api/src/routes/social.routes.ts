import {
  BlockUserSchema,
  CreateEncouragementSchema,
  DateKeySchema,
  EntityIdSchema,
  RespondFriendRequestSchema,
  SearchUsersQuerySchema,
  SendFriendRequestSchema,
  SharedDaysQuerySchema,
  UpsertSharePolicySchema,
} from '@routine/shared';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { createSocialController } from '../controllers/social.controller.js';
import {
  createSocialRateLimiters,
  type SocialRateLimiterOptions,
} from '../middleware/rate-limiter.js';
import { validateRequest } from '../middleware/validate.js';
import type { SocialService } from '../services/social.service.js';

export interface SocialRouterDeps {
  socialService: SocialService;
  authenticate: RequestHandler;
  rateLimiterOptions?: SocialRateLimiterOptions;
}

const FriendshipParamsSchema = z.object({ friendshipId: EntityIdSchema });
const FriendParamsSchema = z.object({ friendId: EntityIdSchema });
const TargetUserParamsSchema = z.object({ targetUserId: EntityIdSchema });
const SharedViewParamsSchema = z.object({
  friendId: EntityIdSchema,
  dateKey: DateKeySchema,
});
const NotificationParamsSchema = z.object({ notificationId: EntityIdSchema });

export function createSocialRouter(deps: SocialRouterDeps): Router {
  const router = Router();
  const controller = createSocialController(deps.socialService);
  const auth = deps.authenticate;
  const limiters = createSocialRateLimiters(deps.rateLimiterOptions);

  // User search & friends management
  router.get(
    '/api/v1/social/search',
    auth,
    limiters.usernameSearchLimiter,
    validateRequest({ query: SearchUsersQuerySchema }),
    controller.searchUsers,
  );
  router.get('/api/v1/social/friends', auth, controller.listFriends);
  router.post(
    '/api/v1/social/friends/requests',
    auth,
    limiters.friendRequestLimiter,
    validateRequest({ body: SendFriendRequestSchema }),
    controller.sendFriendRequest,
  );
  router.patch(
    '/api/v1/social/friends/requests/:friendshipId',
    auth,
    validateRequest({ params: FriendshipParamsSchema, body: RespondFriendRequestSchema }),
    controller.respondFriendRequest,
  );
  router.delete(
    '/api/v1/social/friends/:friendshipId',
    auth,
    validateRequest({ params: FriendshipParamsSchema }),
    controller.removeFriendship,
  );
  router.post(
    '/api/v1/social/blocks',
    auth,
    limiters.friendRequestLimiter,
    validateRequest({ body: BlockUserSchema }),
    controller.blockUser,
  );
  router.delete(
    '/api/v1/social/blocks/:targetUserId',
    auth,
    validateRequest({ params: TargetUserParamsSchema }),
    controller.unblockUser,
  );

  // Sharing policy (owner controls)
  router.get('/api/v1/social/share-targets', auth, controller.getShareTargets);
  router.get(
    '/api/v1/social/share-policies/:friendId',
    auth,
    validateRequest({ params: FriendParamsSchema }),
    controller.getSharePolicy,
  );
  router.put(
    '/api/v1/social/share-policies/:friendId',
    auth,
    validateRequest({ params: FriendParamsSchema, body: UpsertSharePolicySchema }),
    controller.upsertSharePolicy,
  );

  // Friend shared read-only view & encouragements
  router.get(
    '/api/v1/social/friends/:friendId/shared-days',
    auth,
    validateRequest({ params: FriendParamsSchema, query: SharedDaysQuerySchema }),
    controller.getSharedDays,
  );
  router.get(
    '/api/v1/social/friends/:friendId/shared-view/:dateKey',
    auth,
    validateRequest({ params: SharedViewParamsSchema }),
    controller.getSharedDayView,
  );
  router.post(
    '/api/v1/social/friends/:friendId/encourage',
    auth,
    limiters.encouragementLimiter,
    validateRequest({ params: FriendParamsSchema, body: CreateEncouragementSchema }),
    controller.sendEncouragement,
  );
  router.get('/api/v1/social/encouragements/received', auth, controller.listReceivedEncouragements);

  // In-app notifications
  router.get('/api/v1/social/notifications', auth, controller.listNotifications);
  router.patch(
    '/api/v1/social/notifications/read-all',
    auth,
    controller.markAllNotificationsRead,
  );
  router.patch(
    '/api/v1/social/notifications/:notificationId/read',
    auth,
    validateRequest({ params: NotificationParamsSchema }),
    controller.markNotificationRead,
  );

  return router;
}

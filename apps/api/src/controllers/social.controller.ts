import type {
  BlockUserInput,
  CreateEncouragementInput,
  RespondFriendRequestInput,
  SendFriendRequestInput,
  UpsertSharePolicyInput,
} from '@routine/shared';
import type { RequestHandler } from 'express';
import type { SocialService } from '../services/social.service.js';
import { ApiError } from '../utils/api-error.js';

export function createSocialController(socialService: SocialService) {
  const searchUsers: RequestHandler = async (req, res, next) => {
    try {
      if (!req.auth) throw ApiError.unauthorized();
      const q = String(req.query.q ?? '');
      const results = await socialService.searchUsers(req.auth.userId, q);
      res.status(200).json({ results });
    } catch (error) {
      next(error);
    }
  };

  const listFriends: RequestHandler = async (req, res, next) => {
    try {
      if (!req.auth) throw ApiError.unauthorized();
      const overview = await socialService.listFriendsOverview(req.auth.userId);
      res.status(200).json(overview);
    } catch (error) {
      next(error);
    }
  };

  const sendFriendRequest: RequestHandler = async (req, res, next) => {
    try {
      if (!req.auth) throw ApiError.unauthorized();
      const result = await socialService.sendFriendRequest(
        req.auth.userId,
        req.body as SendFriendRequestInput,
      );
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  const respondFriendRequest: RequestHandler = async (req, res, next) => {
    try {
      if (!req.auth) throw ApiError.unauthorized();
      const { action } = req.body as RespondFriendRequestInput;
      const result = await socialService.respondToFriendRequest(
        req.auth.userId,
        String(req.params.friendshipId),
        action,
      );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  const removeFriendship: RequestHandler = async (req, res, next) => {
    try {
      if (!req.auth) throw ApiError.unauthorized();
      const result = await socialService.removeFriendship(
        req.auth.userId,
        String(req.params.friendshipId),
      );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  const blockUser: RequestHandler = async (req, res, next) => {
    try {
      if (!req.auth) throw ApiError.unauthorized();
      const { targetUserId } = req.body as BlockUserInput;
      const result = await socialService.blockUser(req.auth.userId, targetUserId);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  const unblockUser: RequestHandler = async (req, res, next) => {
    try {
      if (!req.auth) throw ApiError.unauthorized();
      const result = await socialService.unblockUser(
        req.auth.userId,
        String(req.params.targetUserId),
      );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  const getShareTargets: RequestHandler = async (req, res, next) => {
    try {
      if (!req.auth) throw ApiError.unauthorized();
      const targets = await socialService.getShareTargets(req.auth.userId);
      res.status(200).json({ targets });
    } catch (error) {
      next(error);
    }
  };

  const getSharePolicy: RequestHandler = async (req, res, next) => {
    try {
      if (!req.auth) throw ApiError.unauthorized();
      const policy = await socialService.getSharePolicy(
        req.auth.userId,
        String(req.params.friendId),
      );
      res.status(200).json({ policy });
    } catch (error) {
      next(error);
    }
  };

  const upsertSharePolicy: RequestHandler = async (req, res, next) => {
    try {
      if (!req.auth) throw ApiError.unauthorized();
      const policy = await socialService.upsertSharePolicy(
        req.auth.userId,
        String(req.params.friendId),
        req.body as UpsertSharePolicyInput,
      );
      res.status(200).json({ policy });
    } catch (error) {
      next(error);
    }
  };

  const getSharedDays: RequestHandler = async (req, res, next) => {
    try {
      if (!req.auth) throw ApiError.unauthorized();
      const month = req.query.month ? String(req.query.month) : undefined;
      const result = await socialService.getSharedDaysForFriend(
        req.auth.userId,
        String(req.params.friendId),
        month,
      );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  const getSharedDayView: RequestHandler = async (req, res, next) => {
    try {
      if (!req.auth) throw ApiError.unauthorized();
      const result = await socialService.getSharedDayView(
        req.auth.userId,
        String(req.params.friendId),
        String(req.params.dateKey),
      );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  const sendEncouragement: RequestHandler = async (req, res, next) => {
    try {
      if (!req.auth) throw ApiError.unauthorized();
      const encouragement = await socialService.sendEncouragement(
        req.auth.userId,
        String(req.params.friendId),
        req.body as CreateEncouragementInput,
      );
      res.status(201).json({ encouragement });
    } catch (error) {
      next(error);
    }
  };

  const listReceivedEncouragements: RequestHandler = async (req, res, next) => {
    try {
      if (!req.auth) throw ApiError.unauthorized();
      const encouragements = await socialService.listReceivedEncouragements(req.auth.userId);
      res.status(200).json({ encouragements });
    } catch (error) {
      next(error);
    }
  };

  const listNotifications: RequestHandler = async (req, res, next) => {
    try {
      if (!req.auth) throw ApiError.unauthorized();
      const result = await socialService.listNotifications(req.auth.userId);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  const markNotificationRead: RequestHandler = async (req, res, next) => {
    try {
      if (!req.auth) throw ApiError.unauthorized();
      const result = await socialService.markNotificationRead(
        req.auth.userId,
        String(req.params.notificationId),
      );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  const markAllNotificationsRead: RequestHandler = async (req, res, next) => {
    try {
      if (!req.auth) throw ApiError.unauthorized();
      const result = await socialService.markAllNotificationsRead(req.auth.userId);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  return {
    searchUsers,
    listFriends,
    sendFriendRequest,
    respondFriendRequest,
    removeFriendship,
    blockUser,
    unblockUser,
    getShareTargets,
    getSharePolicy,
    upsertSharePolicy,
    getSharedDays,
    getSharedDayView,
    sendEncouragement,
    listReceivedEncouragements,
    listNotifications,
    markNotificationRead,
    markAllNotificationsRead,
  };
}

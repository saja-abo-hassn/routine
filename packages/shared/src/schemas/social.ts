import { z } from 'zod';
import {
  DateKeySchema,
  EntityIdSchema,
  MonthKeySchema,
  PillarKeySchema,
  type PillarKey,
} from './common.js';

export const PublicUserProfileSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  username: z.string().nullable(),
  bio: z.string(),
  avatarUrl: z.string().nullable(),
});

export const SearchUsersQuerySchema = z.object({
  q: z.string().trim().min(2, 'Enter at least 2 characters').max(40),
});

export const SendFriendRequestSchema = z
  .object({
    targetUserId: EntityIdSchema.optional(),
    username: z.string().trim().min(2).max(32).optional(),
  })
  .refine((data) => Boolean(data.targetUserId || data.username), {
    message: 'Either targetUserId or username must be provided',
  });

export const RespondFriendRequestSchema = z.object({
  action: z.enum(['accept', 'reject']),
});

export const BlockUserSchema = z.object({
  targetUserId: EntityIdSchema,
});

export const GoalsShareScopeSchema = z.enum(['none', 'all', 'selected']);
export const DayShareModeSchema = z.enum(['none', 'weekdays', 'dates', 'both']);

export const GoalTargetKeySchema = z
  .string()
  .trim()
  .regex(
    /^(health|work|spiritual|self_care|culture)::[A-Za-z0-9:_-]{1,120}$/,
    'Invalid goal target key',
  );

export interface SharePolicyCompletenessInput {
  enabled: boolean;
  shareRoutine: boolean;
  goalsScope: GoalsShareScope;
  allowedPillars: readonly PillarKey[];
  allowedGoalIds: readonly string[];
  dayMode: DayShareMode;
  allowedWeekdays: readonly number[];
  allowedDates: readonly string[];
}

export function hasEffectiveShareContent(
  policy: Pick<
    SharePolicyCompletenessInput,
    'shareRoutine' | 'goalsScope' | 'allowedPillars' | 'allowedGoalIds'
  >,
): boolean {
  if (policy.shareRoutine) return true;
  if (policy.goalsScope === 'all') return true;
  if (policy.goalsScope === 'selected') {
    return policy.allowedPillars.length > 0 || policy.allowedGoalIds.length > 0;
  }
  return false;
}

export function hasEffectiveShareDays(
  policy: Pick<SharePolicyCompletenessInput, 'dayMode' | 'allowedWeekdays' | 'allowedDates'>,
): boolean {
  if (policy.dayMode === 'weekdays') return policy.allowedWeekdays.length > 0;
  if (policy.dayMode === 'dates') return policy.allowedDates.length > 0;
  if (policy.dayMode === 'both') {
    return policy.allowedWeekdays.length > 0 || policy.allowedDates.length > 0;
  }
  return false;
}

export function isSharePolicyComplete(
  policy: SharePolicyCompletenessInput | null | undefined,
): boolean {
  if (!policy || !policy.enabled) return false;
  return hasEffectiveShareContent(policy) && hasEffectiveShareDays(policy);
}

export const UpsertSharePolicySchema = z
  .object({
    enabled: z.boolean(),
    shareRoutine: z.boolean().default(false),
    goalsScope: GoalsShareScopeSchema.default('none'),
    allowedPillars: z.array(PillarKeySchema).max(5).default([]),
    allowedGoalIds: z.array(GoalTargetKeySchema).max(100).default([]),
    dayMode: DayShareModeSchema.default('none'),
    allowedWeekdays: z.array(z.number().int().min(0).max(6)).max(7).default([]),
    allowedDates: z.array(DateKeySchema).max(60).default([]),
  })
  .superRefine((data, ctx) => {
    // Disabling sharing is always allowed regardless of selected content/days.
    if (!data.enabled) return;

    if (!hasEffectiveShareContent(data)) {
      ctx.addIssue({
        code: 'custom',
        path: ['goalsScope'],
        message: 'Select daily routine or at least one goal or pillar when sharing is enabled.',
      });
    }

    if (!hasEffectiveShareDays(data)) {
      ctx.addIssue({
        code: 'custom',
        path: ['dayMode'],
        message: 'Select at least one weekday or specific date when sharing is enabled.',
      });
    }
  });

export const EncouragementReactionSchema = z.enum(['heart', 'clap', 'muscle']);

export const CreateEncouragementSchema = z.object({
  dateKey: DateKeySchema,
  reaction: EncouragementReactionSchema,
  message: z.string().trim().max(200).optional(),
});

export const SharedDaysQuerySchema = z.object({
  month: MonthKeySchema.optional(),
});

export const NotificationTypeSchema = z.enum([
  'friend_request',
  'friend_accepted',
  'encouragement',
]);

export type PublicUserProfile = z.infer<typeof PublicUserProfileSchema>;
export type SearchUsersQuery = z.infer<typeof SearchUsersQuerySchema>;
export type SendFriendRequestInput = z.infer<typeof SendFriendRequestSchema>;
export type RespondFriendRequestInput = z.infer<typeof RespondFriendRequestSchema>;
export type BlockUserInput = z.infer<typeof BlockUserSchema>;
export type GoalsShareScope = z.infer<typeof GoalsShareScopeSchema>;
export type DayShareMode = z.infer<typeof DayShareModeSchema>;
export type UpsertSharePolicyInput = z.infer<typeof UpsertSharePolicySchema>;
export type EncouragementReaction = z.infer<typeof EncouragementReactionSchema>;
export type CreateEncouragementInput = z.infer<typeof CreateEncouragementSchema>;
export type SharedDaysQuery = z.infer<typeof SharedDaysQuerySchema>;
export type NotificationType = z.infer<typeof NotificationTypeSchema>;

import { describe, expect, it } from 'vitest';
import { AvatarUrlSchema, UpdateProfileSchema, UsernameSchema } from './auth.js';
import {
  CreateEncouragementSchema,
  isSharePolicyComplete,
  SendFriendRequestSchema,
  UpsertSharePolicySchema,
} from './social.js';

describe('Profile & Social schemas', () => {
  it('validates and normalizes unique usernames', () => {
    expect(UsernameSchema.parse('  Saja.Hasan_1 ')).toBe('saja.hasan_1');
    expect(UsernameSchema.safeParse('ab').success).toBe(false);
    expect(UsernameSchema.safeParse('bad user').success).toBe(false);
    expect(UsernameSchema.safeParse('_leading').success).toBe(false);
    expect(UsernameSchema.safeParse('trailing.').success).toBe(false);
  });

  it('allows safe HTTPS or verified PNG/JPEG/WebP magic-byte data URLs and blocks XSS/SSRF/fake MIME vectors', () => {
    expect(AvatarUrlSchema.safeParse('https://example.com/avatar.png').success).toBe(true);
    expect(AvatarUrlSchema.safeParse('data:image/png;base64,iVBORw0KGgo=').success).toBe(true);
    expect(AvatarUrlSchema.safeParse('data:image/jpeg;base64,/9j/4AAQ').success).toBe(true);
    expect(AvatarUrlSchema.safeParse('data:image/webp;base64,UklGRh4AAABXRUJQ').success).toBe(
      true,
    );
    expect(AvatarUrlSchema.safeParse('').success).toBe(true);
    expect(AvatarUrlSchema.safeParse('javascript:alert(1)').success).toBe(false);
    expect(AvatarUrlSchema.safeParse('http://example.com/insecure.png').success).toBe(false);
    expect(AvatarUrlSchema.safeParse('https://localhost/internal.png').success).toBe(false);
    expect(AvatarUrlSchema.safeParse('https://127.0.0.1/internal.png').success).toBe(false);
    expect(AvatarUrlSchema.safeParse('https://192.168.1.10/internal.png').success).toBe(false);
    expect(AvatarUrlSchema.safeParse('data:image/svg+xml;base64,PHN2Zz4=').success).toBe(false);
    // Fake PNG MIME header wrapping HTML script bytes must be rejected
    expect(
      AvatarUrlSchema.safeParse('data:image/png;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==')
        .success,
    ).toBe(false);
  });

  it('requires at least one profile update field and validates share policies', () => {
    expect(UpdateProfileSchema.safeParse({}).success).toBe(false);
    expect(UpdateProfileSchema.safeParse({ username: 'saja_dev', bio: 'Daily focus' }).success).toBe(
      true,
    );
    expect(SendFriendRequestSchema.safeParse({}).success).toBe(false);
    expect(SendFriendRequestSchema.safeParse({ username: 'saja_dev' }).success).toBe(true);

    expect(
      UpsertSharePolicySchema.safeParse({
        enabled: true,
        shareRoutine: true,
        goalsScope: 'selected',
        allowedPillars: ['work'],
        allowedGoalIds: ['work::task-123'],
        dayMode: 'both',
        allowedWeekdays: [0, 2, 4],
        allowedDates: ['2026-12-28'],
      }).success,
    ).toBe(true);

    expect(
      UpsertSharePolicySchema.safeParse({
        enabled: true,
        allowedGoalIds: ['invalid_key'],
      }).success,
    ).toBe(false);

    // Incomplete enabled policies (missing content or missing days) must be rejected
    expect(
      UpsertSharePolicySchema.safeParse({
        enabled: true,
        shareRoutine: true,
        goalsScope: 'none',
        dayMode: 'none',
      }).success,
    ).toBe(false);

    expect(
      UpsertSharePolicySchema.safeParse({
        enabled: true,
        shareRoutine: false,
        goalsScope: 'none',
        dayMode: 'dates',
        allowedDates: ['2026-12-28'],
      }).success,
    ).toBe(false);

    expect(
      UpsertSharePolicySchema.safeParse({
        enabled: true,
        shareRoutine: true,
        dayMode: 'dates',
        allowedDates: [],
      }).success,
    ).toBe(false);

    // Disabling sharing is always allowed regardless of empty content/days
    expect(
      UpsertSharePolicySchema.safeParse({
        enabled: false,
        shareRoutine: false,
        goalsScope: 'none',
        dayMode: 'none',
      }).success,
    ).toBe(true);

    expect(
      isSharePolicyComplete({
        enabled: true,
        shareRoutine: true,
        goalsScope: 'none',
        allowedPillars: [],
        allowedGoalIds: [],
        dayMode: 'none',
        allowedWeekdays: [],
        allowedDates: [],
      }),
    ).toBe(false);

    expect(
      isSharePolicyComplete({
        enabled: true,
        shareRoutine: true,
        goalsScope: 'none',
        allowedPillars: [],
        allowedGoalIds: [],
        dayMode: 'dates',
        allowedWeekdays: [],
        allowedDates: ['2026-12-28'],
      }),
    ).toBe(true);
  });

  it('validates quick encouragement reactions and message length', () => {
    expect(
      CreateEncouragementSchema.safeParse({
        dateKey: '2026-12-28',
        reaction: 'clap',
        message: 'Great job!',
      }).success,
    ).toBe(true);

    expect(
      CreateEncouragementSchema.safeParse({
        dateKey: '2026-12-28',
        reaction: 'fire',
      }).success,
    ).toBe(false);
  });
});

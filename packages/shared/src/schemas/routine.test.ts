import { describe, expect, it } from 'vitest';
import {
  CreateRoutineBlockSchema,
  ToggleRoutineBlockSchema,
  UpsertRoutineTemplateSchema,
} from './routine.js';

describe('Routine schemas', () => {
  it('validates hourly time blocks and defaults linked pillar to none', () => {
    const parsed = CreateRoutineBlockSchema.parse({
      startTime: '07:00',
      endTime: '08:00',
      title: 'Morning Adhkar & Stretch',
    });
    expect(parsed.linkedPillar).toBe('none');
    expect(parsed.linkedAction).toBe('general');
  });

  it('rejects blocks where endTime is not after startTime', () => {
    expect(
      CreateRoutineBlockSchema.safeParse({
        startTime: '10:00',
        endTime: '10:00',
        title: 'Invalid block',
      }).success,
    ).toBe(false);
  });

  it('validates toggle payloads and routine templates', () => {
    expect(ToggleRoutineBlockSchema.safeParse({ isCompleted: true }).success).toBe(true);
    expect(
      UpsertRoutineTemplateSchema.safeParse({
        blocks: [
          {
            startTime: '09:00',
            endTime: '11:00',
            title: 'Deep Focus Block',
            linkedPillar: 'work',
            linkedAction: 'task',
          },
        ],
      }).success,
    ).toBe(true);
  });
});

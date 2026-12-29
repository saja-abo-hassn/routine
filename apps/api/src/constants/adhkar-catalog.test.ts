import { describe, expect, it } from 'vitest';
import { ADHKAR_CATALOG, getAdhkarByCategory } from './adhkar-catalog.js';

function normalizeArabicText(value: string): string {
  return value
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

describe('ADHKAR_CATALOG', () => {
  it('contains complete Hisn al-Muslim morning & evening adhkar plus preserved sleep adhkar', () => {
    expect(getAdhkarByCategory('morning')).toHaveLength(23);
    expect(getAdhkarByCategory('evening')).toHaveLength(20);
    expect(getAdhkarByCategory('sleep')).toHaveLength(6);
  });

  it('preserves all existing catalog IDs and keeps IDs unique within schema length limits', () => {
    const ids = ADHKAR_CATALOG.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(id.length).toBeGreaterThan(0);
      expect(id.length).toBeLessThanOrEqual(64);
    }

    for (const requiredId of [
      'morning-kursi',
      'morning-muawwidhat',
      'morning-sayyid',
      'morning-asbahna',
      'morning-tasbih',
      'evening-kursi',
      'evening-muawwidhat',
      'evening-sayyid',
      'evening-amsayna',
      'evening-tasbih',
      'sleep-kursi',
      'sleep-muawwidhat',
      'sleep-bismika',
      'sleep-tasbih-subhan',
      'sleep-tasbih-hamd',
      'sleep-tasbih-akbar',
    ]) {
      expect(ids).toContain(requiredId);
    }
  });

  it('avoids duplicate texts within each category except distinct morning repetition variants', () => {
    for (const category of ['morning', 'evening', 'sleep'] as const) {
      const items = getAdhkarByCategory(category);
      const seen = new Map<string, number>();
      for (const item of items) {
        const key = `${normalizeArabicText(item.arabicText)}::${item.targetCount}`;
        seen.set(key, (seen.get(key) ?? 0) + 1);
      }
      for (const [key, count] of seen.entries()) {
        expect(count, `Duplicate in ${category}: ${key}`).toBe(1);
      }
    }
  });

  it('includes diacritics, valid repetition counts, and Takhrīj sources for all morning and evening items', () => {
    const morningAndEvening = [
      ...getAdhkarByCategory('morning'),
      ...getAdhkarByCategory('evening'),
    ];
    for (const item of morningAndEvening) {
      expect(item.arabicText).toMatch(/[\u064B-\u065F]/);
      expect(item.targetCount).toBeGreaterThanOrEqual(1);
      expect(item.sourceAr.trim().length).toBeGreaterThan(0);
      expect(item.sourceEn.trim().length).toBeGreaterThan(0);
      expect(item.hisnId).toBeGreaterThanOrEqual(75);
      expect(item.hisnId).toBeLessThanOrEqual(98);
    }

    const morningHasbiya = ADHKAR_CATALOG.find((item) => item.id === 'morning-hasbiya-allah');
    const eveningHasbiya = ADHKAR_CATALOG.find((item) => item.id === 'evening-hasbiya-allah');
    expect(morningHasbiya?.targetCount).toBe(7);
    expect(eveningHasbiya?.targetCount).toBe(7);
  });
});

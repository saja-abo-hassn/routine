import { describe, expect, it } from 'vitest';
import type { AdhkarCatalogItemDto } from '../features/pillars/pillarsApi';
import { matchesAdhkarSearch, normalizeArabicForSearch } from './arabicSearch';

const sampleItem: AdhkarCatalogItemDto = {
  id: 'morning-asbahna',
  category: 'morning',
  hisnId: 77,
  titleAr: 'أصبحنا وأصبح الملك لله',
  titleEn: 'Morning Sovereignty Remembrance',
  arabicText:
    'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ',
  englishTranslation: 'We have reached the morning and all sovereignty belongs to Allah.',
  targetCount: 1,
  sourceAr: 'مسلم، برقم 2723 — حصن المسلم',
  sourceEn: 'Muslim, No. 2723 — Hisn al-Muslim',
};

describe('arabicSearch', () => {
  it('strips diacritics, tatweel, and normalizes hamza/alef variants', () => {
    expect(normalizeArabicForSearch('سُبْحَانَ اللَّهِ وَبِحَمْدِهِ')).toBe('سبحان الله وبحمده');
    expect(normalizeArabicForSearch('أَصْبَحْنَا')).toBe('اصبحنا');
    expect(normalizeArabicForSearch('آيَةُ الْكُرْسِيّ')).toBe('ايه الكرسي');
  });

  it('matches vocalized Adhkar text with unvocalized Arabic queries and English queries', () => {
    expect(matchesAdhkarSearch(sampleItem, '')).toBe(true);
    expect(matchesAdhkarSearch(sampleItem, 'اصبحنا واصبح الملك')).toBe(true);
    expect(matchesAdhkarSearch(sampleItem, 'أَصْبَحْنَا')).toBe(true);
    expect(matchesAdhkarSearch(sampleItem, 'لا شريك له')).toBe(true);
    expect(matchesAdhkarSearch(sampleItem, 'مسلم 2723')).toBe(true);
    expect(matchesAdhkarSearch(sampleItem, 'sovereignty')).toBe(true);
    expect(matchesAdhkarSearch(sampleItem, 'سيد الاستغفار')).toBe(false);
  });
});

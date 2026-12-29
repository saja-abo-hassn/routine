import type { AdhkarCatalogItemDto } from '../features/pillars/pillarsApi';

const ARABIC_DIACRITICS_REGEX = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

/**
 * Strips Arabic diacritics (tashkeel), Quranic marks, tatweel, and normalizes
 * common letter variants so unvocalized search matches vocalized Adhkar texts.
 */
export function normalizeArabicForSearch(value: string): string {
  return value
    .replace(ARABIC_DIACRITICS_REGEX, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesAdhkarSearch(item: AdhkarCatalogItemDto, query: string): boolean {
  const normalizedQuery = normalizeArabicForSearch(query);
  if (!normalizedQuery) return true;

  const haystack = [
    item.titleAr,
    item.titleEn,
    item.arabicText,
    item.englishTranslation,
    item.sourceAr,
    item.sourceEn,
    item.virtueAr ?? '',
    item.virtueEn ?? '',
  ]
    .map(normalizeArabicForSearch)
    .join(' ');

  return normalizedQuery.split(' ').every((term) => haystack.includes(term));
}

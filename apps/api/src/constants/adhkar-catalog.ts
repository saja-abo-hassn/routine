import type { AdhkarCategory } from '@routine/shared';
import { ADHKAR_CATALOG_DATA, type AdhkarCatalogItem } from '../data/adhkar-catalog.data.js';

export type { AdhkarCatalogItem };

export const ADHKAR_CATALOG: readonly AdhkarCatalogItem[] = ADHKAR_CATALOG_DATA;

export function getAdhkarByCategory(category: AdhkarCategory): AdhkarCatalogItem[] {
  return ADHKAR_CATALOG.filter((item) => item.category === category);
}

export function findAdhkarCatalogItem(
  category: AdhkarCategory,
  dhikrId: string,
): AdhkarCatalogItem | undefined {
  return ADHKAR_CATALOG.find((item) => item.category === category && item.id === dhikrId);
}

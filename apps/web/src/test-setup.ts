import '@testing-library/jest-dom/vitest';
import { preloadAllI18nNamespaces } from './i18n/index';

await preloadAllI18nNamespaces();

if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  });
}

import i18next, { type i18n as I18nextInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import arCommon from './locales/ar/common.json';
import enCommon from './locales/en/common.json';
import { directionForLanguage, type SupportedLanguage } from './language-direction.js';

export type I18nNamespace = 'common' | 'auth' | 'dashboard' | 'pillars' | 'routine' | 'social';
export type LazyI18nNamespace = Exclude<I18nNamespace, 'common'>;

const ALL_LAZY_NAMESPACES: readonly LazyI18nNamespace[] = [
  'auth',
  'dashboard',
  'pillars',
  'routine',
  'social',
];

const NAMESPACE_LOADERS: Record<
  SupportedLanguage,
  Record<LazyI18nNamespace, () => Promise<{ default: Record<string, unknown> }>>
> = {
  ar: {
    auth: () => import('./locales/ar/auth.json'),
    dashboard: () => import('./locales/ar/dashboard.json'),
    pillars: () => import('./locales/ar/pillars.json'),
    routine: () => import('./locales/ar/routine.json'),
    social: () => import('./locales/ar/social.json'),
  },
  en: {
    auth: () => import('./locales/en/auth.json'),
    dashboard: () => import('./locales/en/dashboard.json'),
    pillars: () => import('./locales/en/pillars.json'),
    routine: () => import('./locales/en/routine.json'),
    social: () => import('./locales/en/social.json'),
  },
};

const activeLazyNamespaces = new Set<LazyI18nNamespace>();
const inflightLoads = new Map<string, Promise<void>>();

export const i18nInstance: I18nextInstance = i18next.createInstance();
export const i18n: I18nextInstance = i18nInstance;

void i18nInstance.use(initReactI18next).init({
  resources: {
    ar: {
      common: arCommon,
    },
    en: {
      common: enCommon,
    },
  },
  lng: 'en',
  fallbackLng: 'en',
  defaultNS: 'common',
  ns: ['common', ...ALL_LAZY_NAMESPACES],
  interpolation: { escapeValue: false },
  returnNull: false,
});

function currentSupportedLanguage(): SupportedLanguage {
  return i18nInstance.language === 'ar' ? 'ar' : 'en';
}

async function loadNamespaceForLanguage(
  language: SupportedLanguage,
  ns: LazyI18nNamespace,
): Promise<void> {
  if (i18nInstance.hasResourceBundle(language, ns)) {
    return;
  }
  const cacheKey = `${language}:${ns}`;
  const existing = inflightLoads.get(cacheKey);
  if (existing) {
    await existing;
    return;
  }
  const promise = NAMESPACE_LOADERS[language][ns]()
    .then((mod) => {
      i18nInstance.addResourceBundle(language, ns, mod.default, true, true);
    })
    .finally(() => {
      inflightLoads.delete(cacheKey);
    });
  inflightLoads.set(cacheKey, promise);
  await promise;
}

export async function ensureI18nNamespaces(
  namespaces: readonly LazyI18nNamespace[],
  language: SupportedLanguage = currentSupportedLanguage(),
): Promise<void> {
  for (const ns of namespaces) {
    activeLazyNamespaces.add(ns);
  }
  await Promise.all(namespaces.map((ns) => loadNamespaceForLanguage(language, ns)));
}

export async function preloadAllI18nNamespaces(): Promise<void> {
  for (const ns of ALL_LAZY_NAMESPACES) {
    activeLazyNamespaces.add(ns);
  }
  await Promise.all(
    (['en', 'ar'] as const).flatMap((lang) =>
      ALL_LAZY_NAMESPACES.map((ns) => loadNamespaceForLanguage(lang, ns)),
    ),
  );
}

export async function setLanguage(language: SupportedLanguage) {
  if (activeLazyNamespaces.size > 0) {
    await Promise.all(
      Array.from(activeLazyNamespaces, (ns) => loadNamespaceForLanguage(language, ns)),
    );
  }
  await i18nInstance.changeLanguage(language);
  document.documentElement.lang = language;
  document.documentElement.dir = directionForLanguage(language);
}

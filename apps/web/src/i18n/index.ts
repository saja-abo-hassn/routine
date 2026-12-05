import i18next, { type i18n as I18nextInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import arAuth from './locales/ar/auth.json';
import arCommon from './locales/ar/common.json';
import arDashboard from './locales/ar/dashboard.json';
import arPillars from './locales/ar/pillars.json';
import arRoutine from './locales/ar/routine.json';
import enAuth from './locales/en/auth.json';
import enCommon from './locales/en/common.json';
import enDashboard from './locales/en/dashboard.json';
import enPillars from './locales/en/pillars.json';
import enRoutine from './locales/en/routine.json';
import { directionForLanguage, type SupportedLanguage } from './language-direction.js';

export const i18nInstance: I18nextInstance = i18next.createInstance();
export const i18n: I18nextInstance = i18nInstance;

void i18nInstance.use(initReactI18next).init({
  resources: {
    ar: {
      common: arCommon,
      auth: arAuth,
      dashboard: arDashboard,
      pillars: arPillars,
      routine: arRoutine,
    },
    en: {
      common: enCommon,
      auth: enAuth,
      dashboard: enDashboard,
      pillars: enPillars,
      routine: enRoutine,
    },
  },
  lng: 'en',
  fallbackLng: 'en',
  defaultNS: 'common',
  ns: ['common', 'auth', 'dashboard', 'pillars', 'routine'],
  interpolation: { escapeValue: false },
  returnNull: false,
});

export async function setLanguage(language: SupportedLanguage) {
  await i18nInstance.changeLanguage(language);
  document.documentElement.lang = language;
  document.documentElement.dir = directionForLanguage(language);
}

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/base.css';
import { App } from './app/App';
import { setLanguage } from './i18n/index';
import { applyThemeToDocument, usePreferencesStore } from './state/preferences';
import { useUiStore } from './stores/uiStore';

applyThemeToDocument(usePreferencesStore.getState().theme);

const pathLang =
  typeof window !== 'undefined' && window.location.pathname === '/ar'
    ? 'ar'
    : typeof window !== 'undefined' && window.location.pathname === '/en'
      ? 'en'
      : null;

const language = pathLang ?? useUiStore.getState().language;
if (pathLang && useUiStore.getState().language !== pathLang) {
  useUiStore.setState({ language: pathLang });
}
document.documentElement.lang = language;
document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
void setLanguage(language);

if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      document.documentElement.classList.add('theme-transitions');
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

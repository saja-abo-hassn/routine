export type SupportedLanguage = 'ar' | 'en';

export function directionForLanguage(language: SupportedLanguage): 'rtl' | 'ltr' {
  return language === 'ar' ? 'rtl' : 'ltr';
}

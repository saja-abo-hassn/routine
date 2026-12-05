import type { TFunction } from 'i18next';
import { getApiErrorCode } from '../../lib/apiClient';

export function detectUserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function translateFormError(
  t: TFunction<'auth'>,
  message: string | undefined,
): string | undefined {
  if (!message) return undefined;
  return t(`validation.${message}`, { defaultValue: message });
}

export function translateApiError(t: TFunction<'auth'>, error: unknown): string {
  const code = getApiErrorCode(error);
  if (code) {
    return t(`errors.${code}`, { defaultValue: t('errors.DEFAULT') });
  }
  return t('errors.DEFAULT');
}

import { useEffect } from 'react';

export const SITE_ORIGIN = 'https://routine-orpin.vercel.app';
export const DEVELOPER_LINKEDIN = 'https://www.linkedin.com/in/saja-abu-hasan/';
export const DEVELOPER_GITHUB = 'https://github.com/saja-abo-hassn';
export const REPO_GITHUB = 'https://github.com/saja-abo-hassn/routine';

interface SeoHeadProps {
  title: string;
  description: string;
  canonicalPath?: string;
  noIndex?: boolean;
  language?: 'ar' | 'en';
}

function upsertMeta(selector: string, attrs: Record<string, string>) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(selector) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, value);
  }
}

function upsertLink(selector: string, attrs: Record<string, string>) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(selector) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    document.head.appendChild(el);
  }
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, value);
  }
}

export function SeoHead({
  title,
  description,
  canonicalPath = '/',
  noIndex = false,
  language = 'ar',
}: SeoHeadProps) {
  useEffect(() => {
    if (typeof document === 'undefined') return;

    document.title = title;
    upsertMeta('meta[name="description"]', { name: 'description', content: description });
    upsertMeta('meta[name="robots"]', {
      name: 'robots',
      content: noIndex ? 'noindex, nofollow' : 'index, follow',
    });

    const normalizedPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`;
    const canonicalUrl = `${SITE_ORIGIN}${normalizedPath === '/' ? '/' : normalizedPath}`;

    if (!noIndex) {
      upsertLink('link[rel="canonical"]', { rel: 'canonical', href: canonicalUrl });
      upsertLink('link[rel="alternate"][hreflang="ar"]', {
        rel: 'alternate',
        hreflang: 'ar',
        href: `${SITE_ORIGIN}/ar`,
      });
      upsertLink('link[rel="alternate"][hreflang="en"]', {
        rel: 'alternate',
        hreflang: 'en',
        href: `${SITE_ORIGIN}/en`,
      });
      upsertLink('link[rel="alternate"][hreflang="x-default"]', {
        rel: 'alternate',
        hreflang: 'x-default',
        href: `${SITE_ORIGIN}/`,
      });

      upsertMeta('meta[property="og:type"]', { property: 'og:type', content: 'website' });
      upsertMeta('meta[property="og:title"]', { property: 'og:title', content: title });
      upsertMeta('meta[property="og:description"]', {
        property: 'og:description',
        content: description,
      });
      upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonicalUrl });
      upsertMeta('meta[property="og:site_name"]', {
        property: 'og:site_name',
        content: language === 'ar' ? 'روتين | Routine' : 'Routine | روتين',
      });
      upsertMeta('meta[property="og:locale"]', {
        property: 'og:locale',
        content: language === 'ar' ? 'ar_AR' : 'en_US',
      });
    }
  }, [title, description, canonicalPath, noIndex, language]);

  return null;
}

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(WEB_ROOT, 'dist');
const INDEX_PATH = path.join(DIST_DIR, 'index.html');

const SITE_ORIGIN = 'https://routine-orpin.vercel.app';
const LINKEDIN_URL = 'https://www.linkedin.com/in/saja-abu-hasan/';
const GITHUB_URL = 'https://github.com/saja-abo-hassn';
const REPO_URL = 'https://github.com/saja-abo-hassn/routine';

const arCommon = JSON.parse(
  fs.readFileSync(path.join(WEB_ROOT, 'src/i18n/locales/ar/common.json'), 'utf8'),
);
const enCommon = JSON.parse(
  fs.readFileSync(path.join(WEB_ROOT, 'src/i18n/locales/en/common.json'), 'utf8'),
);

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function buildJsonLd(lang) {
  const person = {
    '@type': 'Person',
    name: lang === 'ar' ? 'سجى أبو حسن' : 'Saja Abu Hasan',
    alternateName: lang === 'ar' ? 'Saja Abu Hasan' : 'سجى أبو حسن',
    jobTitle: lang === 'ar' ? 'مهندسة برمجيات ومطوّرة ويب' : 'Software Engineer & Web Developer',
    url: `${SITE_ORIGIN}/${lang}`,
    sameAs: [LINKEDIN_URL, GITHUB_URL],
  };

  const webApp = {
    '@type': 'WebApplication',
    name: lang === 'ar' ? 'روتين | Routine' : 'Routine | روتين',
    alternateName: ['روتين', 'Routine app'],
    url: `${SITE_ORIGIN}/${lang}`,
    applicationCategory: 'ProductivityApplication',
    operatingSystem: 'Web',
    inLanguage: ['ar', 'en'],
    description:
      lang === 'ar'
        ? 'تطبيق روتين لتنظيم الوقت وبناء روتين يومي ومتابعة الأهداف عبر 5 ركائز حياتية، من مشاريع المهندسة سجى أبو حسن.'
        : 'Routine app for intentional time management, daily routine planning, and goal tracking across 5 life pillars by Eng. Saja Abu Hasan.',
    author: person,
    creator: person,
    isAccessibleForFree: true,
    sameAs: [REPO_URL],
  };

  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [person, webApp],
  });
}

function buildPrerenderedBody(lang, t) {
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const pillars = ['health', 'work', 'spiritual', 'selfCare', 'culture']
    .map(
      (k) =>
        `<span class="rounded-full border border-[var(--glass-border)] bg-[var(--surface-pill)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">${escapeHtml(t.welcome.pillarsPreview[k])}</span>`,
    )
    .join('');

  return `<div class="relative flex min-h-[100svh] flex-col justify-between overflow-hidden ambient-mesh" dir="${dir}">
  <header class="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-4 sm:px-8 sm:py-5">
    <span class="brand-logo-shell inline-flex shrink-0 items-center justify-center gap-2.5 bg-transparent">
      <img src="/logo-icon.svg" width="350" height="244" alt="${escapeHtml(t.brand)}" class="block h-auto shrink-0 bg-transparent w-11 sm:w-12" />
      <span class="brand-logo-text font-extrabold leading-tight tracking-tight text-[var(--text-primary)] text-xl sm:text-2xl">${escapeHtml(t.brand)}</span>
    </span>
  </header>
  <main class="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center gap-10 px-3 py-5 sm:px-6 sm:py-8">
    <div class="w-full">
      <div class="glass-surface rounded-[var(--radius-card)] px-4 py-7 text-center sm:px-12 sm:py-12">
        <p class="font-script brand-gradient-text m-0 text-5xl sm:text-6xl">${escapeHtml(t.welcome.scriptGreeting)}</p>
        <h1 class="mx-auto mt-3 max-w-2xl text-2xl font-extrabold leading-tight tracking-tight text-[var(--text-primary)] sm:text-4xl">${escapeHtml(t.welcome.message)}</h1>
        <p class="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">${escapeHtml(t.welcome.subtitle)}</p>
        <div class="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a href="/signup" class="brand-gradient-bg inline-flex min-h-12 items-center justify-center rounded-full px-7 text-base font-semibold text-white no-underline">${escapeHtml(t.welcome.start)}</a>
          <a href="/signin" class="inline-flex min-h-12 items-center justify-center rounded-full border border-[var(--glass-border)] bg-[var(--surface-strong)] px-7 text-base font-semibold text-[var(--text-primary)] no-underline">${escapeHtml(t.welcome.signIn)}</a>
        </div>
        <div class="mt-8 flex flex-wrap items-center justify-center gap-2 border-t border-[var(--glass-border)] pt-6">${pillars}</div>
      </div>
    </div>
    <section aria-labelledby="routine-seo-heading" class="w-full text-start">
      <div class="glass-surface rounded-[var(--radius-card)] px-5 py-7 sm:px-8 sm:py-8">
        <h2 id="routine-seo-heading" class="m-0 text-xl font-extrabold text-[var(--text-primary)] sm:text-2xl">${escapeHtml(t.welcome.seoSection.heading)}</h2>
        <p class="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">${escapeHtml(t.welcome.seoSection.intro)}</p>
        <div class="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div class="rounded-2xl border border-[var(--glass-border)] bg-[var(--surface-subtle)] p-4">
            <h3 class="m-0 text-sm font-extrabold text-[var(--text-primary)]">${escapeHtml(t.welcome.seoSection.features.timeTitle)}</h3>
            <p class="m-0 mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">${escapeHtml(t.welcome.seoSection.features.timeBody)}</p>
          </div>
          <div class="rounded-2xl border border-[var(--glass-border)] bg-[var(--surface-subtle)] p-4">
            <h3 class="m-0 text-sm font-extrabold text-[var(--text-primary)]">${escapeHtml(t.welcome.seoSection.features.goalsTitle)}</h3>
            <p class="m-0 mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">${escapeHtml(t.welcome.seoSection.features.goalsBody)}</p>
          </div>
          <div class="rounded-2xl border border-[var(--glass-border)] bg-[var(--surface-subtle)] p-4">
            <h3 class="m-0 text-sm font-extrabold text-[var(--text-primary)]">${escapeHtml(t.welcome.seoSection.features.streakTitle)}</h3>
            <p class="m-0 mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">${escapeHtml(t.welcome.seoSection.features.streakBody)}</p>
          </div>
        </div>
        <div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--glass-border)] pt-4 text-xs text-[var(--text-muted)]">
          <span>${escapeHtml(t.welcome.seoSection.developerLabel)}</span>
          <div class="flex flex-wrap items-center gap-3 font-semibold text-[var(--color-primary)]">
            <a href="${LINKEDIN_URL}" rel="noopener noreferrer">LinkedIn</a>
            <a href="${GITHUB_URL}" rel="noopener noreferrer">GitHub</a>
          </div>
        </div>
      </div>
    </section>
  </main>
  <footer class="py-5 px-4 text-center text-xs sm:text-sm font-medium text-[var(--text-muted)]">
    <p class="m-0">${escapeHtml(t.footer)}</p>
  </footer>
</div>`;
}

function renderHtml(template, { lang, canonicalPath, outPath }) {
  const t = lang === 'ar' ? arCommon : enCommon;
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const title =
    lang === 'ar'
      ? 'روتين | تنظيم الوقت، روتين يومي ومتابعة الأهداف — مشاريع سجى أبو حسن'
      : 'Routine App | Daily Routine, Time Management & Goal Tracking — Saja Abu Hasan';
  const description =
    lang === 'ar'
      ? 'موقع روتين من مشاريع المهندسة سجى أبو حسن لتنظيم الوقت وبناء روتين يومي متوازن ومتابعة الأهداف عبر 5 ركائز حياتية وسلسلة التزام شهرية.'
      : 'Routine app by Eng. Saja Abu Hasan for intentional time management, daily routine planning, and goal tracking across 5 life pillars.';
  const canonicalUrl = `${SITE_ORIGIN}${canonicalPath === '/' ? '/' : canonicalPath}`;

  const seoHead = [
    `<meta name="description" content="${escapeHtml(description)}" />`,
    `<meta name="robots" content="index, follow" />`,
    `<meta name="author" content="${escapeHtml(lang === 'ar' ? 'سجى أبو حسن' : 'Saja Abu Hasan')}" />`,
    `<link rel="canonical" href="${canonicalUrl}" />`,
    `<link rel="alternate" hreflang="ar" href="${SITE_ORIGIN}/ar" />`,
    `<link rel="alternate" hreflang="en" href="${SITE_ORIGIN}/en" />`,
    `<link rel="alternate" hreflang="x-default" href="${SITE_ORIGIN}/" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:url" content="${canonicalUrl}" />`,
    `<meta property="og:site_name" content="${escapeHtml(lang === 'ar' ? 'روتين | Routine' : 'Routine | روتين')}" />`,
    `<meta property="og:image" content="${SITE_ORIGIN}/logo.webp" />`,
    `<meta property="og:locale" content="${lang === 'ar' ? 'ar_AR' : 'en_US'}" />`,
    `<meta property="og:locale:alternate" content="${lang === 'ar' ? 'en_US' : 'ar_AR'}" />`,
    `<meta name="twitter:card" content="summary" />`,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
    `<meta name="twitter:image" content="${SITE_ORIGIN}/logo.webp" />`,
    `<script type="application/ld+json">${buildJsonLd(lang)}</script>`,
  ].join('\n    ');

  let html = template
    .replace(/<html lang="[^"]*" dir="[^"]*">/, `<html lang="${lang}" dir="${dir}">`)
    .replace(/<title>.*?<\/title>/, `<title>${escapeHtml(title)}</title>`)
    .replace('</head>', `    ${seoHead}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${buildPrerenderedBody(lang, t)}</div>`);

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html, 'utf8');
}

const template = fs.readFileSync(INDEX_PATH, 'utf8');

renderHtml(template, {
  lang: 'ar',
  canonicalPath: '/',
  outPath: INDEX_PATH,
});
renderHtml(template, {
  lang: 'ar',
  canonicalPath: '/ar',
  outPath: path.join(DIST_DIR, 'ar', 'index.html'),
});
renderHtml(template, {
  lang: 'en',
  canonicalPath: '/en',
  outPath: path.join(DIST_DIR, 'en', 'index.html'),
});

console.log('Pre-rendered SEO static HTML for /, /ar, and /en.');

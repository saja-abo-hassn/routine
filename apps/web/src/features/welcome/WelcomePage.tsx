import { ArrowRight, CalendarCheck2, Flame, Layers } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import {
  DEVELOPER_GITHUB,
  DEVELOPER_LINKEDIN,
  SeoHead,
} from '../../components/SeoHead';
import { ThemeSwitcher } from '../../components/ThemeSwitcher';
import { LocalizedFooter } from '../../components/layout/LocalizedFooter';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { ButtonLink } from '../../components/ui/Button';
import { GlassCard } from '../../components/ui/GlassCard';
import { setLanguage } from '../../i18n/index';
import { useUiStore } from '../../stores/uiStore';

const PILLAR_KEYS = ['health', 'work', 'spiritual', 'selfCare', 'culture'] as const;

interface WelcomePageProps {
  forcedLanguage?: 'ar' | 'en';
}

export function WelcomePage({ forcedLanguage }: WelcomePageProps) {
  const { t, i18n } = useTranslation('common');
  const storeLang = useUiStore((state) => state.language);
  const setUiLanguage = useUiStore((state) => state.setLanguage);

  useEffect(() => {
    if (!forcedLanguage) return;
    if (storeLang !== forcedLanguage) {
      setUiLanguage(forcedLanguage);
    } else if (i18n.language !== forcedLanguage) {
      void setLanguage(forcedLanguage);
    }
  }, [forcedLanguage, i18n.language, setUiLanguage, storeLang]);

  const language = forcedLanguage ?? (i18n.language === 'ar' ? 'ar' : storeLang);
  const canonicalPath = forcedLanguage ? `/${forcedLanguage}` : '/';

  const seoTitle =
    language === 'ar'
      ? 'روتين | تنظيم الوقت، روتين يومي ومتابعة الأهداف — مشاريع سجى أبو حسن'
      : 'Routine App | Daily Routine, Time Management & Goal Tracking — Saja Abu Hasan';
  const seoDescription =
    language === 'ar'
      ? 'موقع روتين من مشاريع المهندسة سجى أبو حسن لتنظيم الوقت وبناء روتين يومي متوازن ومتابعة الأهداف عبر 5 ركائز حياتية وسلسلة التزام شهرية.'
      : 'Routine app by Eng. Saja Abu Hasan for intentional time management, daily routine planning, and goal tracking across 5 life pillars.';

  return (
    <div className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden ambient-mesh">
      <SeoHead
        title={seoTitle}
        description={seoDescription}
        canonicalPath={canonicalPath}
        language={language}
      />

      {/* Subtle GPU-composited ambient gradient orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="anim-orb-1 absolute -top-24 -start-20 h-96 w-96 rounded-full opacity-35"
          style={{ background: 'radial-gradient(circle, var(--orb-1) 0%, transparent 68%)' }}
        />
        <div
          className="anim-orb-2 absolute -bottom-24 -end-20 h-[26rem] w-[26rem] rounded-full opacity-30"
          style={{ background: 'radial-gradient(circle, var(--orb-2) 0%, transparent 68%)' }}
        />
      </div>

      {/* Top Bar */}
      <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-4 sm:px-8 sm:py-5">
        <BrandLogo size="md" />
        <div className="flex shrink-0 items-center gap-2">
          <ThemeSwitcher />
          <LanguageSwitcher />
        </div>
      </header>

      {/* Single-Viewport Centered Welcome Canvas + Natural SEO Overview */}
      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center gap-10 px-3 py-5 sm:px-6 sm:py-8">
        <div className="anim-slide-up w-full">
          <GlassCard className="px-4 py-7 text-center sm:px-12 sm:py-12">
            <div className="mb-5 flex justify-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--glass-border)] bg-[var(--color-primary-soft)]/70 px-4 py-1.5 text-xs font-semibold text-[var(--color-primary)]">
                <span
                  className="h-2 w-2 rounded-full bg-[var(--color-accent)]"
                  aria-hidden="true"
                />
                <span>{t('welcome.eyebrow')}</span>
              </span>
            </div>

            {/* Expressive Script Greeting */}
            <div key={`script-${language}`} className="mb-3 flex flex-col items-center">
              <p className="font-script brand-gradient-text m-0 select-none text-5xl sm:text-6xl">
                {t('welcome.scriptGreeting')}
              </p>
              <svg
                className="mt-0.5 h-3 w-32 text-[var(--color-accent)]"
                viewBox="0 0 140 14"
                fill="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    id="helloStrokeGrad"
                    x1="0"
                    y1="0"
                    x2="140"
                    y2="0"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="var(--color-primary)" />
                    <stop offset="55%" stopColor="var(--color-primary-vivid)" />
                    <stop offset="100%" stopColor="var(--color-accent)" />
                  </linearGradient>
                </defs>
                <path
                  d="M4 9 C 38 2, 92 2, 136 8"
                  stroke="url(#helloStrokeGrad)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  opacity="0.85"
                  className="anim-draw-stroke"
                />
              </svg>
            </div>

            <h1
              key={`hero-${language}`}
              className="mx-auto max-w-2xl text-2xl font-extrabold leading-tight tracking-tight text-[var(--text-primary)] sm:text-4xl md:text-[2.5rem]"
            >
              {t('welcome.message')}
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
              {t('welcome.subtitle')}
            </p>

            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <ButtonLink to="/signup" variant="primary" size="lg" className="w-full sm:w-auto">
                <span>{t('welcome.start')}</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </ButtonLink>

              <ButtonLink to="/signin" variant="secondary" size="lg" className="w-full sm:w-auto">
                {t('welcome.signIn')}
              </ButtonLink>
            </div>

            {/* Minimal Pillar Preview Pills */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2 border-t border-[var(--glass-border)] pt-6">
              {PILLAR_KEYS.map((key) => (
                <span
                  key={key}
                  className="rounded-full border border-[var(--glass-border)] bg-[var(--surface-pill)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]"
                >
                  {t(`welcome.pillarsPreview.${key}`)}
                </span>
              ))}
            </div>
          </GlassCard>
        </div>

        {/* Below-the-fold Public Overview for Search Engines & New Visitors */}
        <section
          aria-labelledby="routine-seo-heading"
          className="cv-auto w-full text-start"
        >
          <GlassCard className="px-5 py-7 sm:px-8 sm:py-8">
            <h2
              id="routine-seo-heading"
              className="m-0 text-xl font-extrabold text-[var(--text-primary)] sm:text-2xl"
            >
              {t('welcome.seoSection.heading')}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              {t('welcome.seoSection.intro')}
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--surface-subtle)] p-4">
                <CalendarCheck2
                  className="mb-2 h-5 w-5 text-[var(--color-primary)]"
                  aria-hidden="true"
                />
                <h3 className="m-0 text-sm font-extrabold text-[var(--text-primary)]">
                  {t('welcome.seoSection.features.timeTitle')}
                </h3>
                <p className="m-0 mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                  {t('welcome.seoSection.features.timeBody')}
                </p>
              </div>

              <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--surface-subtle)] p-4">
                <Layers
                  className="mb-2 h-5 w-5 text-[var(--color-primary-vivid)]"
                  aria-hidden="true"
                />
                <h3 className="m-0 text-sm font-extrabold text-[var(--text-primary)]">
                  {t('welcome.seoSection.features.goalsTitle')}
                </h3>
                <p className="m-0 mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                  {t('welcome.seoSection.features.goalsBody')}
                </p>
              </div>

              <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--surface-subtle)] p-4">
                <Flame
                  className="mb-2 h-5 w-5 text-[var(--color-accent)]"
                  aria-hidden="true"
                />
                <h3 className="m-0 text-sm font-extrabold text-[var(--text-primary)]">
                  {t('welcome.seoSection.features.streakTitle')}
                </h3>
                <p className="m-0 mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                  {t('welcome.seoSection.features.streakBody')}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--glass-border)] pt-4 text-xs text-[var(--text-muted)]">
              <span>{t('welcome.seoSection.developerLabel')}</span>
              <div className="flex flex-wrap items-center gap-3 font-semibold text-[var(--color-primary)]">
                <a
                  href={DEVELOPER_LINKEDIN}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="no-underline hover:underline"
                >
                  LinkedIn
                </a>
                <a
                  href={DEVELOPER_GITHUB}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="no-underline hover:underline"
                >
                  GitHub
                </a>
              </div>
            </div>
          </GlassCard>
        </section>
      </main>

      <LocalizedFooter className="relative z-10" />
    </div>
  );
}

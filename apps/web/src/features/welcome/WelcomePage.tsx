import { ArrowRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { LocalizedFooter } from '../../components/layout/LocalizedFooter';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { ButtonLink } from '../../components/ui/Button';
import { GlassCard } from '../../components/ui/GlassCard';
import { useUiStore } from '../../stores/uiStore';

const PILLAR_KEYS = ['health', 'work', 'spiritual', 'selfCare', 'culture'] as const;

export function WelcomePage() {
  const { t, i18n } = useTranslation('common');
  const reduceMotion = useReducedMotion();
  const storeLang = useUiStore((state) => state.language);
  const language = i18n.language === 'ar' ? 'ar' : storeLang;
  const isRtl = language === 'ar';
  const hiddenClip = isRtl ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
  const visibleClip = 'inset(0 0% 0 0%)';

  return (
    <div className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden ambient-mesh">
      {/* Subtle animated gradient orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <motion.div
          {...(reduceMotion
            ? {}
            : { animate: { x: [0, 24, -12, 0], y: [0, -18, 12, 0], scale: [1, 1.06, 0.98, 1] } })}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-24 -start-20 h-96 w-96 rounded-full opacity-35 blur-3xl"
          style={{ background: 'radial-gradient(circle, #6D28D9 0%, transparent 70%)' }}
        />
        <motion.div
          {...(reduceMotion
            ? {}
            : { animate: { x: [0, -20, 16, 0], y: [0, 20, -14, 0], scale: [1, 0.96, 1.05, 1] } })}
          transition={{ duration: 19, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-24 -end-20 h-[26rem] w-[26rem] rounded-full opacity-30 blur-3xl"
          style={{ background: 'radial-gradient(circle, #EC4899 0%, transparent 70%)' }}
        />
      </div>

      {/* Top Bar */}
      <header className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-[1fr_auto_1fr] items-center px-5 py-5 sm:px-8">
        <div aria-hidden="true" />
        <div className="justify-self-center">
          <BrandLogo size="md" />
        </div>
        <div className="justify-self-end">
          <LanguageSwitcher />
        </div>
      </header>

      {/* Single-Viewport Centered Welcome Canvas */}
      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 items-center justify-center px-4 py-6 sm:px-6">
        <motion.div
          className="w-full"
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <GlassCard className="px-6 py-8 text-center sm:px-12 sm:py-10">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: reduceMotion ? 0 : 0.35 }}
              className="mb-3 flex flex-col items-center gap-3"
            >
              <BrandLogo size="xl" />

              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--glass-border)] bg-[var(--color-primary-soft)]/70 px-4 py-1.5 text-xs font-semibold text-[var(--color-primary)]">
                <span
                  className="h-2 w-2 rounded-full bg-[var(--color-accent)]"
                  aria-hidden="true"
                />
                <span>{t('welcome.eyebrow')}</span>
              </span>
            </motion.div>

            {/* Apple "Hello"-Inspired Expressive Script Reveal */}
            <div key={`script-${language}`} className="mb-3 flex flex-col items-center">
              <motion.p
                initial={
                  reduceMotion
                    ? false
                    : { clipPath: hiddenClip, opacity: 0.25, y: 6 }
                }
                animate={{ clipPath: visibleClip, opacity: 1, y: 0 }}
                transition={{
                  duration: reduceMotion ? 0 : 0.48,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="font-script brand-gradient-text m-0 select-none text-5xl sm:text-6xl"
              >
                {t('welcome.scriptGreeting')}
              </motion.p>
              <svg
                className="mt-0.5 h-3 w-32 text-[var(--color-accent)]"
                viewBox="0 0 140 14"
                fill="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="helloStrokeGrad" x1="0" y1="0" x2="140" y2="0" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#5B21B6" />
                    <stop offset="55%" stopColor="#9333EA" />
                    <stop offset="100%" stopColor="#DB2777" />
                  </linearGradient>
                </defs>
                <motion.path
                  d="M4 9 C 38 2, 92 2, 136 8"
                  stroke="url(#helloStrokeGrad)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  initial={reduceMotion ? false : { pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 0.85 }}
                  transition={{
                    delay: reduceMotion ? 0 : 0.14,
                    duration: reduceMotion ? 0 : 0.48,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              </svg>
            </div>

            <motion.h1
              key={`hero-${language}`}
              initial={
                reduceMotion
                  ? false
                  : { clipPath: hiddenClip, opacity: 0.2, x: isRtl ? 10 : -10 }
              }
              animate={{ clipPath: visibleClip, opacity: 1, x: 0 }}
              transition={{
                delay: reduceMotion ? 0 : 0.18,
                duration: reduceMotion ? 0 : 0.52,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mx-auto max-w-2xl text-2xl font-extrabold leading-tight tracking-tight text-[var(--text-primary)] sm:text-4xl md:text-[2.5rem]"
            >
              {t('welcome.message')}
            </motion.h1>

            <motion.p
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduceMotion ? 0 : 0.36, duration: reduceMotion ? 0 : 0.35 }}
              className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[var(--text-muted)] sm:text-base"
            >
              {t('welcome.subtitle')}
            </motion.p>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduceMotion ? 0 : 0.44, duration: reduceMotion ? 0 : 0.35 }}
              className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row"
            >
              <ButtonLink to="/signup" variant="primary" size="lg" className="w-full sm:w-auto">
                <span>{t('welcome.start')}</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </ButtonLink>

              <ButtonLink to="/signin" variant="secondary" size="lg" className="w-full sm:w-auto">
                {t('welcome.signIn')}
              </ButtonLink>
            </motion.div>

            {/* Minimal Pillar Preview Pills */}
            <motion.div
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: reduceMotion ? 0 : 0.52, duration: reduceMotion ? 0 : 0.35 }}
              className="mt-8 flex flex-wrap items-center justify-center gap-2 border-t border-[var(--glass-border)] pt-6"
            >
              {PILLAR_KEYS.map((key) => (
                <span
                  key={key}
                  className="rounded-full border border-[var(--glass-border)] bg-white/70 px-3 py-1 text-xs font-medium text-[var(--text-secondary)]"
                >
                  {t(`welcome.pillarsPreview.${key}`)}
                </span>
              ))}
            </motion.div>
          </GlassCard>
        </motion.div>
      </main>

      <LocalizedFooter className="relative z-10" />
    </div>
  );
}

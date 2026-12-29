import { zodResolver } from '@hookform/resolvers/zod';
import { ForgotPasswordRequestSchema, type ForgotPasswordRequest } from '@routine/shared';
import { useMutation } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Mail } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { forgotPasswordApi } from './authApi';
import { translateApiError, translateFormError } from './authHelpers';
import { AuthLayout } from './AuthLayout';

export function ForgotPasswordPage() {
  const { t } = useTranslation('auth');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordRequest>({
    resolver: zodResolver(ForgotPasswordRequestSchema),
    defaultValues: { email: '' },
  });

  const forgotMutation = useMutation({
    mutationFn: (payload: ForgotPasswordRequest) => forgotPasswordApi(payload),
  });

  const onSubmit = (values: ForgotPasswordRequest) => {
    forgotMutation.mutate(values);
  };

  return (
    <AuthLayout
      badge={t('forgot.badge')}
      title={t('forgot.title')}
      subtitle={t('forgot.subtitle')}
    >
      {forgotMutation.isSuccess ? (
        <div className="flex flex-col gap-5 text-start">
          <div className="flex items-start gap-3 rounded-2xl border border-[var(--color-success)]/25 bg-[var(--color-success-soft)] p-4 text-[var(--color-success)]">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-bold">{t('forgot.sentTitle')}</h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {t('forgot.sentMessage')}
              </p>
            </div>
          </div>

          <ButtonLink to="/signin" variant="secondary" className="w-full">
            {t('forgot.backToSignIn')}
          </ButtonLink>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          {forgotMutation.isError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[var(--color-danger)]/25 bg-[var(--color-danger-soft)] p-3 text-start text-sm text-[var(--color-danger)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{translateApiError(t, forgotMutation.error)}</span>
            </div>
          ) : null}

          <Input
            label={t('fields.email')}
            type="email"
            placeholder={t('fields.emailPlaceholder')}
            autoComplete="email"
            leadingIcon={<Mail className="h-4 w-4" />}
            error={translateFormError(t, errors.email?.message)}
            {...register('email')}
          />

          <Button
            type="submit"
            size="lg"
            isLoading={forgotMutation.isPending}
            className="mt-1 w-full"
          >
            {forgotMutation.isPending ? t('forgot.submitting') : t('forgot.submit')}
          </Button>

          <p className="mt-2 text-center text-sm text-[var(--text-muted)]">
            {t('forgot.remembered')}{' '}
            <Link
              to="/signin"
              className="inline-flex min-h-11 items-center px-1 font-semibold text-[var(--color-primary)] hover:text-[var(--color-accent)]"
            >
              {t('forgot.backToSignIn')}
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}

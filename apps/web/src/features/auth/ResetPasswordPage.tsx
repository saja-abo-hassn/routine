import { zodResolver } from '@hookform/resolvers/zod';
import { ResetPasswordFormSchema, type ResetPasswordFormInput } from '@routine/shared';
import { useMutation } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Lock } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { resetPasswordApi } from './authApi';
import { translateApiError, translateFormError } from './authHelpers';
import { AuthLayout } from './AuthLayout';

export function ResetPasswordPage() {
  const { t } = useTranslation('auth');
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormInput>({
    resolver: zodResolver(ResetPasswordFormSchema),
    defaultValues: {
      token,
      password: '',
      confirmPassword: '',
    },
  });

  const resetMutation = useMutation({
    mutationFn: (payload: Parameters<typeof resetPasswordApi>[0]) => resetPasswordApi(payload),
  });

  const onSubmit = (values: ResetPasswordFormInput) => {
    resetMutation.mutate({
      token: values.token,
      password: values.password,
    });
  };

  if (!token) {
    return (
      <AuthLayout
        badge={t('reset.badge')}
        title={t('reset.missingTokenTitle')}
        subtitle={t('reset.missingTokenMessage')}
      >
        <ButtonLink to="/forgot-password" variant="primary" className="w-full">
          {t('reset.requestNewLink')}
        </ButtonLink>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      badge={t('reset.badge')}
      title={t('reset.title')}
      subtitle={t('reset.subtitle')}
    >
      {resetMutation.isSuccess ? (
        <div className="flex flex-col gap-5 text-start">
          <div className="flex items-start gap-3 rounded-2xl border border-[var(--color-success)]/25 bg-[var(--color-success-soft)] p-4 text-[var(--color-success)]">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-bold">{t('reset.successTitle')}</h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {t('reset.successMessage')}
              </p>
            </div>
          </div>

          <ButtonLink to="/signin" variant="primary" className="w-full">
            {t('reset.proceedToSignIn')}
          </ButtonLink>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <input type="hidden" {...register('token')} />

          {resetMutation.isError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[var(--color-danger)]/25 bg-[var(--color-danger-soft)] p-3 text-start text-sm text-[var(--color-danger)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{translateApiError(t, resetMutation.error)}</span>
            </div>
          ) : null}

          <Input
            label={t('fields.password')}
            type="password"
            placeholder={t('fields.passwordPlaceholder')}
            autoComplete="new-password"
            leadingIcon={<Lock className="h-4 w-4" />}
            showPasswordToggle
            showPasswordLabel={t('fields.showPassword')}
            hidePasswordLabel={t('fields.hidePassword')}
            error={translateFormError(t, errors.password?.message)}
            {...register('password')}
          />

          <Input
            label={t('fields.confirmPassword')}
            type="password"
            placeholder={t('fields.confirmPasswordPlaceholder')}
            autoComplete="new-password"
            leadingIcon={<Lock className="h-4 w-4" />}
            showPasswordToggle
            showPasswordLabel={t('fields.showPassword')}
            hidePasswordLabel={t('fields.hidePassword')}
            error={translateFormError(t, errors.confirmPassword?.message)}
            {...register('confirmPassword')}
          />

          <Button
            type="submit"
            size="lg"
            isLoading={resetMutation.isPending}
            className="mt-1 w-full"
          >
            {resetMutation.isPending ? t('reset.submitting') : t('reset.submit')}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

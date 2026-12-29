import { zodResolver } from '@hookform/resolvers/zod';
import { SignInRequestSchema, type SignInRequest } from '@routine/shared';
import { useMutation } from '@tanstack/react-query';
import { AlertCircle, Lock, Mail } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { signInApi } from './authApi';
import { translateApiError, translateFormError } from './authHelpers';
import { AuthLayout } from './AuthLayout';

export function SignInPage() {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignInRequest>({
    resolver: zodResolver(SignInRequestSchema),
    defaultValues: { email: '', password: '' },
  });

  const signInMutation = useMutation({
    mutationFn: (payload: SignInRequest) => signInApi(payload),
    onSuccess: () => {
      void navigate(from, { replace: true });
    },
  });

  const onSubmit = (values: SignInRequest) => {
    signInMutation.mutate(values);
  };

  return (
    <AuthLayout
      badge={t('signin.badge')}
      title={t('signin.title')}
      subtitle={t('signin.subtitle')}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        {signInMutation.isError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[var(--color-danger)]/25 bg-[var(--color-danger-soft)] p-3 text-start text-sm text-[var(--color-danger)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{translateApiError(t, signInMutation.error)}</span>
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

        <div className="flex flex-col gap-1.5">
          <Input
            label={t('fields.password')}
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
            leadingIcon={<Lock className="h-4 w-4" />}
            showPasswordToggle
            showPasswordLabel={t('fields.showPassword')}
            hidePasswordLabel={t('fields.hidePassword')}
            error={translateFormError(t, errors.password?.message)}
            {...register('password')}
          />
          <div className="text-end">
            <Link
              to="/forgot-password"
              className="inline-flex min-h-11 items-center px-1 text-xs font-semibold text-[var(--color-primary)] hover:text-[var(--color-accent)]"
            >
              {t('signin.forgotLink')}
            </Link>
          </div>
        </div>

        <Button
          type="submit"
          size="lg"
          isLoading={signInMutation.isPending}
          className="mt-1 w-full"
        >
          {signInMutation.isPending ? t('signin.submitting') : t('signin.submit')}
        </Button>

        <p className="mt-2 text-center text-sm text-[var(--text-muted)]">
          {t('signin.noAccount')}{' '}
          <Link
            to="/signup"
            className="inline-flex min-h-11 items-center px-1 font-semibold text-[var(--color-primary)] hover:text-[var(--color-accent)]"
          >
            {t('signin.signUpLink')}
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}

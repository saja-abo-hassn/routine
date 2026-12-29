import { zodResolver } from '@hookform/resolvers/zod';
import { SignUpFormSchema, type SignUpFormInput } from '@routine/shared';
import { useMutation } from '@tanstack/react-query';
import { AlertCircle, Lock, Mail, User } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useUiStore } from '../../stores/uiStore';
import { signUpApi } from './authApi';
import { detectUserTimezone, translateApiError, translateFormError } from './authHelpers';
import { AuthLayout } from './AuthLayout';

export function SignUpPage() {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  const language = useUiStore((state) => state.language);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(SignUpFormSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      preferredLanguage: language,
      timezone: detectUserTimezone(),
    },
  });

  const signUpMutation = useMutation({
    mutationFn: (payload: Parameters<typeof signUpApi>[0]) => signUpApi(payload),
    onSuccess: () => {
      void navigate('/dashboard', { replace: true });
    },
  });

  const onSubmit = (values: SignUpFormInput) => {
    signUpMutation.mutate({
      fullName: values.fullName,
      email: values.email,
      password: values.password,
      preferredLanguage: language,
      timezone: detectUserTimezone(),
    });
  };

  return (
    <AuthLayout
      badge={t('signup.badge')}
      title={t('signup.title')}
      subtitle={t('signup.subtitle')}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        {signUpMutation.isError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[var(--color-danger)]/25 bg-[var(--color-danger-soft)] p-3 text-start text-sm text-[var(--color-danger)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{translateApiError(t, signUpMutation.error)}</span>
          </div>
        ) : null}

        <Input
          label={t('fields.fullName')}
          placeholder={t('fields.fullNamePlaceholder')}
          autoComplete="name"
          leadingIcon={<User className="h-4 w-4" />}
          error={translateFormError(t, errors.fullName?.message)}
          {...register('fullName')}
        />

        <Input
          label={t('fields.email')}
          type="email"
          placeholder={t('fields.emailPlaceholder')}
          autoComplete="email"
          leadingIcon={<Mail className="h-4 w-4" />}
          error={translateFormError(t, errors.email?.message)}
          {...register('email')}
        />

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
          isLoading={signUpMutation.isPending}
          className="mt-2 w-full"
        >
          {signUpMutation.isPending ? t('signup.submitting') : t('signup.submit')}
        </Button>

        <p className="mt-2 text-center text-sm text-[var(--text-muted)]">
          {t('signup.hasAccount')}{' '}
          <Link
            to="/signin"
            className="inline-flex min-h-11 items-center px-1 font-semibold text-[var(--color-primary)] hover:text-[var(--color-accent)]"
          >
            {t('signup.signInLink')}
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}

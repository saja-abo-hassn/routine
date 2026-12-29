import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UsernameSchema, type Language } from '@routine/shared';
import { Check, Link2, Settings, Sparkles, Trash2, Upload } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { GlassCard } from '../../components/ui/GlassCard';
import { Input } from '../../components/ui/Input';
import { PaginationBar } from '../../components/ui/PaginationBar';
import { PillarPageHeader } from '../../components/ui/PillarPageHeader';
import { UserAvatar } from '../../components/ui/UserAvatar';
import { getApiErrorMessage } from '../../lib/apiClient';
import { queryKeys } from '../../lib/queryKeys';
import { useAuthStore } from '../../stores/authStore';
import { useUiStore } from '../../stores/uiStore';
import { socialApi } from '../social/socialApi';

const REACTION_EMOJI: Record<'heart' | 'clap' | 'muscle', string> = {
  heart: '❤️',
  clap: '👏',
  muscle: '💪',
};

const MAX_AVATAR_FILE_BYTES = 5 * 1024 * 1024;
const MAX_AVATAR_DATA_URL_LENGTH = 200_000;

function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size <= 0 || file.size > MAX_AVATAR_FILE_BYTES) {
      reject(new Error('FILE_TOO_LARGE'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('READ_FAILED'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('DECODE_FAILED'));
      img.onload = () => {
        const maxSide = 256;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('CANVAS_UNAVAILABLE'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        for (const quality of [0.82, 0.65, 0.5]) {
          const webp = canvas.toDataURL('image/webp', quality);
          if (webp.startsWith('data:image/webp;base64,') && webp.length <= MAX_AVATAR_DATA_URL_LENGTH) {
            resolve(webp);
            return;
          }
          const jpeg = canvas.toDataURL('image/jpeg', quality);
          if (jpeg.length <= MAX_AVATAR_DATA_URL_LENGTH) {
            resolve(jpeg);
            return;
          }
        }
        reject(new Error('COMPRESSED_TOO_LARGE'));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function SettingsPage() {
  const { t } = useTranslation(['social', 'common']);
  const user = useAuthStore((state) => state.user);
  const setUiLanguage = useUiStore((state) => state.setLanguage);
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [username, setUsername] = useState(user?.username ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [avatarUrl, setAvatarUrl] = useState<string>(user?.avatarUrl ?? '');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [encPage, setEncPage] = useState(1);
  const [dailyWaterTargetMl, setDailyWaterTargetMl] = useState(user?.dailyWaterTargetMl ?? 2500);
  const [preferredLanguage, setPreferredLanguage] = useState<Language>(
    user?.preferredLanguage ?? 'ar',
  );
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null,
  );
  const [usernameStatus, setUsernameStatus] = useState<
    'idle' | 'checking' | 'available' | 'taken' | 'invalid'
  >('idle');

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName);
    setUsername(user.username ?? '');
    setBio(user.bio ?? '');
    setAvatarUrl(user.avatarUrl ?? '');
    setDailyWaterTargetMl(user.dailyWaterTargetMl);
    setPreferredLanguage(user.preferredLanguage);
  }, [user]);

  useEffect(() => {
    const trimmed = username.trim().replace(/^@+/, '').toLowerCase();
    if (!trimmed) {
      setUsernameStatus('idle');
      return;
    }
    if (trimmed === (user?.username ?? '').toLowerCase()) {
      setUsernameStatus('available');
      return;
    }
    const parsed = UsernameSchema.safeParse(trimmed);
    if (!parsed.success) {
      setUsernameStatus('invalid');
      return;
    }
    setUsernameStatus('checking');
    const timer = window.setTimeout(() => {
      void socialApi
        .checkUsernameAvailable(parsed.data)
        .then((res) => {
          setUsernameStatus(res.available ? 'available' : 'taken');
        })
        .catch(() => setUsernameStatus('idle'));
    }, 350);
    return () => window.clearTimeout(timer);
  }, [username, user?.username]);

  const encouragementsQuery = useQuery({
    queryKey: queryKeys.social.receivedEncouragements,
    queryFn: socialApi.listReceivedEncouragements,
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      const normalizedUsername = username.trim().replace(/^@+/, '').toLowerCase();
      return socialApi.updateProfile({
        fullName: fullName.trim(),
        username: normalizedUsername ? normalizedUsername : null,
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim() ? avatarUrl.trim() : null,
        dailyWaterTargetMl: Number(dailyWaterTargetMl),
        preferredLanguage,
      });
    },
    onSuccess: (updatedUser) => {
      setUiLanguage(updatedUser.preferredLanguage);
      setFeedback({ kind: 'success', text: t('social:settings.saved') });
      void queryClient.invalidateQueries({ queryKey: queryKeys.social.friends });
    },
    onError: (err) => {
      const message = getApiErrorMessage(err, t('social:settings.saveError'));
      setFeedback({ kind: 'error', text: message });
    },
  });

  const handleAvatarFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (
      !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) ||
      file.size <= 0 ||
      file.size > MAX_AVATAR_FILE_BYTES
    ) {
      setAvatarError(t('social:settings.avatarError'));
      return;
    }
    try {
      setAvatarError(null);
      const dataUrl = await compressAvatarFile(file);
      setAvatarUrl(dataUrl);
    } catch {
      setAvatarError(t('social:settings.avatarError'));
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setFeedback(null);
    if (usernameStatus === 'invalid') {
      setFeedback({ kind: 'error', text: t('social:settings.usernameHint') });
      return;
    }
    if (usernameStatus === 'taken') {
      setFeedback({ kind: 'error', text: t('social:settings.usernameTaken') });
      return;
    }
    saveMutation.mutate();
  };

  return (
    <div className="flex flex-col gap-6">
      <PillarPageHeader
        icon={<Settings className="h-5 w-5" />}
        title={t('social:settings.title')}
        subtitle={t('social:settings.subtitle')}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Profile Form */}
        <GlassCard className="p-4 sm:p-6 text-start lg:col-span-7">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Avatar Controls */}
            <div className="flex flex-wrap items-center gap-4 border-b border-[var(--glass-border)] pb-4">
              <UserAvatar name={fullName || user?.fullName || 'R'} avatarUrl={avatarUrl || null} size="xl" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <span className="text-sm font-bold text-[var(--text-primary)]">
                  {t('social:settings.avatar')}
                </span>
                <div className="flex flex-wrap gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => void handleAvatarFile(e)}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    <span>{t('social:settings.uploadAvatar')}</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowUrlInput((prev) => !prev)}
                  >
                    <Link2 className="h-4 w-4" aria-hidden="true" />
                    <span>{t('social:settings.avatarUrlToggle')}</span>
                  </Button>
                  {avatarUrl ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setAvatarUrl('')}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      <span>{t('social:settings.removeAvatar')}</span>
                    </Button>
                  ) : null}
                </div>
                {avatarError ? (
                  <p role="alert" className="m-0 text-xs font-medium text-[var(--color-danger)]">
                    {avatarError}
                  </p>
                ) : null}
              </div>
            </div>

            {showUrlInput ? (
              <Input
                label={t('social:settings.avatarUrlLabel')}
                type="url"
                dir="ltr"
                value={avatarUrl.startsWith('data:') ? '' : avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://example.com/photo.jpg"
              />
            ) : null}

            <Input
              label={t('social:settings.fullName')}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              minLength={2}
              maxLength={80}
              required
            />

            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="profile-username"
                  className="text-sm font-semibold text-[var(--text-primary)]"
                >
                  {t('social:settings.username')}
                </label>
                {usernameStatus === 'available' && username.trim() ? (
                  <Badge tone="success">
                    <Check className="h-3 w-3" aria-hidden="true" />
                    <span>{t('social:settings.usernameAvailable')}</span>
                  </Badge>
                ) : usernameStatus === 'taken' ? (
                  <Badge tone="rose">{t('social:settings.usernameTaken')}</Badge>
                ) : usernameStatus === 'invalid' ? (
                  <Badge tone="warning">{t('social:settings.usernameInvalid')}</Badge>
                ) : null}
              </div>
              <div className="relative flex items-center" dir="ltr">
                <span className="pointer-events-none absolute start-3.5 text-sm font-bold text-[var(--text-muted)]">
                  @
                </span>
                <input
                  id="profile-username"
                  type="text"
                  value={username.replace(/^@+/, '')}
                  onChange={(e) => setUsername(e.target.value.toLowerCase())}
                  placeholder="saja.hasan"
                  maxLength={24}
                  autoCapitalize="none"
                  autoCorrect="off"
                  className="min-h-11 w-full rounded-xl border border-[var(--glass-border)] bg-[var(--surface-input)] ps-8 pe-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--color-primary-vivid)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-vivid)]/20"
                />
              </div>
              <p className="m-0 text-xs text-[var(--text-muted)]">
                {t('social:settings.usernameHint')}
              </p>
            </div>

            <label className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  {t('social:settings.bio')}
                </span>
                <span className="text-xs text-[var(--text-muted)] tabular-nums">
                  {bio.length}/240
                </span>
              </div>
              <textarea
                rows={3}
                maxLength={240}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder={t('social:settings.bioPlaceholder')}
                className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--surface-input)] p-3 text-sm text-[var(--text-primary)] focus:border-[var(--color-primary-vivid)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-vivid)]/20"
              />
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label={t('social:settings.waterTarget')}
                type="number"
                min={500}
                max={8000}
                step={50}
                value={dailyWaterTargetMl}
                onChange={(e) => setDailyWaterTargetMl(Number(e.target.value))}
              />
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  {t('social:settings.language')}
                </span>
                <select
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value as Language)}
                  className="min-h-11 w-full rounded-xl border border-[var(--glass-border)] bg-[var(--surface-input)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--color-primary-vivid)] focus:outline-none"
                >
                  <option value="ar">العربية</option>
                  <option value="en">English</option>
                </select>
              </label>
            </div>

            {feedback ? (
              <p
                role={feedback.kind === 'error' ? 'alert' : 'status'}
                className={`m-0 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                  feedback.kind === 'success'
                    ? 'bg-[var(--color-success-soft)] text-[var(--color-success)]'
                    : 'bg-[var(--color-danger-soft)] text-[var(--color-danger)]'
                }`}
              >
                {feedback.text}
              </p>
            ) : null}

            <Button type="submit" isLoading={saveMutation.isPending} className="self-start">
              {t('social:settings.save')}
            </Button>
          </form>
        </GlassCard>

        {/* Preview + Received Encouragements */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          <GlassCard className="p-4 sm:p-5 text-start">
            <p className="m-0 mb-3 text-xs font-bold text-[var(--text-muted)]">
              {t('social:settings.preview')}
            </p>
            <div className="flex items-center gap-3.5">
              <UserAvatar name={fullName || 'R'} avatarUrl={avatarUrl || null} size="lg" />
              <div className="min-w-0">
                <h2 className="m-0 truncate text-base font-extrabold text-[var(--text-primary)]">
                  {fullName || user?.fullName}
                </h2>
                <p className="m-0 text-xs font-semibold text-[var(--color-primary)]" dir="ltr">
                  {username.trim()
                    ? `@${username.trim().replace(/^@+/, '').toLowerCase()}`
                    : t('social:settings.usernameUnset')}
                </p>
                {bio.trim() ? (
                  <p className="m-0 mt-1.5 break-words text-xs leading-relaxed text-[var(--text-secondary)]">
                    {bio.trim()}
                  </p>
                ) : null}
              </div>
            </div>
          </GlassCard>

          <GlassCard className="p-4 sm:p-5 text-start">
            <h2 className="m-0 mb-3 flex items-center gap-2 text-base font-extrabold text-[var(--text-primary)]">
              <Sparkles className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
              <span>{t('social:settings.encouragementsTitle')}</span>
            </h2>
            {!encouragementsQuery.data || encouragementsQuery.data.length === 0 ? (
              <EmptyState
                icon={<Sparkles className="h-5 w-5" />}
                message={t('social:settings.encouragementsEmpty')}
              />
            ) : (
              <>
                <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                  {encouragementsQuery.data
                    .slice((encPage - 1) * 12, encPage * 12)
                    .map((enc) => (
                      <li
                        key={enc.id}
                        className="flex items-start gap-2.5 rounded-2xl border border-[var(--glass-border)] bg-[var(--surface-card)] p-3"
                      >
                        <UserAvatar
                          name={enc.sender.fullName}
                          avatarUrl={enc.sender.avatarUrl}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="truncate text-xs font-extrabold text-[var(--text-primary)]">
                              {enc.sender.fullName}
                            </span>
                            <span className="text-base" aria-label={enc.reaction}>
                              {REACTION_EMOJI[enc.reaction]}
                            </span>
                          </div>
                          {enc.message ? (
                            <p className="m-0 mt-1 break-words text-xs text-[var(--text-secondary)]">
                              {enc.message}
                            </p>
                          ) : null}
                          <span className="mt-1 block text-[11px] text-[var(--text-muted)] tabular-nums">
                            {enc.dateKey}
                          </span>
                        </div>
                      </li>
                    ))}
                </ul>
                <PaginationBar
                  page={encPage}
                  totalItems={encouragementsQuery.data.length}
                  pageSize={12}
                  onPageChange={setEncPage}
                />
              </>
            )}
          </GlassCard>
        </div>
      </div>
    </div>
  );
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { socialApi, type NotificationDto } from '../features/social/socialApi';
import { queryKeys } from '../lib/queryKeys';
import { useAuthStore } from '../stores/authStore';
import { UserAvatar } from './ui/UserAvatar';

const REACTION_EMOJI: Record<'heart' | 'clap' | 'muscle', string> = {
  heart: '❤️',
  clap: '👏',
  muscle: '💪',
};

export function NotificationBell() {
  const { t } = useTranslation(['social', 'common']);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const authStatus = useAuthStore((state) => state.status);

  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const notificationsQuery = useQuery({
    queryKey: queryKeys.social.notifications,
    queryFn: socialApi.listNotifications,
    enabled: authStatus === 'authenticated',
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => socialApi.markNotificationRead(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.social.notifications });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: socialApi.markAllNotificationsRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.social.notifications });
    },
  });

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;
  const items = notificationsQuery.data?.notifications ?? [];

  const formatText = (item: NotificationDto) => {
    const name = item.actor.fullName;
    if (item.type === 'friend_request') {
      return t('social:notifications.friendRequest', { name });
    }
    if (item.type === 'friend_accepted') {
      return t('social:notifications.friendAccepted', { name });
    }
    const emoji = item.reaction ? REACTION_EMOJI[item.reaction] : '❤️';
    return t('social:notifications.encouragement', { name, reaction: emoji });
  };

  const handleSelect = (item: NotificationDto) => {
    if (!item.isRead) {
      markReadMutation.mutate(item.id);
    }
    setOpen(false);
    if (item.type === 'encouragement') {
      void navigate('/settings');
    } else {
      void navigate('/friends');
    }
  };

  return (
    <div ref={containerRef} className="relative inline-flex shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('common:controls.notifications')}
        className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--glass-border)] bg-[var(--surface-pill)] text-[var(--text-primary)] shadow-sm backdrop-blur-md transition-all duration-150 hover:border-[var(--color-primary-vivid)]/45 hover:bg-[var(--surface-hover)] cursor-pointer"
      >
        <Bell className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
        {unreadCount > 0 ? (
          <span
            data-testid="notification-badge"
            className="absolute -top-0.5 -end-0.5 inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-[var(--color-accent)] px-1 text-[10px] font-extrabold text-white tabular-nums shadow-sm"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="menu"
          aria-label={t('social:notifications.title')}
          className="glass-surface-strong fixed inset-x-3 top-[4.5rem] z-50 max-h-[70svh] overflow-y-auto rounded-2xl p-3 shadow-xl sm:absolute sm:inset-x-auto sm:end-0 sm:top-[calc(100%+0.5rem)] sm:w-80"
        >
          <div className="mb-2 flex items-center justify-between gap-2 border-b border-[var(--glass-border)] pb-2">
            <h2 className="m-0 text-sm font-extrabold text-[var(--text-primary)]">
              {t('social:notifications.title')}
            </h2>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={() => markAllMutation.mutate()}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg border-0 bg-transparent px-2 text-xs font-bold text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('social:notifications.markAllRead')}</span>
              </button>
            ) : null}
          </div>

          {items.length === 0 ? (
            <p className="m-0 py-6 text-center text-xs text-[var(--text-muted)]">
              {t('social:notifications.empty')}
            </p>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleSelect(item)}
                    className={`flex w-full items-start gap-2.5 rounded-xl border-0 p-2.5 text-start transition-colors cursor-pointer ${
                      item.isRead
                        ? 'bg-transparent hover:bg-[var(--surface-subtle)]'
                        : 'bg-[var(--color-primary-soft)]/70 hover:bg-[var(--color-primary-soft)]'
                    }`}
                  >
                    <UserAvatar
                      name={item.actor.fullName}
                      avatarUrl={item.actor.avatarUrl}
                      size="sm"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-xs font-semibold text-[var(--text-primary)]">
                        {formatText(item)}
                      </span>
                      {item.messagePreview ? (
                        <span className="mt-0.5 block break-words text-[11px] text-[var(--text-secondary)]">
                          “{item.messagePreview}”
                        </span>
                      ) : null}
                      {item.dateKey ? (
                        <span className="mt-0.5 block text-[10px] text-[var(--text-muted)] tabular-nums">
                          {item.dateKey}
                        </span>
                      ) : null}
                    </span>
                    {!item.isRead ? (
                      <span
                        className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[var(--color-accent)]"
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}

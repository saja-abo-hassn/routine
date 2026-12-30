import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isSharePolicyComplete } from '@routine/shared';
import {
  Ban,
  Check,
  Eye,
  Lock,
  Search,
  Share2,
  ShieldOff,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../../components/ui/Badge';
import { Button, ButtonLink } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { GlassCard } from '../../components/ui/GlassCard';
import { PillarPageHeader } from '../../components/ui/PillarPageHeader';
import { UserAvatar } from '../../components/ui/UserAvatar';
import { queryKeys } from '../../lib/queryKeys';
import { SharePolicyModal } from './SharePolicyModal';
import { socialApi, type FriendItemDto } from './socialApi';

type FriendsTab = 'friends' | 'search' | 'requests' | 'blocked';

export function FriendsPage() {
  const { t } = useTranslation('social');
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<FriendsTab>('friends');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [sharingFriend, setSharingFriend] = useState<FriendItemDto | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim().replace(/^@+/, ''));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const friendsQuery = useQuery({
    queryKey: queryKeys.social.friends,
    queryFn: socialApi.listFriends,
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const searchQuery = useQuery({
    queryKey: queryKeys.social.search(debouncedQuery),
    queryFn: () => socialApi.searchUsers(debouncedQuery),
    enabled: activeTab === 'search' && debouncedQuery.length >= 2,
  });

  const invalidateSocial = () => {
    void queryClient.invalidateQueries({ queryKey: ['social'] });
  };

  const sendRequestMutation = useMutation({
    mutationFn: (targetUserId: string) => socialApi.sendFriendRequest({ targetUserId }),
    onSuccess: invalidateSocial,
  });

  const respondMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'accept' | 'reject' }) =>
      socialApi.respondFriendRequest(id, action),
    onSuccess: invalidateSocial,
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => socialApi.removeFriendship(id),
    onSuccess: invalidateSocial,
  });

  const blockMutation = useMutation({
    mutationFn: (targetUserId: string) => socialApi.blockUser(targetUserId),
    onSuccess: invalidateSocial,
  });

  const unblockMutation = useMutation({
    mutationFn: (targetUserId: string) => socialApi.unblockUser(targetUserId),
    onSuccess: invalidateSocial,
  });

  const stopSharingMutation = useMutation({
    mutationFn: (friendId: string) =>
      socialApi.upsertSharePolicy(friendId, {
        enabled: false,
        shareRoutine: false,
        goalsScope: 'none',
        allowedPillars: [],
        allowedGoalIds: [],
        dayMode: 'none',
        allowedWeekdays: [],
        allowedDates: [],
      }),
    onSuccess: invalidateSocial,
  });

  const overview = friendsQuery.data;
  const incomingCount = overview?.incomingRequests.length ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <PillarPageHeader
        icon={<Users className="h-5 w-5" />}
        title={t('friends.title')}
        subtitle={t('friends.subtitle')}
      />

      {/* Privacy Notice Banner */}
      <GlassCard className="flex items-start gap-3 p-4 text-start border-[var(--color-primary)]/20">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
          <Lock className="h-4 w-4" aria-hidden="true" />
        </span>
        <p className="m-0 self-center text-xs sm:text-sm font-semibold text-[var(--text-secondary)]">
          {t('friends.privacyBanner')}
        </p>
      </GlassCard>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist">
        {(
          [
            ['friends', overview?.friends.length ?? 0],
            ['search', null],
            ['requests', incomingCount],
            ['blocked', overview?.blockedUsers.length ?? 0],
          ] as const
        ).map(([key, badgeCount]) => {
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(key)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                isActive
                  ? 'brand-gradient-bg border border-transparent text-white shadow-sm'
                  : 'border border-[var(--glass-border)] bg-[var(--surface-pill)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]'
              }`}
            >
              <span>{t(`friends.tabs.${key}`)}</span>
              {badgeCount !== null && badgeCount > 0 ? (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] tabular-nums ${
                    isActive
                      ? 'bg-black/15 text-white'
                      : 'bg-[var(--color-accent)] text-white'
                  }`}
                >
                  {badgeCount}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Friends List */}
      {activeTab === 'friends' ? (
        !overview || overview.friends.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            message={t('friends.friendsEmpty')}
            action={
              <Button size="sm" onClick={() => setActiveTab('search')}>
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>{t('friends.tabs.search')}</span>
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {overview.friends.map((friend) => (
              <GlassCard key={friend.friendshipId} className="flex flex-col justify-between gap-4 p-4 sm:p-5 text-start">
                <div className="flex items-start gap-3">
                  <UserAvatar
                    name={friend.user.fullName}
                    avatarUrl={friend.user.avatarUrl}
                    size="lg"
                  />
                  <div className="min-w-0 flex-1">
                    <h2 className="m-0 truncate text-base font-extrabold text-[var(--text-primary)]">
                      {friend.user.fullName}
                    </h2>
                    {friend.user.username ? (
                      <p className="m-0 text-xs font-semibold text-[var(--color-primary)]" dir="ltr">
                        @{friend.user.username}
                      </p>
                    ) : null}
                    {friend.user.bio ? (
                      <p className="m-0 mt-1 break-words text-xs text-[var(--text-secondary)]">
                        {friend.user.bio}
                      </p>
                    ) : null}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {!friend.mySharePolicy.enabled ? (
                        <Badge tone="neutral">{t('friends.sharingOff')}</Badge>
                      ) : isSharePolicyComplete(friend.mySharePolicy) ? (
                        <Badge tone="success">{t('friends.sharingActive')}</Badge>
                      ) : (
                        <Badge tone="warning">{t('friends.sharingIncomplete')}</Badge>
                      )}
                      {friend.theyShareWithMe ? (
                        <Badge tone="violet">{t('friends.friendSharesWithYou')}</Badge>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-[var(--glass-border)] pt-3">
                  <ButtonLink to={`/friends/${friend.user.id}`} size="sm" variant="primary">
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    <span>{t('friends.viewProfile')}</span>
                  </ButtonLink>
                  <Button size="sm" variant="secondary" onClick={() => setSharingFriend(friend)}>
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                    <span>{t('friends.shareSettings')}</span>
                  </Button>
                  {friend.mySharePolicy.enabled ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => stopSharingMutation.mutate(friend.user.id)}
                    >
                      <ShieldOff className="h-4 w-4" aria-hidden="true" />
                      <span>{t('friends.stopSharing')}</span>
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => removeMutation.mutate(friend.friendshipId)}
                  >
                    <UserMinus className="h-4 w-4" aria-hidden="true" />
                    <span>{t('friends.remove')}</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-[var(--color-danger)]"
                    onClick={() => blockMutation.mutate(friend.user.id)}
                  >
                    <Ban className="h-4 w-4" aria-hidden="true" />
                    <span>{t('friends.block')}</span>
                  </Button>
                </div>
              </GlassCard>
            ))}
          </div>
        )
      ) : null}

      {/* Tab 2: Search by Username */}
      {activeTab === 'search' ? (
        <GlassCard className="flex flex-col gap-4 p-4 sm:p-5 text-start">
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute start-3.5 h-4 w-4 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('friends.searchPlaceholder')}
              aria-label={t('friends.searchPlaceholder')}
              className="min-h-11 w-full rounded-xl border border-[var(--glass-border)] bg-[var(--surface-input)] ps-10 pe-12 text-sm text-[var(--text-primary)] focus:border-[var(--color-primary-vivid)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-vivid)]/20"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Clear"
                className="absolute end-1 inline-flex h-11 w-11 items-center justify-center rounded-xl border-0 bg-transparent text-[var(--text-muted)] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {debouncedQuery.length < 2 ? (
            <p className="m-0 text-xs text-[var(--text-muted)]">{t('friends.searchHint')}</p>
          ) : searchQuery.data && searchQuery.data.length === 0 ? (
            <EmptyState icon={<Search className="h-5 w-5" />} message={t('friends.searchEmpty')} />
          ) : (
            <div className="flex flex-col gap-2.5">
              {(searchQuery.data ?? []).map((result) => (
                <div
                  key={result.user.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--glass-border)] bg-[var(--surface-card)] p-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <UserAvatar
                      name={result.user.fullName}
                      avatarUrl={result.user.avatarUrl}
                      size="md"
                    />
                    <div className="min-w-0">
                      <p className="m-0 truncate text-sm font-extrabold text-[var(--text-primary)]">
                        {result.user.fullName}
                      </p>
                      <p className="m-0 text-xs font-semibold text-[var(--color-primary)]" dir="ltr">
                        @{result.user.username}
                      </p>
                    </div>
                  </div>

                  {result.relationshipStatus === 'none' ? (
                    <Button
                      size="sm"
                      isLoading={sendRequestMutation.isPending}
                      onClick={() => sendRequestMutation.mutate(result.user.id)}
                    >
                      <UserPlus className="h-4 w-4" aria-hidden="true" />
                      <span>{t('friends.sendRequest')}</span>
                    </Button>
                  ) : result.relationshipStatus === 'pending_sent' ? (
                    <Badge tone="warning">{t('friends.requestSent')}</Badge>
                  ) : result.relationshipStatus === 'pending_received' && result.friendshipId ? (
                    <Button
                      size="sm"
                      onClick={() =>
                        respondMutation.mutate({ id: result.friendshipId!, action: 'accept' })
                      }
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>{t('friends.accept')}</span>
                    </Button>
                  ) : (
                    <Badge tone="success">{t('friends.alreadyFriend')}</Badge>
                  )}
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      ) : null}

      {/* Tab 3: Requests */}
      {activeTab === 'requests' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <GlassCard className="p-4 sm:p-5 text-start">
            <h2 className="m-0 mb-3 text-base font-extrabold text-[var(--text-primary)]">
              {t('friends.incomingTitle')}
            </h2>
            {!overview || overview.incomingRequests.length === 0 ? (
              <EmptyState icon={<Users className="h-5 w-5" />} message={t('friends.requestsEmpty')} />
            ) : (
              <div className="flex flex-col gap-2.5">
                {overview.incomingRequests.map((req) => (
                  <div
                    key={req.friendshipId}
                    className="flex flex-col gap-3 rounded-2xl border border-[var(--glass-border)] bg-[var(--surface-card)] p-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <UserAvatar name={req.user.fullName} avatarUrl={req.user.avatarUrl} size="md" />
                      <div className="min-w-0">
                        <p className="m-0 truncate text-sm font-extrabold text-[var(--text-primary)]">
                          {req.user.fullName}
                        </p>
                        {req.user.username ? (
                          <p className="m-0 text-xs text-[var(--color-primary)]" dir="ltr">
                            @{req.user.username}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        onClick={() =>
                          respondMutation.mutate({ id: req.friendshipId, action: 'accept' })
                        }
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>{t('friends.accept')}</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          respondMutation.mutate({ id: req.friendshipId, action: 'reject' })
                        }
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                        <span>{t('friends.reject')}</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-[var(--color-danger)]"
                        onClick={() => blockMutation.mutate(req.user.id)}
                      >
                        <Ban className="h-4 w-4" aria-hidden="true" />
                        <span>{t('friends.block')}</span>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>

          <GlassCard className="p-4 sm:p-5 text-start">
            <h2 className="m-0 mb-3 text-base font-extrabold text-[var(--text-primary)]">
              {t('friends.outgoingTitle')}
            </h2>
            {!overview || overview.outgoingRequests.length === 0 ? (
              <EmptyState icon={<Users className="h-5 w-5" />} message={t('friends.requestsEmpty')} />
            ) : (
              <div className="flex flex-col gap-2.5">
                {overview.outgoingRequests.map((req) => (
                  <div
                    key={req.friendshipId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--glass-border)] bg-[var(--surface-card)] p-3.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <UserAvatar name={req.user.fullName} avatarUrl={req.user.avatarUrl} size="sm" />
                      <div className="min-w-0">
                        <p className="m-0 truncate text-sm font-bold text-[var(--text-primary)]">
                          {req.user.fullName}
                        </p>
                        {req.user.username ? (
                          <p className="m-0 text-xs text-[var(--text-muted)]" dir="ltr">
                            @{req.user.username}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => removeMutation.mutate(req.friendshipId)}
                    >
                      {t('friends.cancelRequest')}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </div>
      ) : null}

      {/* Tab 4: Blocked */}
      {activeTab === 'blocked' ? (
        !overview || overview.blockedUsers.length === 0 ? (
          <EmptyState icon={<Ban className="h-5 w-5" />} message={t('friends.blockedEmpty')} />
        ) : (
          <div className="flex flex-col gap-2.5">
            {overview.blockedUsers.map((item) => (
              <GlassCard
                key={item.friendshipId}
                className="flex flex-wrap items-center justify-between gap-3 p-4 text-start"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <UserAvatar name={item.user.fullName} avatarUrl={item.user.avatarUrl} size="md" />
                  <div className="min-w-0">
                    <p className="m-0 truncate text-sm font-extrabold text-[var(--text-primary)]">
                      {item.user.fullName}
                    </p>
                    {item.user.username ? (
                      <p className="m-0 text-xs text-[var(--text-muted)]" dir="ltr">
                        @{item.user.username}
                      </p>
                    ) : null}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => unblockMutation.mutate(item.user.id)}
                >
                  {t('friends.unblock')}
                </Button>
              </GlassCard>
            ))}
          </div>
        )
      ) : null}

      <SharePolicyModal friend={sharingFriend} onClose={() => setSharingFriend(null)} />
    </div>
  );
}

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n, setLanguage } from '../../i18n/index';
import { useAuthStore } from '../../stores/authStore';
import { SettingsPage } from '../settings/SettingsPage';
import { FriendProfilePage } from './FriendProfilePage';
import { FriendsPage } from './FriendsPage';
import { socialApi } from './socialApi';

function renderWithRouter(ui: React.ReactElement, initialEntry = '/') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/" element={ui} />
            <Route path="/friends/:friendId" element={ui} />
            <Route path="/friends" element={ui} />
          </Routes>
        </MemoryRouter>
      </I18nextProvider>
    </QueryClientProvider>,
  );
}

describe('Settings, Friends & Friend Profile UI', () => {
  beforeEach(async () => {
    vi.restoreAllMocks();
    await setLanguage('en');
    useAuthStore.setState({
      status: 'authenticated',
      accessToken: 'tok',
      user: {
        id: 'u1',
        fullName: 'Saja Hasan',
        email: 'saja@test.com',
        username: 'saja.hasan',
        bio: 'Daily planning',
        avatarUrl: null,
        preferredLanguage: 'en',
        timezone: 'UTC',
        dailyWaterTargetMl: 2500,
        createdAt: new Date().toISOString(),
        lastLoginAt: null,
      },
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('saves profile updates on SettingsPage', async () => {
    const user = userEvent.setup();
    vi.spyOn(socialApi, 'listReceivedEncouragements').mockResolvedValue([]);
    vi.spyOn(socialApi, 'checkUsernameAvailable').mockResolvedValue({
      available: true,
      normalized: 'saja_new',
    });
    const updateSpy = vi.spyOn(socialApi, 'updateProfile').mockResolvedValue({
      ...useAuthStore.getState().user!,
      username: 'saja_new',
      bio: 'Updated bio',
    });

    renderWithRouter(<SettingsPage />);
    const bioInput = screen.getByPlaceholderText('Share a brief note about your routine or goals...');
    await user.clear(bioInput);
    await user.type(bioInput, 'Updated bio');
    await user.click(screen.getByRole('button', { name: 'Save Profile' }));

    await waitFor(() => expect(updateSpy).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('Your profile has been saved.')).toBeInTheDocument();
  });

  it('searches by username, sends friend request, and opens SharePolicyModal', async () => {
    const user = userEvent.setup();
    vi.spyOn(socialApi, 'listFriends').mockResolvedValue({
      friends: [
        {
          friendshipId: 'f1',
          user: {
            id: 'u2',
            fullName: 'Noor Ali',
            username: 'noor_ali',
            bio: 'Focus',
            avatarUrl: null,
          },
          acceptedAt: new Date().toISOString(),
          mySharePolicy: {
            enabled: false,
            shareRoutine: false,
            goalsScope: 'none',
            allowedPillars: [],
            allowedGoalIds: [],
            dayMode: 'none',
            allowedWeekdays: [],
            allowedDates: [],
            updatedAt: null,
          },
          theyShareWithMe: true,
        },
      ],
      incomingRequests: [],
      outgoingRequests: [],
      blockedUsers: [],
    });
    vi.spyOn(socialApi, 'getShareTargets').mockResolvedValue([]);
    vi.spyOn(socialApi, 'searchUsers').mockResolvedValue([
      {
        user: {
          id: 'u3',
          fullName: 'Lina Omar',
          username: 'lina.omar',
          bio: '',
          avatarUrl: null,
        },
        relationshipStatus: 'none',
        friendshipId: null,
      },
    ]);
    const sendSpy = vi.spyOn(socialApi, 'sendFriendRequest').mockResolvedValue({
      friendshipId: 'f2',
      status: 'pending',
    });

    renderWithRouter(<FriendsPage />, '/friends');
    expect(await screen.findByText('Noor Ali')).toBeInTheDocument();

    // Open sharing modal
    await user.click(screen.getByRole('button', { name: 'Sharing Settings' }));
    expect(await screen.findByText('Sharing with Noor Ali')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    // Search & send friend request
    await user.click(screen.getByRole('tab', { name: /Find by Username/i }));
    await user.type(screen.getByRole('searchbox'), 'lina');
    expect(await screen.findByText('Lina Omar')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Send Request' }));
    await waitFor(() => expect(sendSpy).toHaveBeenCalledWith({ targetUserId: 'u3' }));
  });

  it('displays read-only friend progress and sends encouragement reaction + message', async () => {
    const user = userEvent.setup();
    vi.spyOn(socialApi, 'getSharedDays').mockResolvedValue({
      owner: {
        id: 'u2',
        fullName: 'Noor Ali',
        username: 'noor_ali',
        bio: 'Consistent daily steps',
        avatarUrl: null,
      },
      monthKey: '2026-12',
      allowedDates: ['2026-12-28'],
      defaultDateKey: '2026-12-28',
      shareSummary: {
        shareRoutine: true,
        goalsScope: 'all',
        dayMode: 'dates',
        allowedWeekdays: [],
      },
    });
    vi.spyOn(socialApi, 'getSharedDayView').mockResolvedValue({
      owner: {
        id: 'u2',
        fullName: 'Noor Ali',
        username: 'noor_ali',
        bio: 'Consistent daily steps',
        avatarUrl: null,
      },
      dateKey: '2026-12-28',
      readOnly: true,
      summary: {
        completedCount: 1,
        incompleteCount: 1,
        totalCount: 2,
        completionPercent: 50,
      },
      items: [
        {
          id: 'b1',
          title: 'Morning Reading',
          startTime: '08:00',
          endTime: '08:30',
          linkedPillar: 'culture',
          linkedAction: 'reading',
          isCompleted: true,
        },
        {
          id: 'b2',
          title: 'Evening Walk',
          startTime: '18:00',
          endTime: '18:30',
          linkedPillar: 'health',
          linkedAction: 'workout',
          isCompleted: false,
        },
      ],
      encouragements: [],
    });
    const encSpy = vi.spyOn(socialApi, 'sendEncouragement').mockResolvedValue({
      id: 'e1',
      ownerId: 'u2',
      sender: {
        id: 'u1',
        fullName: 'Saja Hasan',
        username: 'saja.hasan',
        bio: '',
        avatarUrl: null,
      },
      dateKey: '2026-12-28',
      reaction: 'muscle',
      message: 'Keep going!',
      createdAt: new Date().toISOString(),
    });

    renderWithRouter(<FriendProfilePage />, '/friends/u2');
    expect(await screen.findByText('Morning Reading')).toBeInTheDocument();
    expect(screen.getByText('Evening Walk')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50');
    expect(screen.getByText('Read-Only')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '💪' }));
    await user.type(
      screen.getByPlaceholderText('Write a short encouraging note (optional)...'),
      'Keep going!',
    );
    await user.click(screen.getByRole('button', { name: 'Send Encouragement' }));
    await waitFor(() =>
      expect(encSpy).toHaveBeenCalledWith('u2', {
        dateKey: '2026-12-28',
        reaction: 'muscle',
        message: 'Keep going!',
      }),
    );
  });
});

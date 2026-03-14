/* Purpose: Document the player profile page for registered, guest, and recovery states. */
import type { Meta, StoryObj } from '@storybook/react';
import { ProfilePage } from './ProfilePage';

const meta = {
  component: ProfilePage,
  title: 'Profile/ProfilePage'
} satisfies Meta<typeof ProfilePage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const RegisteredSnapshot: Story = {
  args: {
    loadSummary: async () => ({
      autoRefreshEnabled: false,
      eloRating: 1450,
      kind: 'summary',
      losses: 3,
      playerType: 'registered_user',
      recentGames: [
        {
          gameId: 'game-1',
          opponentLabel: 'Rival Club',
          outcome: 'win',
          playedAt: '2026-03-14T12:00:00.000Z'
        }
      ],
      snapshotCapturedAt: '2026-03-14T12:15:00.000Z',
      wins: 8
    }),
    sessionContext: {
      playerType: 'registered_user',
      sessionId: 'story-session'
    }
  }
};

export const GuestSnapshot: Story = {
  args: {
    loadSummary: async () => ({
      autoRefreshEnabled: false,
      eloRating: 1000,
      kind: 'summary',
      losses: 0,
      playerType: 'guest_user',
      recentGames: [],
      snapshotCapturedAt: '2026-03-14T12:15:00.000Z',
      wins: 0
    }),
    sessionContext: {
      guestSessionId: 'guest-story',
      playerType: 'guest_user'
    }
  }
};

export const RecoveryState: Story = {
  args: {
    loadSummary: async () => ({
      errorCode: 'PROFILE_ACCESS_DENIED_SESSION_INVALID',
      kind: 'access_denied',
      message: 'Your registered session is invalid or expired. Please log in again to view your profile.',
      recoveryAction: 'relogin'
    }),
    sessionContext: {
      playerType: 'registered_user',
      sessionId: 'expired-story'
    }
  }
};

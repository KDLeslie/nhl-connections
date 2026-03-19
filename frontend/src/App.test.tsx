/* Purpose: Verify the runnable frontend app wires guest and registered session context into the profile shell. */
import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('./components/RegisterPage/RegisterPage', () => ({
  RegisterPage() {
    return <h1>Create Optional Account</h1>;
  }
}));

vi.mock('./pages/guest/GuestEntryPage', () => ({
  GuestEntryPage({
    initialMode,
    onSessionActivated,
    onSessionCleared
  }: {
    initialMode?: string;
    onSessionActivated?: (session: { guestSessionId: string; playerType: 'guest_user' }) => void;
    onSessionCleared?: () => void;
  }) {
    return (
      <section>
        <h1>Play as Guest</h1>
        <p data-testid="guest-initial-mode">{initialMode ?? 'ranked'}</p>
        <button
          onClick={() => {
            onSessionActivated?.({
              guestSessionId: 'guest-1',
              playerType: 'guest_user'
            });
          }}
          type="button"
        >
          Activate Guest
        </button>
        <button
          onClick={() => {
            onSessionCleared?.();
          }}
          type="button"
        >
          Clear Guest
        </button>
      </section>
    );
  }
}));

vi.mock('./pages/PrivateLobbyInvitePage', () => ({
  PrivateLobbyInvitePage({
    inviteCode,
    sessionContext
  }: {
    inviteCode: string;
    sessionContext?:
      | {
          guestSessionId: string;
          playerType: 'guest_user';
        }
      | {
          playerType: 'registered_user';
          sessionId: string;
        }
      | null;
  }) {
    return (
      <section>
        <h1>Private Lobby Invite</h1>
        <p data-testid="private-lobby-invite-code">{inviteCode}</p>
        <p data-testid="private-lobby-invite-context">
          {sessionContext ? JSON.stringify(sessionContext) : 'none'}
        </p>
      </section>
    );
  }
}));

vi.mock('./pages/auth/LoginPage', () => ({
  LoginPage({
    onSessionActivated,
    onSessionCleared
  }: {
    onSessionActivated?: (session: {
      accountId: string;
      playerType: 'registered_user';
      sessionId: string;
    }) => void;
    onSessionCleared?: () => void;
  }) {
    return (
      <section>
        <h1>Secure Login</h1>
        <button
          onClick={() => {
            onSessionActivated?.({
              accountId: 'account-1',
              playerType: 'registered_user',
              sessionId: 'session-1'
            });
          }}
          type="button"
        >
          Activate Registered
        </button>
        <button
          onClick={() => {
            onSessionCleared?.();
          }}
          type="button"
        >
          Clear Registered
        </button>
      </section>
    );
  }
}));

vi.mock('./pages/ProfilePage', () => ({
  ProfilePage({
    sessionContext
  }: {
    sessionContext?:
      | {
          guestSessionId: string;
          playerType: 'guest_user';
        }
      | {
          playerType: 'registered_user';
          sessionId: string;
        }
      | null;
  }) {
    return (
      <section>
        <h1>Player Profile</h1>
        <p data-testid="profile-context">
          {sessionContext ? JSON.stringify(sessionContext) : 'none'}
        </p>
      </section>
    );
  }
}));

vi.mock('./pages/LobbyPage', () => ({
  LobbyPage({
    sessionContext
  }: {
    sessionContext?:
      | {
          guestSessionId: string;
          playerType: 'guest_user';
        }
      | {
          playerType: 'registered_user';
          sessionId: string;
        }
      | null;
  }) {
    return (
      <section>
        <h1>Private Lobby</h1>
        <p data-testid="private-lobby-context">
          {sessionContext ? JSON.stringify(sessionContext) : 'none'}
        </p>
      </section>
    );
  }
}));

vi.mock('./pages/MatchmakingPage', () => ({
  MatchmakingPage({
    onOpenRankedQueue,
    sessionContext
  }: {
    onOpenRankedQueue?: () => void;
    sessionContext?:
      | {
          guestSessionId: string;
          playerType: 'guest_user';
        }
      | {
          playerType: 'registered_user';
          sessionId: string;
        }
      | null;
  }) {
    return (
      <section>
        <h1>Public Matchmaking</h1>
        <p data-testid="matchmaking-context">
          {sessionContext ? JSON.stringify(sessionContext) : 'none'}
        </p>
        <button
          onClick={() => {
            onOpenRankedQueue?.();
          }}
          type="button"
        >
          Open Ranked Queue from Public Matchmaking
        </button>
      </section>
    );
  }
}));

vi.mock('./components/friends/FriendsPanel', () => ({
  FriendsPanel({
    onLobbyInviteOpened,
    sessionContext
  }: {
    onLobbyInviteOpened?: (inviteCode: string) => void;
    sessionContext?:
      | {
          guestSessionId: string;
          playerType: 'guest_user';
        }
      | {
          playerType: 'registered_user';
          sessionId: string;
        }
      | null;
  }) {
    return (
      <section>
        <h1>Friends Panel</h1>
        <p data-testid="friends-context">
          {sessionContext ? JSON.stringify(sessionContext) : 'none'}
        </p>
        <button
          onClick={() => {
            onLobbyInviteOpened?.('INVITE999');
          }}
          type="button"
        >
          Open Invite Route
        </button>
      </section>
    );
  }
}));

vi.mock('./pages/FriendsDirectMessagesPage', () => ({
  FriendsDirectMessagesPage({
    sessionContext
  }: {
    sessionContext?:
      | {
          guestSessionId: string;
          playerType: 'guest_user';
        }
      | {
          playerType: 'registered_user';
          sessionId: string;
        }
      | null;
  }) {
    return (
      <section>
        <h1>Direct Messages</h1>
        <p data-testid="direct-messages-context">
          {sessionContext ? JSON.stringify(sessionContext) : 'none'}
        </p>
      </section>
    );
  }
}));

vi.mock('./pages/CompetitiveLeaderboardPage', () => ({
  CompetitiveLeaderboardPage({
    sessionContext
  }: {
    sessionContext?:
      | {
          guestSessionId: string;
          playerType: 'guest_user';
        }
      | {
          playerType: 'registered_user';
          sessionId: string;
        }
      | null;
  }) {
    return (
      <section>
        <h1>Competitive Leaderboard Page</h1>
        <p data-testid="leaderboard-page-context">
          {sessionContext ? JSON.stringify(sessionContext) : 'none'}
        </p>
      </section>
    );
  }
}));

vi.mock('./pages/RankedQueuePage', () => ({
  RankedQueuePage({
    sessionContext
  }: {
    sessionContext?:
      | {
          guestSessionId: string;
          playerType: 'guest_user';
        }
      | {
          playerType: 'registered_user';
          sessionId: string;
        }
      | null;
  }) {
    return (
      <section>
        <h1>Ranked Queue Page</h1>
        <p data-testid="ranked-queue-page-context">
          {sessionContext ? JSON.stringify(sessionContext) : 'none'}
        </p>
      </section>
    );
  }
}));

import { App } from './App';

describe('App', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.pushState({}, '', '/');
  });

  it('renders the guest entry, registration, login, and profile demo shell', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /guest play, public matchmaking, private lobbies, optional accounts, and secure login/i
      })
    ).toBeInTheDocument();
    expect(screen.getByText(/backend on port 3100/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: /play as guest/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: /^public matchmaking$/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: /^private lobby$/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: /create optional account/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: /^secure login$/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: /^friends panel$/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: /^direct messages$/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: /^player profile$/i })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /^open competitive leaderboard$/i })
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^open ranked queue$/i })).not.toBeInTheDocument();
    expect(screen.getByTestId('guest-initial-mode')).toHaveTextContent('ranked');
  });

  it('updates and clears the profile session context for guest and registered flows', () => {
    render(<App />);

    expect(screen.getByTestId('profile-context')).toHaveTextContent('none');
    expect(screen.getByTestId('matchmaking-context')).toHaveTextContent('none');
    expect(screen.getByTestId('private-lobby-context')).toHaveTextContent('none');
    expect(screen.getByTestId('friends-context')).toHaveTextContent('none');

    fireEvent.click(screen.getByRole('button', { name: /activate guest/i }));
    expect(screen.getByTestId('profile-context')).toHaveTextContent('"playerType":"guest_user"');
    expect(screen.getByTestId('matchmaking-context')).toHaveTextContent('"playerType":"guest_user"');
    expect(screen.getByTestId('private-lobby-context')).toHaveTextContent('"playerType":"guest_user"');
    expect(screen.getByTestId('friends-context')).toHaveTextContent('"playerType":"guest_user"');

    fireEvent.click(screen.getByRole('button', { name: /clear registered/i }));
    expect(screen.getByTestId('profile-context')).toHaveTextContent('"playerType":"guest_user"');

    fireEvent.click(screen.getByRole('button', { name: /activate registered/i }));
    expect(screen.getByTestId('profile-context')).toHaveTextContent('"playerType":"registered_user"');
    expect(screen.getByTestId('matchmaking-context')).toHaveTextContent('"playerType":"registered_user"');
    expect(screen.getByTestId('private-lobby-context')).toHaveTextContent('"playerType":"registered_user"');
    expect(screen.getByTestId('friends-context')).toHaveTextContent('"playerType":"registered_user"');

    fireEvent.click(screen.getByRole('button', { name: /clear guest/i }));
    expect(screen.getByTestId('profile-context')).toHaveTextContent('"playerType":"registered_user"');

    fireEvent.click(screen.getByRole('button', { name: /clear registered/i }));
    expect(screen.getByTestId('profile-context')).toHaveTextContent('none');
    expect(screen.getByTestId('matchmaking-context')).toHaveTextContent('none');
    expect(screen.getByTestId('friends-context')).toHaveTextContent('none');

    fireEvent.click(screen.getByRole('button', { name: /activate guest/i }));
    fireEvent.click(screen.getByRole('button', { name: /clear guest/i }));
    expect(screen.getByTestId('profile-context')).toHaveTextContent('none');
    expect(screen.getByTestId('matchmaking-context')).toHaveTextContent('none');
    expect(screen.getByTestId('private-lobby-context')).toHaveTextContent('none');
    expect(screen.getByTestId('friends-context')).toHaveTextContent('none');
  });

  it('renders the invite-link flow and defaults guest mode to private_lobby on invite routes', () => {
    window.history.pushState({}, '', '/lobbies/join/INVITE123');

    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: /^private lobby invite$/i })).toBeInTheDocument();
    expect(screen.getByTestId('private-lobby-invite-code')).toHaveTextContent('INVITE123');
    expect(screen.getByTestId('guest-initial-mode')).toHaveTextContent('private_lobby');
    expect(screen.queryByRole('heading', { level: 1, name: /^public matchmaking$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1, name: /^private lobby$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1, name: /^friends panel$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1, name: /^player profile$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /competitive leaderboard/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /ranked queue/i })).not.toBeInTheDocument();
  });

  it('renders the competitive leaderboard route from the browser location', () => {
    window.history.pushState({}, '', '/leaderboards/competitive');

    render(<App />);

    expect(
      screen.getByRole('heading', { level: 1, name: /^competitive leaderboard page$/i })
    ).toBeInTheDocument();
    expect(screen.getByTestId('leaderboard-page-context')).toHaveTextContent('none');
    expect(screen.getByRole('button', { name: /^back to main menu$/i })).toBeInTheDocument();

    expect(screen.queryByRole('heading', { level: 1, name: /^public matchmaking$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1, name: /^private lobby$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1, name: /^friends panel$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1, name: /^player profile$/i })).not.toBeInTheDocument();
  });

  it('renders the ranked queue route from the browser location', () => {
    window.history.pushState({}, '', '/matchmaking/ranked');

    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: /^ranked queue page$/i })).toBeInTheDocument();
    expect(screen.getByTestId('ranked-queue-page-context')).toHaveTextContent('none');
    expect(screen.getByRole('button', { name: /^back to main menu$/i })).toBeInTheDocument();

    expect(screen.queryByRole('heading', { level: 1, name: /^public matchmaking$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1, name: /^private lobby$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1, name: /^friends panel$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1, name: /^player profile$/i })).not.toBeInTheDocument();
  });

  it('opens leaderboard route from the main shell and preserves session context', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /activate registered/i }));
    fireEvent.click(screen.getByRole('button', { name: /^open competitive leaderboard$/i }));

    expect(
      screen.getByRole('heading', { level: 1, name: /^competitive leaderboard page$/i })
    ).toBeInTheDocument();
    expect(screen.getByTestId('leaderboard-page-context')).toHaveTextContent(
      '"playerType":"registered_user"'
    );

    fireEvent.click(screen.getByRole('button', { name: /^back to main menu$/i }));
    expect(screen.getByRole('heading', { level: 1, name: /^public matchmaking$/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: /^player profile$/i })).toBeInTheDocument();
  });

  it('opens ranked queue route from the public matchmaking handoff and preserves session context', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /activate registered/i }));
    fireEvent.click(
      screen.getByRole('button', { name: /^open ranked queue from public matchmaking$/i })
    );

    expect(screen.getByRole('heading', { level: 1, name: /^ranked queue page$/i })).toBeInTheDocument();
    expect(screen.getByTestId('ranked-queue-page-context')).toHaveTextContent(
      '"playerType":"registered_user"'
    );

    fireEvent.click(screen.getByRole('button', { name: /^back to main menu$/i }));
    expect(screen.getByRole('heading', { level: 1, name: /^public matchmaking$/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: /^player profile$/i })).toBeInTheDocument();
  });

  it('navigates into the private-lobby invite flow without dropping the active session context', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /activate registered/i }));
    fireEvent.click(screen.getByRole('button', { name: /open invite route/i }));

    expect(screen.getByRole('heading', { level: 1, name: /^private lobby invite$/i })).toBeInTheDocument();
    expect(screen.getByTestId('private-lobby-invite-code')).toHaveTextContent('INVITE999');
    expect(screen.getByTestId('private-lobby-invite-context')).toHaveTextContent(
      '"playerType":"registered_user"'
    );
  });

  it('updates the invite route when browser navigation emits popstate', () => {
    render(<App />);

    act(() => {
      window.history.pushState({}, '', '/lobbies/join/INVITE321');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    return waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: /^private lobby invite$/i })).toBeInTheDocument();
      expect(screen.getByTestId('private-lobby-invite-code')).toHaveTextContent('INVITE321');
    });
  });

  it('treats missing window as no invite code during server rendering', () => {
    vi.stubGlobal('window', undefined);

    const markup = renderToStaticMarkup(<App />);

    expect(markup).toContain('Play as Guest');
    expect(markup).toContain('Public Matchmaking');
    expect(markup).not.toContain('Private Lobby Invite');
  });
});

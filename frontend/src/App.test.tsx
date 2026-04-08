/* Purpose: Verify routed dashboard navigation, auth redirects, and lobby entry behavior for the frontend app shell. */
import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const {
  getCurrentMatchMock,
  getPrivateLobbyStateMock,
  joinMatchMock,
  leavePrivateLobbyMock,
  notificationsFeedMock,
  logoutPlayerMock,
  reconnectToCurrentMatchMock,
  requestPrivateLobbyRematchMock,
  retryGuestSessionStartMock,
  startGuestSessionMock
} =
  vi.hoisted(() => ({
    getCurrentMatchMock: vi.fn().mockResolvedValue(null),
    getPrivateLobbyStateMock: vi.fn().mockResolvedValue({
      kind: 'error',
      message: 'not available'
    }),
    joinMatchMock: vi.fn(),
    leavePrivateLobbyMock: vi.fn().mockResolvedValue({
      kind: 'success'
    }),
    notificationsFeedMock: vi.fn().mockResolvedValue({
      items: []
    }),
    logoutPlayerMock: vi.fn().mockResolvedValue(undefined),
    reconnectToCurrentMatchMock: vi.fn().mockResolvedValue({
      actionEligibility: 'blocked_until_resync',
      kind: 'restored',
      matchId: 'resume-match-1',
      participantId: 'resume-participant-1',
      reconnectStatus: 'restored',
      resyncRequired: true
    }),
    requestPrivateLobbyRematchMock: vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: {
        lobbyId: 'PRIVATE-MATCH-1'
      },
      ownerTransferred: false
    }),
    retryGuestSessionStartMock: vi.fn(),
    startGuestSessionMock: vi.fn().mockResolvedValue({
    gameSessionId: 'game-guest-1',
    gameStatus: 'active',
    guestSessionId: 'guest-auto-1',
    kind: 'success',
    modeAccess: ['private_lobby'],
    role: 'guest_user'
    })
  }));

vi.mock('./services/authClient', () => ({
  logoutPlayer: (...args: unknown[]) => logoutPlayerMock(...args)
}));

vi.mock('./services/guest/guestSessionApiClient', () => ({
  retryGuestSessionStart: (...args: unknown[]) => retryGuestSessionStartMock(...args),
  startGuestSession: (...args: unknown[]) => startGuestSessionMock(...args)
}));

vi.mock('./services/matchJoin', () => ({
  joinMatch: (...args: unknown[]) => joinMatchMock(...args)
}));

vi.mock('./services/currentMatchApi', () => ({
  getCurrentMatch: (...args: unknown[]) => getCurrentMatchMock(...args),
  reconnectToCurrentMatch: (...args: unknown[]) => reconnectToCurrentMatchMock(...args)
}));

vi.mock('./services/privateLobbyService', () => ({
  getPrivateLobbyState: (...args: unknown[]) => getPrivateLobbyStateMock(...args),
  leavePrivateLobby: (...args: unknown[]) => leavePrivateLobbyMock(...args),
  requestPrivateLobbyRematch: (...args: unknown[]) => requestPrivateLobbyRematchMock(...args)
}));

vi.mock('./services/notificationsClient', () => ({
  getAppNotificationFeed: (...args: unknown[]) => notificationsFeedMock(...args)
}));

vi.mock('./components/TurnSubmissionPanel/TurnSubmissionPanel', () => ({
  TurnSubmissionPanel({
    onRequestRematch
  }: {
    onRequestRematch?: () => void | Promise<void>;
  }) {
    return (
      <section data-testid="turn-submission-panel">
        <button
          onClick={() => {
            void onRequestRematch?.();
          }}
          type="button"
        >
          Request Rematch
        </button>
      </section>
    );
  }
}));

vi.mock('./components/gameplay/ResumedMatchTerminalPanel', () => ({
  ResumedMatchTerminalPanel({
    matchId,
    matchMode,
    participantId
  }: {
    matchId: string;
    matchMode: string;
    participantId: string;
  }) {
    return (
      <section data-testid="resumed-terminal-match-shell">
        <p data-testid="resumed-terminal-match-id">{matchId}</p>
        <p data-testid="resumed-terminal-match-mode">{matchMode}</p>
        <p data-testid="resumed-terminal-participant-id">{participantId}</p>
      </section>
    );
  }
}));

vi.mock('./components/chain-panel/ChainPanel', () => ({
  ChainPanel() {
    return <section data-testid="chain-panel">Chain Panel</section>;
  }
}));

vi.mock('./pages/MatchPage', () => ({
  MatchPage({
    displayMode,
    matchId,
    participantSessionContext
  }: {
    displayMode?: string;
    matchId?: string;
    participantSessionContext?:
      | {
          guestSessionId?: string;
          participantId: string;
          playerType: 'guest_user' | 'registered_user';
          sessionId?: string;
        }
      | null;
  }) {
    return (
      <section data-testid="match-page-panel">
        <p data-testid="match-page-display-mode">{displayMode ?? 'full'}</p>
        <p data-testid="match-page-match-id">{matchId ?? 'none'}</p>
        <p data-testid="match-page-participant-context">
          {participantSessionContext ? JSON.stringify(participantSessionContext) : 'none'}
        </p>
      </section>
    );
  }
}));

vi.mock('./pages/PrematchPowerupLoadoutPage', () => ({
  PrematchPowerupLoadoutPage({
    matchId,
    sessionContext
  }: {
    matchId: string;
    sessionContext?:
      | {
          guestSessionId?: string;
          participantId: string;
          playerType: 'guest_user' | 'registered_user';
          sessionId?: string;
        }
      | null;
  }) {
    return (
      <section data-testid="prematch-powerup-page">
        <p data-testid="prematch-powerup-page-match-id">{matchId}</p>
        <p data-testid="prematch-powerup-page-session-context">
          {sessionContext ? JSON.stringify(sessionContext) : 'none'}
        </p>
      </section>
    );
  }
}));

vi.mock('./components/RegisterPage/RegisterPage', () => ({
  RegisterPage({ onRegistered }: { onRegistered?: () => void }) {
    return (
      <section data-testid="register-page">
        <h1>Create Optional Account</h1>
        <button
          onClick={() => {
            onRegistered?.();
          }}
          type="button"
        >
          Complete Registration
        </button>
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
      username: string;
    }) => void;
    onSessionCleared?: () => void;
  }) {
    return (
      <section data-testid="login-page">
        <h1>Secure Login</h1>
        <button
          onClick={() => {
            onSessionActivated?.({
              accountId: 'account-1',
              playerType: 'registered_user',
              sessionId: 'session-1',
              username: 'registered_user_one'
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

vi.mock('./pages/guest/GuestEntryPage', () => ({
  GuestEntryPage({
    initialMode,
    onSessionActivated,
    onSessionCleared
  }: {
    initialMode?: string;
    onSessionActivated?: (session: {
      guestSessionId: string;
      playerType: 'guest_user';
    }) => void;
    onSessionCleared?: () => void;
  }) {
    return (
      <section data-testid="guest-page">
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

vi.mock('./pages/practice/SinglePlayerPracticePage', () => ({
  SinglePlayerPracticePage({
    initialPracticeAttemptId,
    onContinueAsGuest,
    onContinueAsRegistered,
    onPracticeAttemptChange,
    sessionContext
  }: {
    initialPracticeAttemptId?: string | null;
    onContinueAsGuest?: () => void;
    onContinueAsRegistered?: () => void;
    onPracticeAttemptChange?: (practiceAttemptId: string | null) => void;
    sessionContext?:
      | {
          guestSessionId?: string;
          playerType: 'guest_user' | 'registered_user';
          sessionId?: string;
        }
      | null;
  }) {
    return (
      <section data-testid="practice-page">
        <h1>Single-Player Practice</h1>
        <p data-testid="practice-attempt-id">{initialPracticeAttemptId ?? 'none'}</p>
        <p data-testid="practice-session-context">
          {sessionContext ? JSON.stringify(sessionContext) : 'none'}
        </p>
        <button
          onClick={() => {
            onContinueAsGuest?.();
          }}
          type="button"
        >
          Open Practice Guest Entry
        </button>
        <button
          onClick={() => {
            onContinueAsRegistered?.();
          }}
          type="button"
        >
          Open Practice Login
        </button>
        <button
          onClick={() => {
            onPracticeAttemptChange?.('practice-updated');
          }}
          type="button"
        >
          Save Practice Attempt
        </button>
      </section>
    );
  }
}));

vi.mock('./pages/MatchmakingPage', () => ({
  MatchmakingPage({
    onOpenRankedQueue,
    onJoinMatch,
    sessionContext
  }: {
    onOpenRankedQueue?: () => void;
    onJoinMatch?: (assignment: {
      assignmentId: string;
      connectToken: string;
      idempotencyWindowSeconds: number;
      lobbyId: string;
      participantId: string;
      stateSnapshot: {
        capturedAt: string;
        lobbyId: string;
        participants: Array<{
          displayName: string;
          participantId: string;
          ready: boolean;
        }>;
        readyStatus: Record<string, boolean>;
        settings: {
          maxPlayers: number;
          ruleVariants: string[];
          timerRules: 'standard';
        };
        stateVersion: number;
      };
    }) => void;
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
      <section data-testid="public-lobby-page">
        <h1>Public Lobby Page</h1>
        <p data-testid="public-lobby-context">
          {sessionContext ? JSON.stringify(sessionContext) : 'none'}
        </p>
        <button
          onClick={() => {
            onJoinMatch?.({
              assignmentId: 'assignment-public-1',
              connectToken: 'connect-public-1',
              idempotencyWindowSeconds: 30,
              lobbyId: 'PUBLIC-1',
              participantId: 'participant-public-1',
              stateSnapshot: {
                capturedAt: '2026-03-22T18:00:00.000Z',
                lobbyId: 'PUBLIC-1',
                participants: [
                  {
                    displayName: 'Skater 1',
                    participantId: 'participant-public-1',
                    ready: true
                  },
                  {
                    displayName: 'Skater 2',
                    participantId: 'participant-public-2',
                    ready: true
                  }
                ],
                readyStatus: {
                  'participant-public-1': true,
                  'participant-public-2': true
                },
                settings: {
                  maxPlayers: 2,
                  ruleVariants: ['captains_pick'],
                  timerRules: 'standard'
                },
                stateVersion: 3
              }
            });
          }}
          type="button"
        >
          Mock Join Active Public Match
        </button>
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

vi.mock('./pages/LobbyPage', () => ({
  LobbyPage({
    initialLobby,
    sessionContext
  }: {
    initialLobby?: {
      inviteCode: string;
      lobbyId: string;
      status: string;
    } | null;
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
      <section data-testid="private-lobby-page">
        <h1>Private Lobby Page</h1>
        <p data-testid="private-lobby-context">
          {sessionContext ? JSON.stringify(sessionContext) : 'none'}
        </p>
        {initialLobby ? (
          <>
            <p data-testid="private-lobby-id">{initialLobby.lobbyId}</p>
            <p data-testid="private-lobby-invite-code">{initialLobby.inviteCode}</p>
            <button type="button">Start Match</button>
          </>
        ) : null}
      </section>
    );
  }
}));

vi.mock('./pages/PrivateLobbyInvitePage', () => ({
  PrivateLobbyInvitePage({
    inviteCode,
    onJoinMatch,
    sessionContext
  }: {
    inviteCode: string;
    onJoinMatch?: (inviteCode: string) => void | Promise<void>;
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
      <section data-testid="private-invite-page">
        <h1>Private Invite Page</h1>
        <p data-testid="private-invite-code">{inviteCode}</p>
        <p data-testid="private-invite-context">
          {sessionContext ? JSON.stringify(sessionContext) : 'none'}
        </p>
        <button
          onClick={() => {
            void onJoinMatch?.(inviteCode);
          }}
          type="button"
        >
          Join Private Match
        </button>
      </section>
    );
  }
}));

vi.mock('./pages/CompetitiveLeaderboardPage', () => ({
  CompetitiveLeaderboardPage() {
    return (
      <section data-testid="leaderboard-page">
        <h1>Leaderboard Page</h1>
      </section>
    );
  }
}));

vi.mock('./pages/ProfilePage', () => ({
  ProfilePage() {
    return (
      <section data-testid="profile-page">
        <h1>Profile Page</h1>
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
      <section data-testid="ranked-queue-page">
        <h1>Ranked Queue Page</h1>
        <p data-testid="ranked-queue-context">
          {sessionContext ? JSON.stringify(sessionContext) : 'none'}
        </p>
      </section>
    );
  }
}));

vi.mock('./components/friends/FriendsPanel', () => ({
  FriendsPanel() {
    return (
      <section data-testid="friends-page">
        <h1>Friends Page</h1>
      </section>
    );
  }
}));

vi.mock('./pages/FriendsDirectMessagesPage', () => ({
  FriendsDirectMessagesPage({
    initialFriendId,
    onThreadOpened
  }: {
    initialFriendId?: string | null;
    onThreadOpened?: (friendId: string) => void;
  }) {
    return (
      <section data-testid="chats-page">
        <h1>Chats Page</h1>
        <p data-testid="chats-initial-friend">{initialFriendId ?? 'none'}</p>
        <button
          onClick={() => {
            if (initialFriendId) {
              onThreadOpened?.(initialFriendId);
            }
          }}
          type="button"
        >
          Simulate Thread Open
        </button>
      </section>
    );
  }
}));

import { App } from './App';

describe('App', () => {
  afterEach(() => {
    getCurrentMatchMock.mockReset();
    getCurrentMatchMock.mockResolvedValue(null);
    vi.clearAllTimers();
    vi.useRealTimers();
    joinMatchMock.mockReset();
    leavePrivateLobbyMock.mockReset();
    leavePrivateLobbyMock.mockResolvedValue({
      kind: 'success'
    });
    notificationsFeedMock.mockReset();
    notificationsFeedMock.mockResolvedValue({
      items: []
    });
    logoutPlayerMock.mockClear();
    reconnectToCurrentMatchMock.mockReset();
    reconnectToCurrentMatchMock.mockResolvedValue({
      actionEligibility: 'blocked_until_resync',
      kind: 'restored',
      matchId: 'resume-match-1',
      participantId: 'resume-participant-1',
      reconnectStatus: 'restored',
      resyncRequired: true
    });
    requestPrivateLobbyRematchMock.mockReset();
    requestPrivateLobbyRematchMock.mockResolvedValue({
      kind: 'success',
      lobby: {
        lobbyId: 'PRIVATE-MATCH-1'
      },
      ownerTransferred: false
    });
    retryGuestSessionStartMock.mockReset();
    startGuestSessionMock.mockReset();
    startGuestSessionMock.mockResolvedValue({
      gameSessionId: 'game-guest-1',
      gameStatus: 'active',
      guestSessionId: 'guest-auto-1',
      kind: 'success',
      modeAccess: ['private_lobby'],
      role: 'guest_user'
    });
    window.localStorage.removeItem('profile-session-context');
    window.localStorage.removeItem('remember-me-token');
    window.history.pushState({}, '', '/');
  });

  it('renders a three-card home dashboard with auth buttons and corner tabs', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: /nhl connections/i })).toBeInTheDocument();
    expect(screen.getByTestId('public-lobby-card')).toBeInTheDocument();
    expect(screen.getByTestId('private-lobby-card')).toBeInTheDocument();
    expect(screen.getByTestId('practice-card')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^login$/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /^register$/i }).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /^leaderboard$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^profile$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^friends$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^chats$/i })).toBeInTheDocument();
  });

  it('redirects unauthenticated public-lobby play through login and returns to the intended page', () => {
    render(<App />);

    const publicCard = screen.getByTestId('public-lobby-card');
    fireEvent.click(within(publicCard).getByRole('button', { name: /^login$/i }));

    expect(screen.getByTestId('login-page')).toBeInTheDocument();
    expect(screen.getByText(/log in to join the public lobby as a registered player/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /activate registered/i }));

    expect(screen.getByTestId('public-lobby-page')).toBeInTheDocument();
    expect(screen.getByTestId('public-lobby-context')).toHaveTextContent(
      '"playerType":"registered_user"'
    );
    expect(screen.getByText(/hello registered_user_one/i)).toBeInTheDocument();
  });

  it('logs out a registered session from the top-right auth controls', async () => {
    render(<App />);

    fireEvent.click(screen.getAllByRole('button', { name: /^login$/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /activate registered/i }));

    fireEvent.click(screen.getByRole('button', { name: /^logout$/i }));

    await waitFor(() => {
      expect(logoutPlayerMock).toHaveBeenCalledWith('session-1');
    });
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /^logout$/i })).not.toBeInTheDocument();
      expect(screen.getAllByRole('button', { name: /^login$/i }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole('button', { name: /^register$/i }).length).toBeGreaterThan(0);
    });
  });

  it('automatically reconnects and restores an active match after login', async () => {
    getCurrentMatchMock.mockResolvedValue({
      currentPlayerId: 'participant-public-2',
      matchId: 'resume-active-1',
      matchMode: 'ranked',
      matchStatus: 'active',
      participantId: 'participant-public-1',
      turnId: 'turn-8'
    });

    render(<App />);

    fireEvent.click(screen.getAllByRole('button', { name: /^login$/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /activate registered/i }));

    await waitFor(() => {
      expect(reconnectToCurrentMatchMock).toHaveBeenCalledWith({
        matchId: 'resume-active-1',
        participantId: 'participant-public-1',
        sessionContext: {
          accountId: 'account-1',
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      });
    });

    expect(screen.queryByTestId('resumed-public-match-shell')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: /active public match/i })).toBeInTheDocument();
    expect(screen.getByText(/rejoined match resume-active-1/i)).toBeInTheDocument();
    expect(screen.getByTestId('match-page-match-id')).toHaveTextContent('resume-active-1');
    expect(window.location.pathname).toBe('/matches/public/resume-active-1');
  });

  it('restores a registered session from storage after refresh', async () => {
    const { unmount } = render(<App />);

    fireEvent.click(screen.getAllByRole('button', { name: /^login$/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /activate registered/i }));

    await waitFor(() => {
      expect(screen.getByText(/hello registered_user_one/i)).toBeInTheDocument();
    });

    unmount();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/hello registered_user_one/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /^logout$/i })).toBeInTheDocument();
  });

  it('restores a guest session after refresh and reconnects to an active match', async () => {
    getCurrentMatchMock.mockResolvedValue({
      currentPlayerId: 'participant-public-2',
      matchId: 'resume-guest-1',
      matchMode: 'ranked',
      matchStatus: 'active',
      participantId: 'participant-public-1',
      turnId: 'turn-2'
    });

    const { unmount } = render(<App />);

    const publicCard = screen.getByTestId('public-lobby-card');
    fireEvent.click(within(publicCard).getByRole('button', { name: /play as guest/i }));
    fireEvent.click(screen.getByRole('button', { name: /activate guest/i }));

    await waitFor(() => {
      expect(reconnectToCurrentMatchMock).toHaveBeenCalledWith({
        matchId: 'resume-guest-1',
        participantId: 'participant-public-1',
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      });
    });

    reconnectToCurrentMatchMock.mockClear();

    unmount();
    render(<App />);

    await waitFor(() => {
      expect(reconnectToCurrentMatchMock).toHaveBeenCalledWith({
        matchId: 'resume-guest-1',
        participantId: 'participant-public-1',
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      });
    });
    expect(window.location.pathname).toBe('/matches/public/resume-guest-1');
  });

  it('does not restore a completed match shell after login when no live lobby exists', async () => {
    getCurrentMatchMock.mockResolvedValue({
      currentPlayerId: 'participant-private-2',
      matchId: 'resume-complete-1',
      matchMode: 'private_lobby',
      matchStatus: 'completed',
      participantId: 'participant-private-1',
      turnId: 'turn-9'
    });

    render(<App />);

    fireEvent.click(screen.getAllByRole('button', { name: /^login$/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /activate registered/i }));

    await waitFor(() => {
      expect(getPrivateLobbyStateMock).toHaveBeenCalledWith({
        lobbyId: 'resume-complete-1',
        participantId: 'participant-private-1',
        sessionContext: {
          accountId: 'account-1',
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      });
    });

    expect(reconnectToCurrentMatchMock).not.toHaveBeenCalled();
    expect(screen.queryByTestId('resumed-terminal-match-shell')).not.toBeInTheDocument();
  });

  it('restores a completed private match shell after login only when the private lobby is still active', async () => {
    getCurrentMatchMock.mockResolvedValue({
      currentPlayerId: 'participant-private-2',
      matchId: 'resume-complete-live-1',
      matchMode: 'private_lobby',
      matchStatus: 'completed',
      participantId: 'participant-private-live-1',
      turnId: 'turn-9'
    });
    getPrivateLobbyStateMock.mockResolvedValue({
      kind: 'success',
      lobby: {
        status: 'active'
      }
    });

    render(<App />);

    fireEvent.click(screen.getAllByRole('button', { name: /^login$/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /activate registered/i }));

    await waitFor(() => {
      expect(screen.getByTestId('resumed-terminal-match-shell')).toBeInTheDocument();
    });

    expect(reconnectToCurrentMatchMock).not.toHaveBeenCalled();
    expect(screen.getByTestId('resumed-terminal-match-id')).toHaveTextContent('resume-complete-live-1');
    expect(screen.getByTestId('resumed-terminal-match-mode')).toHaveTextContent('private_lobby');
  });

  it('routes private code joins to the invite page', async () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText(/join with private code/i), {
      target: {
        value: 'ABC123'
      }
    });
    fireEvent.click(screen.getByRole('button', { name: /^join$/i }));

    expect(screen.getByTestId('private-invite-page')).toBeInTheDocument();
    expect(screen.getByTestId('private-invite-code')).toHaveTextContent('ABC123');
    await waitFor(() => {
      expect(screen.getByTestId('private-invite-context')).toHaveTextContent(
        '"playerType":"guest_user"'
      );
    });
  });

  it('auto-starts a guest session on invite links when no login exists', async () => {
    window.history.pushState({}, '', '/lobbies/join/INVITE555');
    render(<App />);

    await waitFor(() => {
      expect(startGuestSessionMock).toHaveBeenCalledWith({
        mode: 'private_lobby'
      });
    });
    await waitFor(() => {
      expect(screen.getByTestId('private-invite-context')).toHaveTextContent(
        '"playerType":"guest_user"'
      );
    });
    expect(screen.getByTestId('private-invite-context')).toHaveTextContent(
      '"guestSessionId":"guest-auto-1"'
    );
  });

  it('does not override private invite routes with auto-resume reconnect', async () => {
    getCurrentMatchMock.mockResolvedValue({
      currentPlayerId: 'participant-private-2',
      matchId: 'resume-active-invite-blocked',
      matchMode: 'private_lobby',
      matchStatus: 'active',
      participantId: 'participant-private-1',
      turnId: 'turn-3'
    });

    window.history.pushState({}, '', '/lobbies/join/INVITE555');
    render(<App />);

    await waitFor(() => {
      expect(startGuestSessionMock).toHaveBeenCalledWith({
        mode: 'private_lobby'
      });
    });

    expect(screen.getByTestId('private-invite-page')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/lobbies/join/INVITE555');
    expect(reconnectToCurrentMatchMock).not.toHaveBeenCalled();
  });

  it('routes through private-lobby login intent and lands on private lobby setup', () => {
    render(<App />);

    const privateCard = screen.getByTestId('private-lobby-card');
    fireEvent.click(within(privateCard).getByRole('button', { name: /^login$/i }));

    expect(screen.getByTestId('login-page')).toBeInTheDocument();
    expect(screen.getByText(/log in to create a private lobby/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /activate registered/i }));

    expect(screen.getByTestId('private-lobby-page')).toBeInTheDocument();
    expect(screen.getByTestId('private-lobby-context')).toHaveTextContent(
      '"playerType":"registered_user"'
    );
  });

  it('navigates corner tabs and returns home from page toolbar', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /^profile$/i }));
    expect(screen.getByTestId('profile-page')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^leaderboard$/i }));
    expect(screen.getByTestId('leaderboard-page')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /back to home/i }));
    expect(screen.getByTestId('home-dashboard')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^friends$/i }));
    expect(screen.getByTestId('friends-page')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^chats$/i }));
    expect(screen.getByTestId('chats-page')).toBeInTheDocument();
  });

  it('dismisses chat notifications when opened from the tray', async () => {
    notificationsFeedMock.mockResolvedValue({
      items: [
        {
          actionLabel: 'Open chat',
          createdAt: '2026-04-06T20:00:00.000Z',
          friendUserId: 'friend-42',
          id: 'direct-message:42',
          kind: 'direct_message',
          message: 'Taylor: queue up?',
          title: 'New message'
        }
      ]
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('notifications-count')).toHaveTextContent('1');
    });

    fireEvent.click(screen.getByRole('button', { name: /notifications/i }));
    fireEvent.click(
      within(screen.getByRole('dialog', { name: /notifications panel/i })).getByRole('button', {
        name: /open chat/i
      })
    );

    expect(screen.getByTestId('chats-page')).toBeInTheDocument();
    expect(screen.getByTestId('chats-initial-friend')).toHaveTextContent('friend-42');
    expect(screen.queryByTestId('notifications-count')).not.toBeInTheDocument();
  });

  it('shows a toast for newly received lobby invites and routes clicks to friends', async () => {
    vi.useFakeTimers();
    notificationsFeedMock
      .mockResolvedValueOnce({
        items: []
      })
      .mockResolvedValueOnce({
        items: [
          {
            actionLabel: 'Open friends',
            createdAt: '2026-04-06T21:30:00.000Z',
            id: 'private-lobby-invite:invite-42',
            kind: 'private_lobby_invite',
            message: 'Morgan invited you to join a private lobby.',
            title: 'Private lobby invite'
          }
        ]
      });

    render(<App />);

    await act(async () => {
      await Promise.resolve();
    });

    await act(async () => {
      vi.advanceTimersByTime(10000);
      await Promise.resolve();
    });

    expect(notificationsFeedMock).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId('notification-toast-private-lobby-invite:invite-42')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('notification-toast-action-private-lobby-invite:invite-42'));

    expect(screen.getByTestId('friends-page')).toBeInTheDocument();
    expect(screen.queryByTestId('notification-toast-private-lobby-invite:invite-42')).not.toBeInTheDocument();
    expect(screen.queryByTestId('notifications-count')).not.toBeInTheDocument();
  });

  it('uses guest flow redirects from home cards into the intended destination', () => {
    render(<App />);

    const publicCard = screen.getByTestId('public-lobby-card');
    fireEvent.click(within(publicCard).getByRole('button', { name: /play as guest/i }));

    expect(screen.getByTestId('guest-page')).toBeInTheDocument();
    expect(screen.getByTestId('guest-initial-mode')).toHaveTextContent('ranked');

    fireEvent.click(screen.getByRole('button', { name: /activate guest/i }));

    expect(screen.getByTestId('public-lobby-page')).toBeInTheDocument();
    expect(screen.getByTestId('public-lobby-context')).toHaveTextContent('"playerType":"guest_user"');
  });

  it('routes guest and registered practice intents into the dedicated practice page', () => {
    render(<App />);

    const practiceCard = screen.getByTestId('practice-card');
    fireEvent.click(within(practiceCard).getByRole('button', { name: /play as guest/i }));

    expect(screen.getByTestId('guest-page')).toBeInTheDocument();
    expect(screen.getByTestId('guest-initial-mode')).toHaveTextContent('practice');

    fireEvent.click(screen.getByRole('button', { name: /activate guest/i }));

    expect(screen.getByTestId('practice-page')).toBeInTheDocument();
    expect(screen.getByTestId('practice-session-context')).toHaveTextContent('"playerType":"guest_user"');

    fireEvent.click(screen.getByRole('button', { name: /save practice attempt/i }));
    expect(screen.getByTestId('practice-attempt-id')).toHaveTextContent('practice-updated');

    fireEvent.click(screen.getByRole('button', { name: /back to home/i }));
    fireEvent.click(within(screen.getByTestId('practice-card')).getByRole('button', { name: /^login$/i }));

    expect(screen.getByTestId('login-page')).toBeInTheDocument();
    expect(screen.getByText(/log in to start single-player practice/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /activate registered/i }));

    expect(screen.getByTestId('practice-page')).toBeInTheDocument();
    expect(screen.getByTestId('practice-session-context')).toHaveTextContent(
      '"playerType":"registered_user"'
    );
  });

  it('renders the practice route and attempt query from browser location', () => {
    window.history.pushState({}, '', '/practice/single-player?attempt=practice-42');

    render(<App />);

    expect(screen.getByTestId('practice-page')).toBeInTheDocument();
    expect(screen.getByTestId('practice-attempt-id')).toHaveTextContent('practice-42');
  });

  it('shows the active public match gameplay shell when matchmaking hands off a full lobby assignment', () => {
    render(<App />);

    const publicCard = screen.getByTestId('public-lobby-card');
    fireEvent.click(within(publicCard).getByRole('button', { name: /play as guest/i }));
    fireEvent.click(screen.getByRole('button', { name: /activate guest/i }));

    expect(screen.getByTestId('public-lobby-page')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /mock join active public match/i }));

    expect(window.location.pathname).toBe('/matches/public/PUBLIC-1');
    expect(screen.getByTestId('match-page-shell')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: /active public match/i })).toBeInTheDocument();
    expect(screen.getByTestId('turn-submission-panel')).toBeInTheDocument();
    expect(screen.getByTestId('match-page-display-mode')).toHaveTextContent(
      'participant_panel_only'
    );
    expect(screen.getByTestId('match-page-match-id')).toHaveTextContent('PUBLIC-1');
  });

  it('shows the active private match gameplay shell with the participant rating panel after a private join succeeds', async () => {
    joinMatchMock.mockResolvedValue({
      currentPlayerId: 'participant-private-1',
      matchId: 'PRIVATE-MATCH-1',
      matchStatus: 'active',
      playerSlotId: 'participant-private-1',
      status: 'accepted',
      turnId: 'turn-private-1'
    });

    render(<App />);

    fireEvent.change(screen.getByLabelText(/join with private code/i), {
      target: {
        value: 'INVITE777'
      }
    });
    fireEvent.click(screen.getByRole('button', { name: /^join$/i }));

    await waitFor(() => {
      expect(screen.getByTestId('private-invite-context')).toHaveTextContent(
        '"playerType":"guest_user"'
      );
    });

    fireEvent.click(screen.getByRole('button', { name: /join private match/i }));

    await waitFor(() => {
      expect(joinMatchMock).toHaveBeenCalledWith(
        expect.objectContaining({
          lobbyCode: 'INVITE777',
          matchType: 'private'
        })
      );
    });
    await waitFor(() => {
      expect(window.location.pathname).toBe('/matches/private/PRIVATE-MATCH-1');
      expect(screen.getByTestId('match-page-shell')).toBeInTheDocument();
    });

    expect(screen.getByRole('heading', { level: 1, name: /active private match/i })).toBeInTheDocument();
    expect(screen.getByTestId('turn-submission-panel')).toBeInTheDocument();
    expect(screen.getByTestId('match-page-display-mode')).toHaveTextContent(
      'participant_panel_only'
    );
    expect(screen.getByTestId('match-page-match-id')).toHaveTextContent('PRIVATE-MATCH-1');
    expect(screen.getByTestId('match-page-participant-context')).toHaveTextContent(
      '"participantId":"participant-private-1"'
    );
  });

  it('mounts the pre-match powerup page when a private match is joined before becoming active', async () => {
    joinMatchMock.mockResolvedValue({
      currentPlayerId: 'participant-private-1',
      matchId: 'PRIVATE-MATCH-PRE',
      matchStatus: 'forming',
      playerSlotId: 'participant-private-1',
      status: 'accepted',
      turnId: 'turn-private-pre'
    });

    render(<App />);

    fireEvent.change(screen.getByLabelText(/join with private code/i), {
      target: {
        value: 'INVITE-PRE'
      }
    });
    fireEvent.click(screen.getByRole('button', { name: /^join$/i }));

    await waitFor(() => {
      expect(screen.getByTestId('private-invite-context')).toHaveTextContent(
        '"playerType":"guest_user"'
      );
    });

    fireEvent.click(screen.getByRole('button', { name: /join private match/i }));

    await waitFor(() => {
      expect(window.location.pathname).toBe('/matches/private/PRIVATE-MATCH-PRE');
      expect(screen.getByTestId('match-page-shell')).toBeInTheDocument();
    });

    expect(screen.getByTestId('prematch-powerup-page')).toBeInTheDocument();
    expect(screen.getByTestId('prematch-powerup-page-match-id')).toHaveTextContent(
      'PRIVATE-MATCH-PRE'
    );
    expect(screen.getByTestId('prematch-powerup-page-session-context')).toHaveTextContent(
      '"participantId":"participant-private-1"'
    );
    expect(screen.queryByTestId('turn-submission-panel')).not.toBeInTheDocument();
  });

  it('returns invited players to the private invite lobby after rematch is requested and accepted', async () => {
    window.history.pushState({}, '', '/lobbies/join/INVITE777');
    joinMatchMock.mockResolvedValue({
      currentPlayerId: 'participant-private-1',
      matchId: 'PRIVATE-MATCH-1',
      matchStatus: 'active',
      playerSlotId: 'participant-private-1',
      status: 'accepted',
      turnId: 'turn-private-1'
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('private-invite-context')).toHaveTextContent(
        '"playerType":"guest_user"'
      );
    });

    fireEvent.click(screen.getByRole('button', { name: /join private match/i }));
    await waitFor(() => {
      expect(window.location.pathname).toBe('/matches/private/PRIVATE-MATCH-1');
      expect(screen.getByTestId('match-page-shell')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /request rematch/i }));

    await waitFor(() => {
      expect(requestPrivateLobbyRematchMock).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(screen.getByTestId('private-invite-page')).toBeInTheDocument();
    });
    expect(screen.getByTestId('private-invite-code')).toHaveTextContent('INVITE777');
  });

  it('returns the host to the same private lobby after a rematch is accepted', async () => {
    const rematchLobby = {
      graceWindowSeconds: 600,
      hostParticipantId: 'participant-host',
      idempotencyWindowSeconds: 30,
      inviteCode: 'INVITE-REMATCH',
      inviteExpiresAt: '2026-03-16T18:00:00.000Z',
      inviteLink: 'https://example.test/lobbies/join/INVITE-REMATCH',
      lobbyId: 'LOBBY-REMATCH',
      participants: [
        {
          joinedAt: '2026-03-15T18:00:00.000Z',
          participantId: 'participant-host',
          playerLabel: 'Host',
          removedAt: null,
          role: 'host' as const
        },
        {
          joinedAt: '2026-03-15T18:01:00.000Z',
          participantId: 'participant-friend',
          playerLabel: 'Friend',
          removedAt: null,
          role: 'invited' as const
        }
      ],
      settings: {
        maxPlayers: 4,
        powerupSlotsPerPlayer: 2,
        turnTimerSeconds: 45
      },
      status: 'pending' as const,
      visibility: 'private' as const
    };

    requestPrivateLobbyRematchMock.mockResolvedValue({
      kind: 'success',
      lobby: rematchLobby,
      ownerTransferred: true
    });

    render(<App />);

    fireEvent.click(screen.getAllByRole('button', { name: /^login$/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /activate registered/i }));

    act(() => {
      window.history.pushState(
        {},
        '',
        '/matches/private/PRIVATE-MATCH-1?participantId=participant-host&currentPlayerId=participant-host&status=active&turnId=turn-private-1'
      );
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    await waitFor(() => {
      expect(screen.getByTestId('match-page-shell')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /request rematch/i }));

    await waitFor(() => {
      expect(requestPrivateLobbyRematchMock).toHaveBeenCalledTimes(1);
      expect(window.location.pathname).toBe('/lobbies/private');
    });

    expect(screen.getByRole('button', { name: /start match/i })).toBeInTheDocument();
    expect(screen.getByText('LOBBY-REMATCH')).toBeInTheDocument();
    expect(screen.getByText('INVITE-REMATCH')).toBeInTheDocument();
  });

  it('returns registered non-host players to the private invite lobby after rematch is accepted', async () => {
    const rematchLobby = {
      graceWindowSeconds: 600,
      hostParticipantId: 'participant-host',
      idempotencyWindowSeconds: 30,
      inviteCode: 'INVITE-REMATCH-NONHOST',
      inviteExpiresAt: '2026-03-16T18:00:00.000Z',
      inviteLink: 'https://example.test/lobbies/join/INVITE-REMATCH-NONHOST',
      lobbyId: 'LOBBY-REMATCH-NONHOST',
      participants: [
        {
          joinedAt: '2026-03-15T18:00:00.000Z',
          participantId: 'participant-host',
          playerLabel: 'Host',
          removedAt: null,
          role: 'host' as const
        },
        {
          joinedAt: '2026-03-15T18:01:00.000Z',
          participantId: 'participant-friend',
          playerLabel: 'Friend',
          removedAt: null,
          role: 'invited' as const
        }
      ],
      settings: {
        maxPlayers: 4,
        powerupSlotsPerPlayer: 2,
        turnTimerSeconds: 45
      },
      status: 'pending' as const,
      visibility: 'private' as const
    };

    requestPrivateLobbyRematchMock.mockResolvedValue({
      kind: 'success',
      lobby: rematchLobby,
      ownerTransferred: false
    });

    render(<App />);

    fireEvent.click(screen.getAllByRole('button', { name: /^login$/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /activate registered/i }));

    act(() => {
      window.history.pushState(
        {},
        '',
        '/matches/private/PRIVATE-MATCH-1?participantId=participant-friend&currentPlayerId=participant-host&status=active&turnId=turn-private-1'
      );
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    await waitFor(() => {
      expect(screen.getByTestId('match-page-shell')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /request rematch/i }));

    await waitFor(() => {
      expect(requestPrivateLobbyRematchMock).toHaveBeenCalledTimes(1);
      expect(window.location.pathname).toBe('/lobbies/join/INVITE-REMATCH-NONHOST');
    });

    expect(screen.getByTestId('private-invite-page')).toBeInTheDocument();
    expect(screen.getByTestId('private-invite-code')).toHaveTextContent('INVITE-REMATCH-NONHOST');
  });

  it('renders the ranked queue route from browser location', () => {
    window.history.pushState({}, '', '/matchmaking/ranked');

    render(<App />);

    expect(screen.getByTestId('ranked-queue-page')).toBeInTheDocument();
    expect(screen.getByTestId('ranked-queue-context')).toHaveTextContent('none');
  });

  it('sends unregistered users through login when opening ranked queue from public lobby', () => {
    render(<App />);

    const publicCard = screen.getByTestId('public-lobby-card');
    fireEvent.click(within(publicCard).getByRole('button', { name: /play as guest/i }));
    fireEvent.click(screen.getByRole('button', { name: /activate guest/i }));

    fireEvent.click(
      screen.getByRole('button', { name: /open ranked queue from public matchmaking/i })
    );

    expect(screen.getByTestId('login-page')).toBeInTheDocument();
    expect(screen.getByText(/log in to enter ranked matchmaking/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /activate registered/i }));

    expect(screen.getByTestId('ranked-queue-page')).toBeInTheDocument();
    expect(screen.getByTestId('ranked-queue-context')).toHaveTextContent(
      '"playerType":"registered_user"'
    );
  });

  it('opens ranked queue directly from public lobby for a registered session', () => {
    render(<App />);

    fireEvent.click(screen.getAllByRole('button', { name: /^login$/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /activate registered/i }));

    const publicCard = screen.getByTestId('public-lobby-card');
    fireEvent.click(within(publicCard).getByRole('button', { name: /^play$/i }));
    fireEvent.click(
      screen.getByRole('button', { name: /open ranked queue from public matchmaking/i })
    );

    expect(screen.getByTestId('ranked-queue-page')).toBeInTheDocument();
    expect(screen.getByTestId('ranked-queue-context')).toHaveTextContent(
      '"playerType":"registered_user"'
    );
  });
});

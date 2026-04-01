/* Purpose: Cover server-render guards for route parsing and window-safe rendering in App. */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('App coverage guards', () => {
  afterEach(() => {
    vi.resetModules();
    vi.unstubAllGlobals();
  });

  it(
    'renders safely when window is unavailable during server rendering',
    { timeout: 15000 },
    async () => {
    vi.stubGlobal('window', undefined);

    vi.doMock('./services/authClient', () => ({
      logoutPlayer: vi.fn()
    }));
    vi.doMock('./services/matchJoin', () => ({
      joinMatch: vi.fn()
    }));
    vi.doMock('./components/RegisterPage/RegisterPage', () => ({
      RegisterPage() {
        return <section>Register Page</section>;
      }
    }));
    vi.doMock('./pages/auth/LoginPage', () => ({
      LoginPage() {
        return <section>Login Page</section>;
      }
    }));
    vi.doMock('./pages/guest/GuestEntryPage', () => ({
      GuestEntryPage() {
        return <section>Guest Page</section>;
      }
    }));
    vi.doMock('./pages/MatchmakingPage', () => ({
      MatchmakingPage() {
        return <section>Public Lobby Page</section>;
      }
    }));
    vi.doMock('./pages/LobbyPage', () => ({
      LobbyPage() {
        return <section>Private Lobby Page</section>;
      }
    }));
    vi.doMock('./pages/PrivateLobbyInvitePage', () => ({
      PrivateLobbyInvitePage() {
        return <section>Private Invite Page</section>;
      }
    }));
    vi.doMock('./pages/CompetitiveLeaderboardPage', () => ({
      CompetitiveLeaderboardPage() {
        return <section>Leaderboard Page</section>;
      }
    }));
    vi.doMock('./pages/ProfilePage', () => ({
      ProfilePage() {
        return <section>Profile Page</section>;
      }
    }));
    vi.doMock('./pages/practice/SinglePlayerPracticePage', () => ({
      SinglePlayerPracticePage() {
        return <section>Practice Page</section>;
      }
    }));
    vi.doMock('./components/friends/FriendsPanel', () => ({
      FriendsPanel() {
        return <section>Friends Page</section>;
      }
    }));
    vi.doMock('./pages/FriendsDirectMessagesPage', () => ({
      FriendsDirectMessagesPage() {
        return <section>Chats Page</section>;
      }
    }));
    vi.doMock('./components/TurnSubmissionPanel/TurnSubmissionPanel', () => ({
      TurnSubmissionPanel() {
        return <section>Turn Submission Panel</section>;
      }
    }));
    vi.doMock('./components/chain-panel/ChainPanel', () => ({
      ChainPanel() {
        return <section>Chain Panel</section>;
      }
    }));

    const { App } = await import('./App');
    const markup = renderToStaticMarkup(<App />);

    expect(markup).toContain('Public Lobby');
    expect(markup).toContain('Private Lobby');
    expect(markup).toContain('Login');
    expect(markup).toContain('Register');
    }
  );
});

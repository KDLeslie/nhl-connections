/* Purpose: Cover server-only window guards in the App shell. */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('App coverage guards', () => {
  afterEach(() => {
    vi.resetModules();
    vi.unstubAllGlobals();
  });

  it('guards window-dependent effects and invite-opening callbacks during server rendering', async () => {
    vi.stubGlobal('window', undefined);
    vi.doMock('react', async () => {
      const ReactModule = await vi.importActual<typeof import('react')>('react');

      return {
        ...ReactModule,
        useEffect(effect: () => void | (() => void), dependencies?: React.DependencyList) {
          if (Array.isArray(dependencies) && dependencies.length === 0) {
            effect();
          }
        }
      };
    });
    vi.doMock('./components/RegisterPage/RegisterPage', () => ({
      RegisterPage() {
        return <section>Register</section>;
      }
    }));
    vi.doMock('./pages/guest/GuestEntryPage', () => ({
      GuestEntryPage() {
        return <section>Guest</section>;
      }
    }));
    vi.doMock('./pages/PrivateLobbyInvitePage', () => ({
      PrivateLobbyInvitePage() {
        return <section>Invite</section>;
      }
    }));
    vi.doMock('./pages/auth/LoginPage', () => ({
      LoginPage() {
        return <section>Login</section>;
      }
    }));
    vi.doMock('./pages/ProfilePage', () => ({
      ProfilePage() {
        return <section>Profile</section>;
      }
    }));
    vi.doMock('./pages/LobbyPage', () => ({
      LobbyPage() {
        return <section>Private Lobby</section>;
      }
    }));
    vi.doMock('./pages/MatchmakingPage', () => ({
      MatchmakingPage() {
        return <section>Matchmaking</section>;
      }
    }));
    vi.doMock('./components/friends/FriendsPanel', () => ({
      FriendsPanel({
        onLobbyInviteOpened
      }: {
        onLobbyInviteOpened?: (inviteCode: string) => void;
      }) {
        onLobbyInviteOpened?.('INVITE999');
        return <section>Friends</section>;
      }
    }));
    vi.doMock('./pages/FriendsDirectMessagesPage', () => ({
      FriendsDirectMessagesPage() {
        return <section>Direct Messages</section>;
      }
    }));

    const { App } = await import('./App');
    const markup = renderToStaticMarkup(<App />);

    expect(markup).toContain('Friends');
    expect(markup).toContain('Direct Messages');
    expect(markup).toContain('Matchmaking');
  });
});

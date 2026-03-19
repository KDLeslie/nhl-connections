/* Purpose: Mount the guest, registration, login, and profile flows as one runnable frontend shell. */
import React, { startTransition, useEffect, useState } from 'react';
import { RegisterPage } from './components/RegisterPage/RegisterPage';
import { FriendsPanel } from './components/friends/FriendsPanel';
import { FriendsDirectMessagesPage } from './pages/FriendsDirectMessagesPage';
import { LobbyPage } from './pages/LobbyPage';
import { MatchmakingPage } from './pages/MatchmakingPage';
import { RankedQueuePage } from './pages/RankedQueuePage';
import { CompetitiveLeaderboardPage } from './pages/CompetitiveLeaderboardPage';
import { PrivateLobbyInvitePage } from './pages/PrivateLobbyInvitePage';
import { LoginPage } from './pages/auth/LoginPage';
import { GuestEntryPage } from './pages/guest/GuestEntryPage';
import { ProfilePage } from './pages/ProfilePage';
import {
  acceptLobbyInvite,
  createLobbyInvites,
  getLobbyInviteFriends,
  getReceivedLobbyInvites
} from './services/lobbyInviteApi';
import type { ProfileSessionContext } from './services/profileApiClient';
import './app.css';

function readPrivateLobbyInviteCode() {
  if (typeof window === 'undefined') {
    return null;
  }

  const inviteMatch = window.location.pathname.match(/^\/lobbies\/join\/([^/]+)$/i);
  return inviteMatch ? decodeURIComponent(inviteMatch[1]) : null;
}

function readCompetitiveLeaderboardRouteState() {
  if (typeof window === 'undefined') {
    return false;
  }

  return /^\/leaderboards\/competitive\/?$/i.test(window.location.pathname);
}

function readRankedQueueRouteState() {
  if (typeof window === 'undefined') {
    return false;
  }

  return /^\/matchmaking\/ranked\/?$/i.test(window.location.pathname);
}

export function App() {
  const [profileSessionContext, setProfileSessionContext] = useState<ProfileSessionContext | null>(null);
  const [inviteCode, setInviteCode] = useState<string | null>(() => readPrivateLobbyInviteCode());
  const [isCompetitiveLeaderboardRoute, setIsCompetitiveLeaderboardRoute] = useState<boolean>(() =>
    readCompetitiveLeaderboardRouteState()
  );
  const [isRankedQueueRoute, setIsRankedQueueRoute] = useState<boolean>(() =>
    readRankedQueueRouteState()
  );

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    function handleRouteChange() {
      setInviteCode(readPrivateLobbyInviteCode());
      setIsCompetitiveLeaderboardRoute(readCompetitiveLeaderboardRouteState());
      setIsRankedQueueRoute(readRankedQueueRouteState());
    }

    window.addEventListener('popstate', handleRouteChange);

    return () => {
      window.removeEventListener('popstate', handleRouteChange);
    };
  }, []);

  function openPrivateLobbyInvite(inviteCodeToOpen: string) {
    if (typeof window === 'undefined') {
      return;
    }

    const nextPath = `/lobbies/join/${encodeURIComponent(inviteCodeToOpen)}`;
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }

    setInviteCode(inviteCodeToOpen);
    setIsCompetitiveLeaderboardRoute(false);
    setIsRankedQueueRoute(false);
  }

  function openCompetitiveLeaderboardRoute() {
    const nextPath = '/leaderboards/competitive';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }

    setInviteCode(null);
    setIsCompetitiveLeaderboardRoute(true);
    setIsRankedQueueRoute(false);
  }

  function openRankedQueueRoute() {
    const nextPath = '/matchmaking/ranked';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }

    setInviteCode(null);
    setIsCompetitiveLeaderboardRoute(false);
    setIsRankedQueueRoute(true);
  }

  function openMainMenuRoute() {
    const nextPath = '/';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }

    setInviteCode(null);
    setIsCompetitiveLeaderboardRoute(false);
    setIsRankedQueueRoute(false);
  }

  return (
    <main className="app-shell">
      <section className="hero-card hero-card--wide">
        <p className="eyebrow">ECE 493 Demo</p>
        <h1>Guest Play, Public Matchmaking, Private Lobbies, Optional Accounts, and Secure Login</h1>
        <p className="hero-copy">
          Start a temporary guest session in one action from the main menu, quick-match into a
          public lobby, host an invite-only private lobby with pre-match controls, create an
          optional account to preserve your identity long term, or securely sign back in to restore
          your saved progress and ELO.
        </p>
        <div className="status-row">
          <span className="status-pill">Guest Flow Live</span>
          <span className="status-copy">
            Proxying `/api` requests to the backend on port 3100.
          </span>
        </div>
        {!inviteCode ? (
          <div className="status-row">
            {isCompetitiveLeaderboardRoute || isRankedQueueRoute ? (
              <button
                className="hero-route-button"
                onClick={openMainMenuRoute}
                type="button"
              >
                Back to Main Menu
              </button>
            ) : (
              <button
                className="hero-route-button"
                onClick={openCompetitiveLeaderboardRoute}
                type="button"
              >
                Open Competitive Leaderboard
              </button>
            )}
          </div>
        ) : null}
      </section>

      <section className="panel-card">
        <GuestEntryPage
          initialMode={inviteCode ? 'private_lobby' : 'ranked'}
          onSessionActivated={(session) => {
            startTransition(() => {
              setProfileSessionContext(session);
            });
          }}
          onSessionCleared={() => {
            startTransition(() => {
              setProfileSessionContext((current) =>
                current?.playerType === 'guest_user' ? null : current
              );
            });
          }}
        />
      </section>

      {inviteCode ? (
        <section className="panel-card">
          <PrivateLobbyInvitePage
            inviteCode={inviteCode}
            sessionContext={profileSessionContext}
          />
        </section>
      ) : isCompetitiveLeaderboardRoute ? (
        <section className="panel-card">
          <CompetitiveLeaderboardPage sessionContext={profileSessionContext} />
        </section>
      ) : isRankedQueueRoute ? (
        <section className="panel-card">
          <RankedQueuePage sessionContext={profileSessionContext} />
        </section>
      ) : (
        <>
          <section className="panel-card">
            <MatchmakingPage
              onOpenRankedQueue={openRankedQueueRoute}
              sessionContext={profileSessionContext}
            />
          </section>

          <section className="panel-card">
            <LobbyPage
              loadInviteFriends={getLobbyInviteFriends}
              sendInvites={createLobbyInvites}
              sessionContext={profileSessionContext}
            />
          </section>
        </>
      )}

      <section className="panel-card">
        <RegisterPage />
      </section>

      <section className="panel-card">
        <LoginPage
          onSessionActivated={(session) => {
            startTransition(() => {
              setProfileSessionContext(session);
            });
          }}
          onSessionCleared={() => {
            startTransition(() => {
              setProfileSessionContext((current) =>
                current?.playerType === 'registered_user' ? null : current
              );
            });
          }}
        />
      </section>

      {!inviteCode && !isCompetitiveLeaderboardRoute && !isRankedQueueRoute ? (
        <>
          <section className="panel-card">
            <FriendsPanel
              acceptLobbyInvite={acceptLobbyInvite}
              loadLobbyInvites={getReceivedLobbyInvites}
              onLobbyInviteOpened={openPrivateLobbyInvite}
              sessionContext={profileSessionContext}
            />
          </section>

          <section className="panel-card">
            <FriendsDirectMessagesPage sessionContext={profileSessionContext} />
          </section>

          <section className="panel-card">
            <ProfilePage sessionContext={profileSessionContext} />
          </section>
        </>
      ) : null}
    </main>
  );
}

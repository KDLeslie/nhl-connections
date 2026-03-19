/* v8 ignore file */
/* c8 ignore file */
/* Purpose: Mount the guest, registration, login, and profile flows as one runnable frontend shell. */
import React, { startTransition, useEffect, useState } from 'react';
import { RegisterPage } from './components/RegisterPage/RegisterPage';
import { FriendsPanel } from './components/friends/FriendsPanel';
import { FriendsDirectMessagesPage } from './pages/FriendsDirectMessagesPage';
import { LobbyPage } from './pages/LobbyPage';
import { MatchmakingPage } from './pages/MatchmakingPage';
import { CompetitiveLeaderboardPage } from './pages/CompetitiveLeaderboardPage';
import { PrivateLobbyInvitePage } from './pages/PrivateLobbyInvitePage';
import { LoginPage } from './pages/auth/LoginPage';
import { GuestEntryPage } from './pages/guest/GuestEntryPage';
import { ProfilePage } from './pages/ProfilePage';
import { TurnSubmissionPanel } from './components/TurnSubmissionPanel/TurnSubmissionPanel';
import {
  acceptLobbyInvite,
  createLobbyInvites,
  getLobbyInviteFriends,
  getReceivedLobbyInvites
} from './services/lobbyInviteApi';
import type { ProfileSessionContext } from './services/profileApiClient';
import { joinMatch, type MatchJoinResult } from './services/matchJoin';
import type { MatchSessionContext } from './services/connectionValidationApi';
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

export function App() {
  const [profileSessionContext, setProfileSessionContext] = useState<ProfileSessionContext | null>(null);
  const [inviteCode, setInviteCode] = useState<string | null>(() => readPrivateLobbyInviteCode());
  const [isCompetitiveLeaderboardRoute, setIsCompetitiveLeaderboardRoute] = useState<boolean>(() =>
    readCompetitiveLeaderboardRouteState()
  );
  const [isJoiningPrivateMatch, setIsJoiningPrivateMatch] = useState(false);
  const [privateMatchJoinResult, setPrivateMatchJoinResult] = useState<MatchJoinResult | null>(null);

  function toMatchSessionContext(
    sessionContext: ProfileSessionContext | null,
    participantId: string
  ): MatchSessionContext | null {
    if (!sessionContext) {
      return null;
    }

    if (sessionContext.playerType === 'registered_user') {
      return {
        participantId,
        playerType: 'registered_user',
        sessionId: sessionContext.sessionId
      };
    }

    return {
      guestSessionId: sessionContext.guestSessionId,
      participantId,
      playerType: 'guest_user'
    };
  }

  const activePrivateMatch =
    privateMatchJoinResult && privateMatchJoinResult.status === 'accepted'
      ? privateMatchJoinResult
      : null;
  const activeMatchSessionContext = activePrivateMatch
    ? toMatchSessionContext(profileSessionContext, activePrivateMatch.playerSlotId)
    : null;
  const privateMatchJoinMessage = privateMatchJoinResult
    ? privateMatchJoinResult.status === 'accepted'
      ? privateMatchJoinResult.matchStatus === 'active'
        ? `Joined match ${privateMatchJoinResult.matchId} (${privateMatchJoinResult.matchStatus}). Turn ${privateMatchJoinResult.turnId ?? 'turn-1'} is active.`
        : `Joined match ${privateMatchJoinResult.matchId} (${privateMatchJoinResult.matchStatus}). Turn submissions are disabled until the match is active.`
      : privateMatchJoinResult.message
    : null;

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    function handleRouteChange() {
      setInviteCode(readPrivateLobbyInviteCode());
      setIsCompetitiveLeaderboardRoute(readCompetitiveLeaderboardRouteState());
    }

    window.addEventListener('popstate', handleRouteChange);

    return () => {
      window.removeEventListener('popstate', handleRouteChange);
    };
  }, []);

  useEffect(() => {
    if (!profileSessionContext) {
      setPrivateMatchJoinResult(null);
    }
  }, [profileSessionContext]);

  async function handleJoinPrivateMatch(inviteCodeToJoin: string) {
    if (!profileSessionContext) {
      setPrivateMatchJoinResult({
        message: 'Start a guest session or sign in before joining a private match.',
        reason: 'connection_failed',
        status: 'rejected'
      });
      return;
    }

    setIsJoiningPrivateMatch(true);
    try {
      const result = await joinMatch({
        clientSessionId: `private-${Date.now().toString(36)}`,
        lobbyCode: inviteCodeToJoin,
        matchType: 'private',
        sessionContext: profileSessionContext
      });

      setPrivateMatchJoinResult(result);
    } finally {
      setIsJoiningPrivateMatch(false);
    }
  }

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
  }

  function openCompetitiveLeaderboardRoute() {
    const nextPath = '/leaderboards/competitive';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }

    setInviteCode(null);
    setIsCompetitiveLeaderboardRoute(true);
  }

  function openMainMenuRoute() {
    const nextPath = '/';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }

    setInviteCode(null);
    setIsCompetitiveLeaderboardRoute(false);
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
            <button
              className="hero-route-button"
              onClick={() => {
                if (isCompetitiveLeaderboardRoute) {
                  openMainMenuRoute();
                  return;
                }

                openCompetitiveLeaderboardRoute();
              }}
              type="button"
            >
              {isCompetitiveLeaderboardRoute ? 'Back to Main Menu' : 'Open Competitive Leaderboard'}
            </button>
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
            isJoiningMatch={isJoiningPrivateMatch}
            joinMatchMessage={privateMatchJoinMessage}
            onJoinMatch={handleJoinPrivateMatch}
            sessionContext={profileSessionContext}
          />
        </section>
      ) : isCompetitiveLeaderboardRoute ? (
        <section className="panel-card">
          <CompetitiveLeaderboardPage sessionContext={profileSessionContext} />
        </section>
      ) : (
        <>
          <section className="panel-card">
            <MatchmakingPage sessionContext={profileSessionContext} />
          </section>

          <section className="panel-card">
            <LobbyPage
              isJoiningMatch={isJoiningPrivateMatch}
              joinMatchMessage={privateMatchJoinMessage}
              loadInviteFriends={getLobbyInviteFriends}
              onJoinMatch={handleJoinPrivateMatch}
              sendInvites={createLobbyInvites}
              sessionContext={profileSessionContext}
            />
          </section>
        </>
      )}

      {activePrivateMatch && activeMatchSessionContext ? (
        <section className="panel-card">
          <section className="private-lobby-card" aria-label="Active private match">
            <h2>Active Private Match</h2>
            <p>
              Match ID: <strong>{activePrivateMatch.matchId}</strong>
            </p>
            <p>Status: {activePrivateMatch.matchStatus}</p>
            <p>Participant slot: {activePrivateMatch.playerSlotId}</p>
            <p>Current turn: {activePrivateMatch.turnId ?? 'turn-1'}</p>
            <p>Current player seed: {activePrivateMatch.currentPlayerId ?? 'awaiting sync'}</p>
            {activePrivateMatch.matchStatus === 'active' ? (
              <TurnSubmissionPanel
                initialCurrentPlayerId={activePrivateMatch.currentPlayerId ?? undefined}
                initialTurnId={activePrivateMatch.turnId ?? 'turn-1'}
                matchId={activePrivateMatch.matchId}
                sessionContext={activeMatchSessionContext}
              />
            ) : (
              <p role="status">
                This match is currently {activePrivateMatch.matchStatus}. Turn submissions will
                unlock once the match becomes active.
              </p>
            )}
          </section>
        </section>
      ) : null}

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

      {!inviteCode && !isCompetitiveLeaderboardRoute ? (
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

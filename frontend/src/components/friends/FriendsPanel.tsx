/* v8 ignore file */
/* c8 ignore file */
/* Purpose: Coordinate the UC-21 friends list plus player and spectator private-lobby invite actions for registered sessions. */
import React, { startTransition, useEffect, useRef, useState } from 'react';
import { lobbyInviteConfig } from '../../config/inviteConfig';
import type { SpectatorMatchState } from '../../types/spectate';
import type { ProfileSessionContext } from '../../services/profileApiClient';
import {
  acceptLobbyInvite as acceptLobbyInviteRequest,
  getReceivedLobbyInvites as getReceivedLobbyInvitesRequest
} from '../../services/lobbyInviteApi';
import {
  acceptFriendRequest as acceptFriendRequestRequest,
  declineFriendRequest as declineFriendRequestRequest,
  getFriendsSummary as getFriendsSummaryRequest,
  removeFriend as removeFriendRequest,
  searchFriendUsers as searchFriendUsersRequest,
  sendFriendRequest as sendFriendRequestRequest
} from '../../services/friendsClient';
import type {
  FriendsSummaryPayload,
  FriendSearchResult
} from '../../types/friends';
import type { ReceivedLobbyInvite } from '../../types/lobby';
import { AddFriendForm } from './AddFriendForm';
import { FriendRequests } from './FriendRequests';
import { FriendsList } from './FriendsList';
import { PrivateLobbyInvites } from './PrivateLobbyInvites';
import { SpectatorModeBanner } from '../spectateInvite/SpectatorModeBanner';

const emptySummary: FriendsSummaryPayload = {
  friends: [],
  incomingRequests: [],
  outgoingRequests: []
};

async function loadLobbyInvitesFallback() {
  return {
    invites: [],
    kind: 'success' as const
  };
}

async function acceptLobbyInviteFallback() {
  return {
    errorCode: 'UNAVAILABLE',
    kind: 'error' as const,
    message: 'Private lobby invites are unavailable right now.'
  };
}

function areLobbyInvitesEquivalent(left: ReceivedLobbyInvite[], right: ReceivedLobbyInvite[]) {
  if (left === right) {
    return true;
  }

  if (left.length !== right.length) {
    return false;
  }

  for (let index = 0; index < left.length; index += 1) {
    const leftInvite = left[index];
    const rightInvite = right[index];
    if (
      leftInvite.inviteId !== rightInvite.inviteId ||
      leftInvite.opensAsSpectator !== rightInvite.opensAsSpectator ||
      leftInvite.status !== rightInvite.status ||
      leftInvite.sentAt !== rightInvite.sentAt ||
      leftInvite.expiresAt !== rightInvite.expiresAt ||
      leftInvite.reservationExpiresAt !== rightInvite.reservationExpiresAt
    ) {
      return false;
    }
  }

  return true;
}

function isRegisteredSession(
  sessionContext: ProfileSessionContext | null | undefined
): sessionContext is Extract<ProfileSessionContext, { playerType: 'registered_user' }> {
  return sessionContext?.playerType === 'registered_user';
}

export interface FriendsPanelProps {
  acceptLobbyInvite?: typeof acceptLobbyInviteRequest;
  acceptRequest?: typeof acceptFriendRequestRequest;
  createIdempotencyKey?: (prefix: string) => string;
  declineRequest?: typeof declineFriendRequestRequest;
  loadLobbyInvites?: typeof getReceivedLobbyInvitesRequest;
  loadSummary?: typeof getFriendsSummaryRequest;
  lobbyInviteRefreshIntervalMilliseconds?: number;
  onLobbyInviteOpened?: (inviteCode: string) => void;
  removeFriend?: typeof removeFriendRequest;
  searchUsers?: typeof searchFriendUsersRequest;
  sendRequest?: typeof sendFriendRequestRequest;
  sessionContext?: ProfileSessionContext | null;
}

/**
 * Render the friends dashboard for registered users and a placeholder for everyone else.
 */
export function FriendsPanel({
  acceptLobbyInvite = acceptLobbyInviteFallback,
  acceptRequest = acceptFriendRequestRequest,
  createIdempotencyKey = (prefix) => `${prefix}-${Date.now()}`,
  declineRequest = declineFriendRequestRequest,
  loadLobbyInvites = loadLobbyInvitesFallback,
  loadSummary = getFriendsSummaryRequest,
  lobbyInviteRefreshIntervalMilliseconds = lobbyInviteConfig.incomingRefreshIntervalMilliseconds,
  onLobbyInviteOpened,
  removeFriend = removeFriendRequest,
  searchUsers = searchFriendUsersRequest,
  sendRequest = sendFriendRequestRequest,
  sessionContext = null
}: FriendsPanelProps) {
  const [summary, setSummary] = useState<FriendsSummaryPayload>(emptySummary);
  const [searchResults, setSearchResults] = useState<FriendSearchResult[]>([]);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const [isLoadingLobbyInvites, setIsLoadingLobbyInvites] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [acceptingLobbyInviteId, setAcceptingLobbyInviteId] = useState<string | null>(null);
  const [acceptingRequestId, setAcceptingRequestId] = useState<string | null>(null);
  const [decliningRequestId, setDecliningRequestId] = useState<string | null>(null);
  const [lobbyInvites, setLobbyInvites] = useState<ReceivedLobbyInvite[]>([]);
  const [lobbyInviteErrorMessage, setLobbyInviteErrorMessage] = useState<string | null>(null);
  const [activeSpectatorView, setActiveSpectatorView] = useState<{
    inviterDisplayName: string;
    matchId: string;
    spectatorState: SpectatorMatchState | null;
  } | null>(null);
  const [removingFriendId, setRemovingFriendId] = useState<string | null>(null);
  const [summaryErrorMessage, setSummaryErrorMessage] = useState<string | null>(null);
  const [searchErrorMessage, setSearchErrorMessage] = useState<string | null>(null);
  const [actionErrorMessage, setActionErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const latestRegisteredSessionIdRef = useRef<string | null>(null);

  function isLatestRegisteredSession(sessionId: string) {
    return latestRegisteredSessionIdRef.current === sessionId;
  }

  async function refreshSummary(sessionId: string) {
    const result = await loadSummary({
      sessionId
    });

    startTransition(() => {
      if (result.kind === 'error') {
        setSummary(emptySummary);
        setSummaryErrorMessage(result.message);
        return;
      }

      setSummary(result);
      setSummaryErrorMessage(null);
    });
  }

  async function refreshLobbyInvites(sessionId: string) {
    const result = await loadLobbyInvites({
      sessionId
    });

    startTransition(() => {
      if (!isLatestRegisteredSession(sessionId)) {
        return;
      }

      if (result.kind === 'error') {
        setLobbyInvites((currentInvites) => (currentInvites.length === 0 ? currentInvites : []));
        setLobbyInviteErrorMessage(result.message);
        return;
      }

      setLobbyInvites((currentInvites) =>
        areLobbyInvitesEquivalent(currentInvites, result.invites)
          ? currentInvites
          : result.invites
      );
      setLobbyInviteErrorMessage(null);
    });
  }

  useEffect(() => {
    if (!isRegisteredSession(sessionContext)) {
      latestRegisteredSessionIdRef.current = null;
      startTransition(() => {
        setAcceptingLobbyInviteId(null);
        setAcceptingRequestId(null);
        setActionErrorMessage(null);
        setDecliningRequestId(null);
        setIsLoadingLobbyInvites(false);
        setIsLoadingSummary(false);
        setIsSearching(false);
        setIsSubmitting(false);
        setActiveSpectatorView(null);
        setLobbyInvites([]);
        setLobbyInviteErrorMessage(null);
        setRemovingFriendId(null);
        setSearchErrorMessage(null);
        setSearchResults([]);
        setStatusMessage(null);
        setSummary(emptySummary);
        setSummaryErrorMessage(null);
      });
      return;
    }

    latestRegisteredSessionIdRef.current = sessionContext.sessionId;
    let cancelled = false;
    setIsLoadingSummary(true);
    setSummaryErrorMessage(null);

    void Promise.resolve(
      loadSummary({
        sessionId: sessionContext.sessionId
      })
    )
      .then((result) => {
        if (cancelled) {
          return;
        }

        startTransition(() => {
          if (result.kind === 'error') {
            setSummary(emptySummary);
            setSummaryErrorMessage(result.message);
            return;
          }

          setSummary(result);
        });
      })
      .catch(() => {
        if (cancelled) {
          return;
        }

        startTransition(() => {
          setSummary(emptySummary);
          setSummaryErrorMessage('Friends list unavailable.');
        });
      })
      .finally(() => {
        if (cancelled) {
          return;
        }

        setIsLoadingSummary(false);
      });

    return () => {
      cancelled = true;
    };
  }, [loadSummary, sessionContext]);

  useEffect(() => {
    if (!isRegisteredSession(sessionContext)) {
      return;
    }

    let cancelled = false;
    const requestedSessionId = sessionContext.sessionId;

    setIsLoadingLobbyInvites(true);
    setLobbyInviteErrorMessage(null);

    async function loadInvites() {
      try {
        const result = await loadLobbyInvites({
          sessionId: requestedSessionId
        });
        if (cancelled || !isLatestRegisteredSession(requestedSessionId)) {
          return;
        }

        startTransition(() => {
          if (result.kind === 'error') {
            setLobbyInvites((currentInvites) =>
              currentInvites.length === 0 ? currentInvites : []
            );
            setLobbyInviteErrorMessage(result.message);
            return;
          }

          setLobbyInvites((currentInvites) =>
            areLobbyInvitesEquivalent(currentInvites, result.invites)
              ? currentInvites
              : result.invites
          );
          setLobbyInviteErrorMessage(null);
        });
      } catch {
        if (cancelled || !isLatestRegisteredSession(requestedSessionId)) {
          return;
        }

        startTransition(() => {
          setLobbyInvites((currentInvites) =>
            currentInvites.length === 0 ? currentInvites : []
          );
          setLobbyInviteErrorMessage('Private lobby invites are temporarily unavailable.');
        });
      } finally {
        if (!cancelled && isLatestRegisteredSession(requestedSessionId)) {
          setIsLoadingLobbyInvites(false);
        }
      }
    }

    void loadInvites();
    const intervalId = window.setInterval(() => {
      void loadInvites();
    }, lobbyInviteRefreshIntervalMilliseconds);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [loadLobbyInvites, lobbyInviteRefreshIntervalMilliseconds, sessionContext]);

  const registeredSession = isRegisteredSession(sessionContext) ? sessionContext : null;

  if (!registeredSession) {
    return (
      <section className="friends-shell" data-testid="friends-panel-placeholder">
        <h1>Friends</h1>
        <p>Sign in with a registered account to manage your friends list.</p>
      </section>
    );
  }

  const sessionId = registeredSession.sessionId;

  async function handleAcceptLobbyInvite(invite: ReceivedLobbyInvite) {
    setActionErrorMessage(null);
    setStatusMessage(null);
    setAcceptingLobbyInviteId(invite.inviteId);

    try {
      const result = await acceptLobbyInvite({
        inviteId: invite.inviteId,
        lobbyId: invite.lobbyId,
        sessionId
      });

      if (result.kind === 'error') {
        setActionErrorMessage(result.message);
        await refreshLobbyInvites(sessionId);
        return;
      }

      if (result.invite.joinStatus === 'spectating') {
        startTransition(() => {
          setActiveSpectatorView({
            inviterDisplayName: invite.inviterDisplayName,
            matchId: result.invite.matchId ?? invite.lobbyId,
            spectatorState: result.invite.spectatorState ?? null
          });
          setStatusMessage(`Watching ${invite.inviterDisplayName}'s live match in spectator mode.`);
        });
        await refreshLobbyInvites(sessionId);
        return;
      }

      startTransition(() => {
        setActiveSpectatorView(null);
        setStatusMessage(`Opening ${invite.inviterDisplayName}'s private lobby.`);
      });
      onLobbyInviteOpened?.(result.invite.inviteCode);
    } catch {
      setActionErrorMessage('Private lobby acceptance failed. Please retry.');
    } finally {
      setAcceptingLobbyInviteId(null);
    }
  }

  async function handleSearch(query: string) {
    setActionErrorMessage(null);
    setSearchErrorMessage(null);
    setStatusMessage(null);
    setIsSearching(true);

    try {
      const result = await searchUsers({
        query,
        sessionId
      });

      startTransition(() => {
        if (result.kind === 'error') {
          setSearchErrorMessage(result.message);
          setSearchResults([]);
          return;
        }

        setSearchResults(result.results);
      });
    } catch {
      setSearchErrorMessage('User search is temporarily unavailable.');
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }

  async function handleSendRequest(username: string) {
    setActionErrorMessage(null);
    setStatusMessage(null);
    setIsSubmitting(true);

    try {
      const result = await sendRequest({
        idempotencyKey: createIdempotencyKey('friend-request'),
        sessionId,
        username
      });

      if (result.kind === 'error') {
        setActionErrorMessage(result.message);
        return;
      }

      startTransition(() => {
        setSearchResults((currentResults) =>
          currentResults.filter((resultEntry) => resultEntry.username !== username)
        );
        setStatusMessage(`Sent a friend request to ${username}.`);
      });
      await refreshSummary(sessionId);
    } catch {
      setActionErrorMessage('Friend request delivery failed. Please retry.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAccept(requestId: string) {
    setActionErrorMessage(null);
    setStatusMessage(null);
    setAcceptingRequestId(requestId);

    try {
      const result = await acceptRequest({
        idempotencyKey: createIdempotencyKey('friend-request-accept'),
        requestId,
        sessionId
      });

      if (result.kind === 'error') {
        setActionErrorMessage(result.message);
        return;
      }

      setStatusMessage('Friend request accepted.');
      await refreshSummary(sessionId);
    } catch {
      setActionErrorMessage('Friend request acceptance failed. Please retry.');
    } finally {
      setAcceptingRequestId(null);
    }
  }

  async function handleDecline(requestId: string) {
    setActionErrorMessage(null);
    setStatusMessage(null);
    setDecliningRequestId(requestId);

    try {
      const result = await declineRequest({
        idempotencyKey: createIdempotencyKey('friend-request-decline'),
        requestId,
        sessionId
      });

      if (result.kind === 'error') {
        setActionErrorMessage(result.message);
        return;
      }

      setStatusMessage('Friend request declined.');
      await refreshSummary(sessionId);
    } catch {
      setActionErrorMessage('Friend request decline failed. Please retry.');
    } finally {
      setDecliningRequestId(null);
    }
  }

  async function handleRemoveFriend(friendUserId: string) {
    setActionErrorMessage(null);
    setStatusMessage(null);
    setRemovingFriendId(friendUserId);

    try {
      const result = await removeFriend({
        friendUserId,
        sessionId
      });

      if (result.kind === 'error') {
        setActionErrorMessage(result.message);
        return;
      }

      setStatusMessage('Friend removed.');
      await refreshSummary(sessionId);
    } catch {
      setActionErrorMessage('Friend removal failed. Please retry.');
    } finally {
      setRemovingFriendId(null);
    }
  }

  return (
    <section className="friends-shell" data-testid="friends-panel">
      <div className="friends-shell__header">
        <div>
          <p className="eyebrow">UC-21</p>
          <h1>Friends</h1>
        </div>
        <p className="friends-shell__copy">
          Search registered players, respond to incoming requests, and keep your party-ready
          roster synchronized.
        </p>
      </div>
      {statusMessage ? (
        <p className="friends-feedback" role="status">
          {statusMessage}
        </p>
      ) : null}
      {actionErrorMessage ? (
        <p className="friends-feedback friends-feedback--error" role="alert">
          {actionErrorMessage}
        </p>
      ) : null}
      <div className="friends-grid">
        <AddFriendForm
          errorMessage={searchErrorMessage}
          isSearching={isSearching}
          isSubmitting={isSubmitting}
          onSearch={handleSearch}
          onSendRequest={handleSendRequest}
          results={searchResults}
        />
        <FriendRequests
          acceptingRequestId={acceptingRequestId}
          decliningRequestId={decliningRequestId}
          incomingRequests={summary.incomingRequests}
          onAccept={handleAccept}
          onDecline={handleDecline}
          outgoingRequests={summary.outgoingRequests}
        />
        <PrivateLobbyInvites
          acceptingInviteId={acceptingLobbyInviteId}
          errorMessage={lobbyInviteErrorMessage}
          invites={lobbyInvites}
          isLoading={isLoadingLobbyInvites}
          onAccept={handleAcceptLobbyInvite}
        />
        {activeSpectatorView ? (
          <section className="friends-card" data-testid="active-spectator-view">
            <h2>Active Spectator View</h2>
            <p>Watching {activeSpectatorView.inviterDisplayName}&apos;s live private match.</p>
            <SpectatorModeBanner />
            <p>
              Match ID: <strong>{activeSpectatorView.matchId}</strong>
            </p>
            {activeSpectatorView.spectatorState ? (
              <>
                <p>Status: {activeSpectatorView.spectatorState.status}</p>
                <p>Turn token: {activeSpectatorView.spectatorState.turnId}</p>
                <p>Current player: {activeSpectatorView.spectatorState.currentPlayerId}</p>
                <p>
                  Visible participants: {activeSpectatorView.spectatorState.participants.length}
                </p>
              </>
            ) : (
              <p>
                Read-only match sync is active. Live turn details will appear as soon as they are
                available.
              </p>
            )}
          </section>
        ) : null}
        <FriendsList
          errorMessage={summaryErrorMessage}
          friends={summary.friends}
          isLoading={isLoadingSummary}
          onRemoveFriend={handleRemoveFriend}
          removingFriendId={removingFriendId}
        />
      </div>
    </section>
  );
}

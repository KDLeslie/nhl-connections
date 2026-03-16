/* Purpose: Render the UC-21 incoming and outgoing friend request inbox with response actions. */
import React from 'react';
import type {
  IncomingFriendRequestSummary,
  OutgoingFriendRequestSummary
} from '../../types/friends';

export interface FriendRequestsProps {
  acceptingRequestId?: string | null;
  decliningRequestId?: string | null;
  errorMessage?: string | null;
  incomingRequests: IncomingFriendRequestSummary[];
  onAccept?: (requestId: string) => void | Promise<void>;
  onDecline?: (requestId: string) => void | Promise<void>;
  outgoingRequests: OutgoingFriendRequestSummary[];
}

/**
 * Render incoming and outgoing friend requests for the current player.
 */
export function FriendRequests({
  acceptingRequestId = null,
  decliningRequestId = null,
  errorMessage = null,
  incomingRequests,
  onAccept,
  onDecline,
  outgoingRequests
}: FriendRequestsProps) {
  if (incomingRequests.length === 0 && outgoingRequests.length === 0) {
    return (
      <section className="friends-card" data-testid="friend-requests-empty">
        <h2>Friend Requests</h2>
        <p>No pending friend requests right now.</p>
        {errorMessage ? <p role="alert">{errorMessage}</p> : null}
      </section>
    );
  }

  return (
    <section className="friends-card" data-testid="friend-requests">
      <h2>Friend Requests</h2>
      {incomingRequests.length > 0 ? (
        <>
          <h3>Incoming</h3>
          <ul className="friend-requests-list">
            {incomingRequests.map((request) => (
              <li className="friend-requests-list__row" key={request.requestId}>
                <div>
                  <p className="friend-requests-list__name">{request.username}</p>
                  <p>Expires {new Date(request.expiresAt).toLocaleString()}</p>
                </div>
                <div className="friend-requests-list__actions">
                  <button
                    disabled={acceptingRequestId === request.requestId || decliningRequestId === request.requestId}
                    onClick={() => {
                      void onAccept?.(request.requestId);
                    }}
                    type="button"
                  >
                    {acceptingRequestId === request.requestId ? 'Accepting...' : 'Accept'}
                  </button>
                  <button
                    disabled={acceptingRequestId === request.requestId || decliningRequestId === request.requestId}
                    onClick={() => {
                      void onDecline?.(request.requestId);
                    }}
                    type="button"
                  >
                    {decliningRequestId === request.requestId ? 'Declining...' : 'Decline'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {outgoingRequests.length > 0 ? (
        <>
          <h3>Outgoing</h3>
          <ul className="friend-requests-list">
            {outgoingRequests.map((request) => (
              <li className="friend-requests-list__row" key={request.requestId}>
                <div>
                  <p className="friend-requests-list__name">{request.username}</p>
                  <p>Pending until {new Date(request.expiresAt).toLocaleString()}</p>
                </div>
                <span className="friend-requests-list__pending">Awaiting response</span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {errorMessage ? <p role="alert">{errorMessage}</p> : null}
    </section>
  );
}


/* Purpose: Capture UC-20 spectator connection state and synchronized read-only match context. */
import { randomUUID } from 'node:crypto';

export const SPECTATOR_SESSION_STATUS = Object.freeze({
  ACTIVE: 'active',
  CLOSED: 'closed',
  CONNECTING: 'connecting',
  FAILED: 'failed'
});

/**
 * Create a stable spectator-session record.
 * @param {{
 *   connectedAt?: string | null,
 *   connectionId?: string,
 *   disconnectedAt?: string | null,
 *   matchId: string,
 *   sessionId?: string,
 *   spectatorUserId: string,
 *   status?: 'active' | 'closed' | 'connecting' | 'failed',
 *   synchronizedAt?: string | null,
 *   synchronizedState?: Record<string, unknown> | null
 * }} options
 */
export function createSpectatorSessionRecord({
  connectedAt = null,
  connectionId,
  disconnectedAt = null,
  matchId,
  sessionId = randomUUID(),
  spectatorUserId,
  status = SPECTATOR_SESSION_STATUS.CONNECTING,
  synchronizedAt = null,
  synchronizedState = null
}) {
  const resolvedConnectionId = connectionId ?? `spectator:${matchId}:${spectatorUserId}:${sessionId}`;

  return {
    connectedAt,
    connectionId: resolvedConnectionId,
    disconnectedAt,
    matchId,
    sessionId,
    spectatorUserId,
    status,
    synchronizedAt,
    synchronizedState
  };
}

/**
 * Return true when the spectator session is currently active.
 * @param {{ status: string }} spectatorSession
 */
export function isActiveSpectatorSession(spectatorSession) {
  return spectatorSession.status === SPECTATOR_SESSION_STATUS.ACTIVE;
}

/* Purpose: Build deterministic UC-42 fixture data for sync state, sessions, and diagnostics tests. */
import { ROLES } from '../../src/security/roles.js';

export function createUc42Fixture(overrides = {}) {
  const matchId = overrides.matchId ?? 'match-uc42';
  const participantId = overrides.participantId ?? 'participant-1';
  const opponentId = overrides.opponentId ?? 'participant-2';

  return {
    adminHeaders: {
      'x-player-role': ROLES.ADMIN
    },
    guestHeaders: {
      'x-guest-session-id': 'guest-session-1',
      'x-match-participant-id': participantId,
      'x-player-role': ROLES.GUEST_USER
    },
    matchId,
    participantId,
    registeredHeaders: {
      'x-match-participant-id': participantId,
      'x-session-id': 'session-1'
    },
    sessions: {
      guest: {
        guestSessionId: 'guest-session-1',
        playerId: participantId,
        role: ROLES.GUEST_USER,
        status: 'active'
      },
      registered: {
        accountId: 'account-1',
        role: ROLES.REGISTERED_USER,
        sessionId: 'session-1',
        status: 'active'
      }
    },
    state: {
      currentTurnOwnerId: participantId,
      matchId,
      stateVersion: 1,
      timerRemainingMs: 20_000,
      turnIndex: 1,
      updatedAt: '2026-03-25T18:00:00.000Z'
    },
    unauthorizedHeaders: {},
    wrongParticipantHeaders: {
      'x-match-participant-id': opponentId,
      'x-session-id': 'session-1'
    }
  };
}

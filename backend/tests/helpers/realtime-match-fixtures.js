/* Purpose: Seed reusable UC-40 realtime match sessions, actors, and request headers for tests. */
import { seedGuestSession, seedRegisteredAccount, seedSession } from './auth-fixtures.js';
import { createTestApp, createFakeClock } from './test-app.js';

/**
 * Build one UC-40 realtime harness with seeded participants and an active match.
 * @param {{
 *   guestParticipant?: boolean,
 *   now?: string
 * }} options
 */
export async function createRealtimeMatchHarness(options = {}) {
  const fakeClock = createFakeClock(options.now ?? '2026-03-25T12:00:00.000Z');
  const { app, context } = createTestApp({
    now: () => fakeClock.now()
  });

  const hostAccount = await seedRegisteredAccount(context, {
    suffix: 'uc40-host'
  });
  const hostSession = seedSession(context, {
    accountId: hostAccount.accountId,
    sessionId: 'uc40-host-session'
  });
  const guestSession = seedGuestSession(context, {
    guestSessionId: 'uc40-guest-session'
  });

  const participants = [
    {
      accountId: hostAccount.accountId,
      displayName: 'Player Host',
      participantId: 'participant-host',
      role: 'registered_user'
    },
    {
      displayName: 'Player Guest',
      guestSessionId: guestSession.guestSessionId,
      participantId: 'participant-guest',
      role: 'guest_user'
    }
  ];

  context.realtimeMatch.services.realtimeMatchService.createMatch({
    matchId: 'match-uc40',
    participants,
    turnOwnerParticipantId: 'participant-host'
  });

  return {
    app,
    clock: fakeClock,
    context,
    headers: {
      admin(participantId = 'participant-host') {
        return {
          'x-match-participant-id': participantId,
          'x-player-role': 'admin'
        };
      },
      guest(participantId = 'participant-guest') {
        return {
          'x-guest-session-id': guestSession.guestSessionId,
          'x-match-participant-id': participantId,
          'x-player-role': 'guest_user'
        };
      },
      registered(participantId = 'participant-host') {
        return {
          'x-match-participant-id': participantId,
          'x-session-id': hostSession.sessionId
        };
      }
    },
    matchId: 'match-uc40'
  };
}

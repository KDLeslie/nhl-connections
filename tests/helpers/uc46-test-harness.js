/* Purpose: Seed UC-46 matches, sessions, and disconnect handling context for tests. */
import { seedRegisteredAccount, seedSession, seedGuestSession } from '../../backend/tests/helpers/auth-fixtures.js';
import { startTestServer } from '../../backend/tests/helpers/http.js';
import { createFakeClock, createTestApp } from '../../backend/tests/helpers/test-app.js';
import { guestMatchHeaders, registeredMatchHeaders } from '../../backend/tests/helpers/validation-fixtures.js';

const MATCH_ID = 'match-uc46';
const PARTICIPANT_A_ID = 'participant-a';
const PARTICIPANT_B_ID = 'participant-b';

export async function createUc46Harness({
  initialTimestamp = '2026-04-01T12:00:00.000Z',
  useGuestOpponent = false
} = {}) {
  const clock = createFakeClock(initialTimestamp);
  const { app, context } = createTestApp({
    now: () => clock.now()
  });
  const server = await startTestServer(app);

  const participantAAccount = await seedRegisteredAccount(context, {
    suffix: 'uc46-a'
  });
  const participantASession = seedSession(context, {
    accountId: participantAAccount.accountId,
    sessionId: 'session-uc46-a'
  });
  const participantA = {
    accountId: participantAAccount.accountId,
    participantId: PARTICIPANT_A_ID,
    role: 'registered_user'
  };

  let participantB;
  let participantBHeaders;
  if (useGuestOpponent) {
    const guestSession = seedGuestSession(context, {
      guestSessionId: 'guest-uc46-b'
    });
    participantB = {
      guestSessionId: guestSession.guestSessionId,
      participantId: PARTICIPANT_B_ID,
      role: 'guest_user'
    };
    participantBHeaders = guestMatchHeaders({
      guestSessionId: guestSession.guestSessionId,
      participantId: PARTICIPANT_B_ID
    });
  } else {
    const participantBAccount = await seedRegisteredAccount(context, {
      suffix: 'uc46-b'
    });
    const participantBSession = seedSession(context, {
      accountId: participantBAccount.accountId,
      sessionId: 'session-uc46-b'
    });
    participantB = {
      accountId: participantBAccount.accountId,
      participantId: PARTICIPANT_B_ID,
      role: 'registered_user'
    };
    participantBHeaders = registeredMatchHeaders({
      participantId: PARTICIPANT_B_ID,
      sessionId: participantBSession.sessionId
    });
  }

  const participants = [participantA, participantB];
  context.realtimeMatch.services.realtimeMatchService.createMatch({
    matchId: MATCH_ID,
    participants,
    timerRemainingMs: 30_000,
    turnOwnerParticipantId: PARTICIPANT_A_ID
  });

  return {
    adminHeaders: {
      'x-player-role': 'admin'
    },
    app,
    clock,
    close: async () => server.close(),
    context,
    matchId: MATCH_ID,
    participantAHeaders: registeredMatchHeaders({
      participantId: PARTICIPANT_A_ID,
      sessionId: participantASession.sessionId
    }),
    participantAId: PARTICIPANT_A_ID,
    participantBHeaders,
    participantBId: PARTICIPANT_B_ID
  };
}

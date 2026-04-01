/* Purpose: Seed reusable UC-26 match rating fixtures for contract and integration tests. */
import {
  seedGuestSession,
  seedRegisteredAccount,
  seedSession
} from '../../backend/tests/helpers/auth-fixtures.js';
import { startTestServer } from '../../backend/tests/helpers/http.js';
import { createTestApp } from '../../backend/tests/helpers/test-app.js';

export const UC26_MATCH_ID = 'match-uc26';

/**
 * Create one reusable UC-26 harness with registered, guest, and admin identities.
 * @param {{
 *   matchId?: string,
 *   playerOneElo?: number,
 *   playerTwoElo?: number,
 *   playerOneProfile?: boolean,
 *   playerTwoProfile?: boolean,
 *   testControls?: Record<string, unknown>
 * }} options
 */
export async function createUc26Harness({
  matchId = UC26_MATCH_ID,
  playerOneElo = 1600,
  playerTwoElo = 1400,
  playerOneProfile = true,
  playerTwoProfile = true,
  testControls = {}
} = {}) {
  const { app, context } = createTestApp({ testControls });
  const server = await startTestServer(app);

  const playerOne = await seedRegisteredAccount(context, {
    accountId: 'account-uc26-alpha',
    createProfile: playerOneProfile,
    eloRating: playerOneElo,
    suffix: 'uc26-alpha',
    username: 'uc26_alpha'
  });
  const playerTwo = await seedRegisteredAccount(context, {
    accountId: 'account-uc26-bravo',
    createProfile: playerTwoProfile,
    eloRating: playerTwoElo,
    suffix: 'uc26-bravo',
    username: 'uc26_bravo'
  });
  const nonParticipant = await seedRegisteredAccount(context, {
    accountId: 'account-uc26-other',
    createProfile: true,
    eloRating: 1200,
    suffix: 'uc26-other',
    username: 'uc26_other'
  });
  const adminAccount = await seedRegisteredAccount(context, {
    accountId: 'account-uc26-admin',
    createProfile: false,
    role: 'admin',
    suffix: 'uc26-admin',
    username: 'uc26_admin'
  });

  const playerOneSession = seedSession(context, {
    accountId: playerOne.accountId,
    sessionId: 'session-uc26-alpha'
  });
  const playerTwoSession = seedSession(context, {
    accountId: playerTwo.accountId,
    sessionId: 'session-uc26-bravo'
  });
  const nonParticipantSession = seedSession(context, {
    accountId: nonParticipant.accountId,
    sessionId: 'session-uc26-other'
  });
  const adminSession = seedSession(context, {
    accountId: adminAccount.accountId,
    role: 'admin',
    sessionId: 'session-uc26-admin'
  });
  const guestSession = seedGuestSession(context, {
    guestSessionId: 'guest-uc26-viewer'
  });

  function buildProcessPayload({
    authoritativeResultId = 'result-uc26',
    resultStatus = 'finalized_valid',
    participants = [playerOne.accountId, playerTwo.accountId],
    winnerAccountId = playerOne.accountId
  } = {}) {
    return {
      authoritativeResultId,
      participants,
      resultStatus,
      winnerAccountId
    };
  }

  return {
    adminAccount,
    adminHeaders: {
      'x-session-id': adminSession.sessionId
    },
    app,
    buildProcessPayload,
    close: async () => server.close(),
    context,
    guestHeaders: {
      'x-guest-session-id': guestSession.guestSessionId,
      'x-player-role': 'guest_user'
    },
    matchId,
    nonParticipant,
    nonParticipantHeaders: {
      'x-session-id': nonParticipantSession.sessionId
    },
    playerOne,
    playerOneHeaders: {
      'x-session-id': playerOneSession.sessionId
    },
    playerTwo,
    playerTwoHeaders: {
      'x-session-id': playerTwoSession.sessionId
    },
    systemHeaders: {
      'x-player-role': 'backend_service'
    }
  };
}

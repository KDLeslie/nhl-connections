/* Purpose: Seed reusable UC-44 validation, retry, and reconnect state for contract and integration tests. */

import { seedRegisteredAccount, seedSession, seedGuestSession } from '../../backend/tests/helpers/auth-fixtures.js';
import { startTestServer } from '../../backend/tests/helpers/http.js';
import {
  createEdmontonPlayerRecords,
  createValidRelationshipBatch
} from '../../backend/tests/helpers/graph-fixtures.js';
import { createFakeClock, createTestApp } from '../../backend/tests/helpers/test-app.js';
import {
  guestMatchHeaders,
  registeredMatchHeaders,
  seedValidationMatch
} from '../../backend/tests/helpers/validation-fixtures.js';

const MATCH_ID = 'match-uc44';
const SUBMITTER_PARTICIPANT_ID = 'participant-submitter';
const OPPONENT_PARTICIPANT_ID = 'participant-opponent';

export function createUc44SubmissionPayload(overrides = {}) {
  return {
    submissionId: overrides.submissionId ?? 'submission-uc44',
    submittedPlayerText: overrides.submittedPlayerText ?? 'Leon Draisaitl',
    turnId: overrides.turnId ?? 'turn-1'
  };
}

export async function createUc44Harness({
  blockedPlayerPolicies = [],
  chainPlayerIds,
  initialTimestamp = '2026-03-27T18:00:00.000Z',
  useGuestSubmitter = false,
  validationUnavailable = false
} = {}) {
  const clock = createFakeClock(initialTimestamp);
  const { app, context } = createTestApp({
    now: () => clock.now()
  });
  const server = await startTestServer(app);

  context.graph.ingestionService.submitBatch(
    createValidRelationshipBatch({
      playerRecords: createEdmontonPlayerRecords()
    })
  );

  const opponentAccount = await seedRegisteredAccount(context, {
    suffix: 'uc44-opponent'
  });
  const opponentSession = seedSession(context, {
    accountId: opponentAccount.accountId,
    sessionId: 'session-uc44-opponent'
  });

  const submitter =
    useGuestSubmitter
      ? {
          headers: guestMatchHeaders({
            guestSessionId: seedGuestSession(context, {
              guestSessionId: 'guest-uc44-submitter'
            }).guestSessionId,
            participantId: SUBMITTER_PARTICIPANT_ID
          }),
          participant: {
            guestSessionId: 'guest-uc44-submitter',
            participantId: SUBMITTER_PARTICIPANT_ID,
            role: 'guest_user'
          }
        }
      : await (async () => {
          const submitterAccount = await seedRegisteredAccount(context, {
            suffix: 'uc44-submitter'
          });
          const submitterSession = seedSession(context, {
            accountId: submitterAccount.accountId,
            sessionId: 'session-uc44-submitter'
          });

          return {
            account: submitterAccount,
            headers: registeredMatchHeaders({
              participantId: SUBMITTER_PARTICIPANT_ID,
              sessionId: submitterSession.sessionId
            }),
            participant: {
              accountId: submitterAccount.accountId,
              participantId: SUBMITTER_PARTICIPANT_ID,
              role: 'registered_user'
            },
            session: submitterSession
          };
        })();

  const participants = [
    submitter.participant,
    {
      accountId: opponentAccount.accountId,
      participantId: OPPONENT_PARTICIPANT_ID,
      role: 'registered_user'
    }
  ];

  seedValidationMatch(context, {
    blockedPlayerPolicies,
    chainPlayerIds,
    currentPlayerId: '8478402',
    matchId: MATCH_ID,
    participants,
    turnId: 'turn-1'
  });
  context.realtimeMatch.services.realtimeMatchService.createMatch({
    matchId: MATCH_ID,
    participants,
    turnOwnerParticipantId: SUBMITTER_PARTICIPANT_ID
  });

  if (validationUnavailable) {
    context.validation.services.turnAvailabilityService.markUnavailable(
      MATCH_ID,
      clock.now().toISOString()
    );
  }

  return {
    adminHeaders: {
      'x-player-role': 'admin'
    },
    app,
    clock,
    close: async () => server.close(),
    context,
    matchId: MATCH_ID,
    opponentHeaders: registeredMatchHeaders({
      participantId: OPPONENT_PARTICIPANT_ID,
      sessionId: opponentSession.sessionId
    }),
    submitterHeaders: submitter.headers,
    submitterParticipantId: SUBMITTER_PARTICIPANT_ID
  };
}

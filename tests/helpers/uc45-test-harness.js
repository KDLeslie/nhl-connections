/* Purpose: Seed reusable UC-45 match, session, and dependency contexts for tests. */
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

const MATCH_ID = 'match-uc45';
const SUBMITTER_PARTICIPANT_ID = 'participant-submitter';
const OPPONENT_PARTICIPANT_ID = 'participant-opponent';

export function createUc45SubmissionPayload(overrides = {}) {
  return {
    submissionId: overrides.submissionId ?? 'submission-uc45',
    submittedPlayerText: overrides.submittedPlayerText ?? 'Leon Draisaitl',
    turnId: overrides.turnId ?? 'turn-1'
  };
}

export async function createUc45Harness({
  chainPlayerIds,
  initialTimestamp = '2026-03-27T18:00:00.000Z',
  useGuestSubmitter = false,
  canonicalIdentityUnavailableRemaining = 0,
  usedPlayerRecordUnavailableRemaining = 0
} = {}) {
  const clock = createFakeClock(initialTimestamp);
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: {
      canonicalIdentityUnavailableRemaining,
      usedPlayerRecordUnavailableRemaining
    }
  });
  const server = await startTestServer(app);

  context.graph.ingestionService.submitBatch(
    createValidRelationshipBatch({
      playerRecords: createEdmontonPlayerRecords()
    })
  );

  const opponentAccount = await seedRegisteredAccount(context, {
    suffix: 'uc45-opponent'
  });
  const opponentSession = seedSession(context, {
    accountId: opponentAccount.accountId,
    sessionId: 'session-uc45-opponent'
  });

  const submitter =
    useGuestSubmitter
      ? {
          headers: guestMatchHeaders({
            guestSessionId: seedGuestSession(context, {
              guestSessionId: 'guest-uc45-submitter'
            }).guestSessionId,
            participantId: SUBMITTER_PARTICIPANT_ID
          }),
          participant: {
            guestSessionId: 'guest-uc45-submitter',
            participantId: SUBMITTER_PARTICIPANT_ID,
            role: 'guest_user'
          }
        }
      : await (async () => {
          const submitterAccount = await seedRegisteredAccount(context, {
            suffix: 'uc45-submitter'
          });
          const submitterSession = seedSession(context, {
            accountId: submitterAccount.accountId,
            sessionId: 'session-uc45-submitter'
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

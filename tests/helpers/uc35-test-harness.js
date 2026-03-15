/* Purpose: Seed reusable UC-35 graph, session, and match state for root-level contract and integration tests. */
import { createCanonicalPlayerRecord } from '../../backend/src/models/canonical-player-record.js';
import { createTeammateRelationshipRecord } from '../../backend/src/models/teammate-relationship-record.js';
import { seedRegisteredAccount, seedSession, seedGuestSession } from '../../backend/tests/helpers/auth-fixtures.js';
import { startTestServer } from '../../backend/tests/helpers/http.js';
import {
  createEdmontonPlayerRecords,
  createValidRelationshipBatch
} from '../../backend/tests/helpers/graph-fixtures.js';
import { createTestApp } from '../../backend/tests/helpers/test-app.js';
import {
  guestMatchHeaders,
  registeredMatchHeaders,
  seedValidationMatch
} from '../../backend/tests/helpers/validation-fixtures.js';

const MATCH_ID = 'match-uc35';
const SUBMITTER_PARTICIPANT_ID = 'participant-submitter';
const OPPONENT_PARTICIPANT_ID = 'participant-opponent';

export function createSubmissionPayload(overrides = {}) {
  return {
    submissionId: overrides.submissionId ?? 'submission-1',
    submittedPlayerText: overrides.submittedPlayerText ?? 'Leon Draisaitl',
    turnId: overrides.turnId ?? 'turn-1'
  };
}

export async function createUc35Harness({ useGuestSubmitter = false } = {}) {
  const { app, context } = createTestApp();
  const server = await startTestServer(app);

  context.services.graphIngestionService.submitBatch(
    createValidRelationshipBatch({
      playerRecords: createEdmontonPlayerRecords()
    })
  );

  const opponentAccount = await seedRegisteredAccount(context, {
    suffix: 'uc35-opponent'
  });
  const opponentSession = seedSession(context, {
    accountId: opponentAccount.accountId,
    sessionId: 'session-opponent'
  });

  const submitter =
    useGuestSubmitter
      ? {
          headers: guestMatchHeaders({
            guestSessionId: seedGuestSession(context, {
              guestSessionId: 'guest-submitter'
            }).guestSessionId,
            participantId: SUBMITTER_PARTICIPANT_ID
          }),
          participant: {
            guestSessionId: 'guest-submitter',
            participantId: SUBMITTER_PARTICIPANT_ID,
            role: 'guest_user'
          }
        }
      : await (async () => {
          const submitterAccount = await seedRegisteredAccount(context, {
            suffix: 'uc35-submitter'
          });
          const submitterSession = seedSession(context, {
            accountId: submitterAccount.accountId,
            sessionId: 'session-submitter'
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

  const match = seedValidationMatch(context, {
    currentPlayerId: '8478402',
    matchId: MATCH_ID,
    participants: [
      submitter.participant,
      {
        accountId: opponentAccount.accountId,
        participantId: OPPONENT_PARTICIPANT_ID,
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });

  return {
    adminHeaders: {
      'x-player-role': 'admin'
    },
    app,
    close: async () => server.close(),
    context,
    match,
    matchId: MATCH_ID,
    opponentHeaders: registeredMatchHeaders({
      participantId: OPPONENT_PARTICIPANT_ID,
      sessionId: opponentSession.sessionId
    }),
    submitterHeaders: submitter.headers
  };
}

export function seedAmbiguousPlayers(
  context,
  {
    createContextualRelationship = false,
    displayName = 'John Smith',
    normalizedName = 'john smith'
  } = {}
) {
  const occurredAt = '2026-03-15T18:00:00.000Z';
  const firstPlayerId = 'player-john-1';
  const secondPlayerId = 'player-john-2';

  context.graph.repository.upsertCanonicalPlayer(
    createCanonicalPlayerRecord({
      canonicalPlayerId: firstPlayerId,
      displayName,
      lastGraphWriteAt: occurredAt,
      lastSourceUpdateAt: occurredAt,
      normalizedName
    })
  );
  context.graph.repository.upsertCanonicalPlayer(
    createCanonicalPlayerRecord({
      canonicalPlayerId: secondPlayerId,
      displayName,
      lastGraphWriteAt: occurredAt,
      lastSourceUpdateAt: occurredAt,
      normalizedName
    })
  );

  if (createContextualRelationship) {
    context.graph.repository.upsertTeammateRelationship(
      createTeammateRelationshipRecord({
        batchId: 'manual-uc35',
        lastValidatedFromSourceAt: occurredAt,
        playerAId: '8478402',
        playerBId: firstPlayerId,
        sourceSnapshotId: 'manual-uc35',
        supportingGameId: '2025021999',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      })
    );
  }

  return {
    firstPlayerId,
    secondPlayerId
  };
}

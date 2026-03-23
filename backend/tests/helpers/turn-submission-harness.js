/* Purpose: Seed reusable UC-06 match, graph, and session fixtures for turn-submission tests. */
import { createCanonicalPlayerRecord } from '../../src/models/canonical-player-record.js';
import { createTeammateRelationshipRecord } from '../../src/models/teammate-relationship-record.js';
import { seedGuestSession, seedRegisteredAccount, seedSession } from './auth-fixtures.js';
import { startTestServer } from './http.js';
import {
  createEdmontonPlayerRecords,
  createValidRelationshipBatch
} from './graph-fixtures.js';
import { createTestApp } from './test-app.js';
import {
  guestMatchHeaders,
  registeredMatchHeaders,
  seedValidationMatch
} from './validation-fixtures.js';

const DEFAULT_MATCH_ID = 'match-uc06';
const SUBMITTER_PARTICIPANT_ID = 'participant-submitter';
const OPPONENT_PARTICIPANT_ID = 'participant-opponent';
const DISCONNECTED_PARTICIPANT_ID = 'participant-disconnected';
const SPECTATOR_PARTICIPANT_ID = 'participant-spectator';

export function createTurnSubmissionPayload(overrides = {}) {
  return {
    submissionId: overrides.submissionId ?? 'submission-1',
    submittedPlayerText: overrides.submittedPlayerText ?? 'Leon Draisaitl',
    turnId: overrides.turnId ?? 'turn-1'
  };
}

export async function createTurnSubmissionHarness({
  createAppOptions = {},
  includeDisconnectedParticipant = false,
  includeSpectatorParticipant = false,
  useGuestSubmitter = false
} = {}) {
  const { app, context } = createTestApp(createAppOptions);
  const server = await startTestServer(app);

  context.services.graphIngestionService.submitBatch(
    createValidRelationshipBatch({
      playerRecords: createEdmontonPlayerRecords()
    })
  );

  const opponentAccount = await seedRegisteredAccount(context, {
    suffix: 'uc06-opponent'
  });
  const opponentSession = seedSession(context, {
    accountId: opponentAccount.accountId,
    sessionId: 'session-uc06-opponent'
  });

  const submitter =
    useGuestSubmitter
      ? {
          headers: guestMatchHeaders({
            guestSessionId: seedGuestSession(context, {
              guestSessionId: 'guest-uc06-submitter'
            }).guestSessionId,
            participantId: SUBMITTER_PARTICIPANT_ID
          }),
          participant: {
            guestSessionId: 'guest-uc06-submitter',
            participantId: SUBMITTER_PARTICIPANT_ID,
            role: 'guest_user'
          }
        }
      : await (async () => {
          const submitterAccount = await seedRegisteredAccount(context, {
            suffix: 'uc06-submitter'
          });
          const submitterSession = seedSession(context, {
            accountId: submitterAccount.accountId,
            sessionId: 'session-uc06-submitter'
          });

          return {
            headers: registeredMatchHeaders({
              participantId: SUBMITTER_PARTICIPANT_ID,
              sessionId: submitterSession.sessionId
            }),
            participant: {
              accountId: submitterAccount.accountId,
              participantId: SUBMITTER_PARTICIPANT_ID,
              role: 'registered_user'
            }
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

  let disconnectedSession = null;
  if (includeDisconnectedParticipant) {
    const disconnectedAccount = await seedRegisteredAccount(context, {
      suffix: 'uc06-disconnected'
    });
    disconnectedSession = seedSession(context, {
      accountId: disconnectedAccount.accountId,
      sessionId: 'session-uc06-disconnected'
    });
    participants.push({
      accountId: disconnectedAccount.accountId,
      isConnected: false,
      participantId: DISCONNECTED_PARTICIPANT_ID,
      role: 'registered_user'
    });
  }

  let spectatorSession = null;
  if (includeSpectatorParticipant) {
    const spectatorAccount = await seedRegisteredAccount(context, {
      suffix: 'uc06-spectator'
    });
    spectatorSession = seedSession(context, {
      accountId: spectatorAccount.accountId,
      sessionId: 'session-uc06-spectator'
    });
    participants.push({
      accountId: spectatorAccount.accountId,
      participantId: SPECTATOR_PARTICIPANT_ID,
      role: 'spectator'
    });
  }

  seedValidationMatch(context, {
    currentPlayerId: '8478402',
    matchId: DEFAULT_MATCH_ID,
    participants,
    turnId: 'turn-1'
  });

  return {
    app,
    close: async () => server.close(),
    context,
    disconnectedParticipantId: DISCONNECTED_PARTICIPANT_ID,
    disconnectedHeaders: disconnectedSession
      ? registeredMatchHeaders({
          participantId: DISCONNECTED_PARTICIPANT_ID,
          sessionId: disconnectedSession.sessionId
        })
      : null,
    disconnectedSession,
    matchId: DEFAULT_MATCH_ID,
    opponentHeaders: registeredMatchHeaders({
      participantId: OPPONENT_PARTICIPANT_ID,
      sessionId: opponentSession.sessionId
    }),
    opponentParticipantId: OPPONENT_PARTICIPANT_ID,
    spectatorHeaders: spectatorSession
      ? registeredMatchHeaders({
          participantId: SPECTATOR_PARTICIPANT_ID,
          sessionId: spectatorSession.sessionId
        })
      : null,
    spectatorParticipantId: SPECTATOR_PARTICIPANT_ID,
    spectatorSession,
    submitterHeaders: submitter.headers,
    submitterParticipantId: SUBMITTER_PARTICIPANT_ID
  };
}

export function seedAmbiguousTurnCandidates(context, displayName = 'John Smith') {
  const occurredAt = '2026-03-15T18:00:00.000Z';
  const firstPlayerId = 'player-ambiguous-1';
  const secondPlayerId = 'player-ambiguous-2';

  context.graph.repository.upsertCanonicalPlayer(
    createCanonicalPlayerRecord({
      canonicalPlayerId: firstPlayerId,
      displayName,
      lastGraphWriteAt: occurredAt,
      lastSourceUpdateAt: occurredAt,
      normalizedName: displayName.toLowerCase(),
      sourceAttributes: {
        birthYear: 1991,
        position: 'C',
        seasonLabel: '2025-2026',
        teamDisplayName: 'Edmonton Oilers'
      }
    })
  );
  context.graph.repository.upsertCanonicalPlayer(
    createCanonicalPlayerRecord({
      canonicalPlayerId: secondPlayerId,
      displayName,
      lastGraphWriteAt: occurredAt,
      lastSourceUpdateAt: occurredAt,
      normalizedName: displayName.toLowerCase(),
      sourceAttributes: {
        birthYear: 1995,
        position: 'LW',
        seasonLabel: '2024-2025',
        teamDisplayName: 'Calgary Flames'
      }
    })
  );

  context.graph.repository.upsertTeammateRelationship(
    createTeammateRelationshipRecord({
      batchId: 'manual-uc06',
      lastValidatedFromSourceAt: occurredAt,
      playerAId: '8478402',
      playerBId: firstPlayerId,
      sourceSnapshotId: 'manual-uc06',
      supportingGameId: '2025021999',
      supportingGameType: 'regular_season',
      supportingSeasonLabel: '2025-2026',
      supportingTeamId: '22'
    })
  );
  context.graph.repository.upsertTeammateRelationship(
    createTeammateRelationshipRecord({
      batchId: 'manual-uc06',
      lastValidatedFromSourceAt: occurredAt,
      playerAId: '8478402',
      playerBId: secondPlayerId,
      sourceSnapshotId: 'manual-uc06',
      supportingGameId: '2025021888',
      supportingGameType: 'regular_season',
      supportingSeasonLabel: '2025-2026',
      supportingTeamId: '22'
    })
  );

  return {
    firstPlayerId,
    secondPlayerId
  };
}

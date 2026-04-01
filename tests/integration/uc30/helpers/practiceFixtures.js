/* Purpose: Seed reusable UC-30 practice graph and session fixtures for contract and integration tests. */
import { seedGuestSession, seedRegisteredAccount, seedSession } from '../../../../backend/tests/helpers/auth-fixtures.js';
import { startTestServer } from '../../../../backend/tests/helpers/http.js';
import { createTestApp } from '../../../../backend/tests/helpers/test-app.js';
import { createEdmontonPlayerRecords } from '../../../../backend/tests/helpers/graph-fixtures.js';

export const PRACTICE_GRAPH = Object.freeze({
  branchPlayerId: '8483512',
  endPlayerId: '8476454',
  middlePlayerId: '8475786',
  nearPlayerId: '8477934',
  startPlayerId: '8478402'
});

function createPracticeRelationshipRecord({
  playerAId,
  playerBId,
  supportingGameId
}) {
  return {
    playerAId,
    playerBId,
    sourceAttributes: {
      gameDate: '2026-03-15',
      originalApiGameTypeId: 2,
      teamAbbrev: 'EDM'
    },
    supportingGameId,
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '2025-2026',
    supportingTeamId: '22'
  };
}

export function createPracticeChallengeOutcome(overrides = {}) {
  return {
    endPlayerId: overrides.endPlayerId ?? PRACTICE_GRAPH.endPlayerId,
    shortestPathLength: overrides.shortestPathLength ?? 3,
    startPlayerId: overrides.startPlayerId ?? PRACTICE_GRAPH.startPlayerId,
    type: 'success'
  };
}

export function guestPracticeHeaders({ guestSessionId }) {
  return {
    'x-guest-session-id': guestSessionId,
    'x-player-role': 'guest_user'
  };
}

export function registeredPracticeHeaders({ sessionId }) {
  return {
    'x-session-id': sessionId
  };
}

export function seedPracticeGraph(context) {
  context.graph.ingestionService.submitBatch({
    batchId: 'batch-uc30-practice',
    playerRecords: createEdmontonPlayerRecords(),
    relationshipRecords: [
      createPracticeRelationshipRecord({
        playerAId: PRACTICE_GRAPH.startPlayerId,
        playerBId: PRACTICE_GRAPH.nearPlayerId,
        supportingGameId: '2025021001'
      }),
      createPracticeRelationshipRecord({
        playerAId: PRACTICE_GRAPH.nearPlayerId,
        playerBId: PRACTICE_GRAPH.middlePlayerId,
        supportingGameId: '2025021002'
      }),
      createPracticeRelationshipRecord({
        playerAId: PRACTICE_GRAPH.middlePlayerId,
        playerBId: PRACTICE_GRAPH.endPlayerId,
        supportingGameId: '2025021003'
      }),
      createPracticeRelationshipRecord({
        playerAId: PRACTICE_GRAPH.middlePlayerId,
        playerBId: PRACTICE_GRAPH.branchPlayerId,
        supportingGameId: '2025021004'
      })
    ],
    sourceSnapshotId: 'snapshot-uc30-practice'
  });

  return {
    ...PRACTICE_GRAPH
  };
}

export async function createUc30PracticeHarness({
  useGuestPlayer = true
} = {}) {
  const { app, context } = createTestApp();
  const server = await startTestServer(app);
  const graph = seedPracticeGraph(context);

  const registeredAccount = await seedRegisteredAccount(context, {
    suffix: 'uc30-primary'
  });
  const registeredSession = seedSession(context, {
    accountId: registeredAccount.accountId,
    sessionId: 'session-uc30-primary'
  });
  const outsiderAccount = await seedRegisteredAccount(context, {
    suffix: 'uc30-outsider'
  });
  const outsiderSession = seedSession(context, {
    accountId: outsiderAccount.accountId,
    sessionId: 'session-uc30-outsider'
  });
  const guestSession = seedGuestSession(context, {
    guestSessionId: 'guest-uc30-primary',
    preferredMode: 'practice'
  });

  const primaryHeaders =
    useGuestPlayer
      ? guestPracticeHeaders({
          guestSessionId: guestSession.guestSessionId
        })
      : registeredPracticeHeaders({
          sessionId: registeredSession.sessionId
        });
  const primarySessionKey =
    useGuestPlayer
      ? `guest:${guestSession.guestSessionId}`
      : `registered:${registeredSession.sessionId}`;

  return {
    adminHeaders: {
      'x-player-role': 'admin'
    },
    app,
    clearQueuedChallengeOutcomes() {
      context.practice.services.challengeGenerationPolicy.clearQueuedOutcomes();
    },
    clearValidationOverrides() {
      context.validation.services.nhlEvidenceLookupService.clearOverrides();
    },
    close: async () => server.close(),
    context,
    graph,
    guestHeaders: guestPracticeHeaders({
      guestSessionId: guestSession.guestSessionId
    }),
    outsiderHeaders: registeredPracticeHeaders({
      sessionId: outsiderSession.sessionId
    }),
    primaryHeaders,
    primarySessionKey,
    queueChallengeOutcome(outcome) {
      context.practice.services.challengeGenerationPolicy.queueOutcome(outcome);
    },
    registeredHeaders: registeredPracticeHeaders({
      sessionId: registeredSession.sessionId
    })
  };
}

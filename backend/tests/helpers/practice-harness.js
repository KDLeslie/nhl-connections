/* Purpose: Seed reusable single-player practice graph, session, and challenge fixtures for UC-32 tests. */
import { createTeammateRelationshipRecord } from '../../src/models/teammate-relationship-record.js';
import { seedGuestSession, seedRegisteredAccount, seedSession } from './auth-fixtures.js';
import {
  postStartSinglePlayerPractice,
  startTestServer
} from './http.js';
import {
  createEdmontonPlayerRecords,
  createValidRelationshipBatch
} from './graph-fixtures.js';
import { createTestApp } from './test-app.js';

const OWNER_GUEST_SESSION_ID = 'guest-uc32-owner';
const OTHER_GUEST_SESSION_ID = 'guest-uc32-other';
const OWNER_SESSION_ID = 'session-uc32-owner';
const OTHER_SESSION_ID = 'session-uc32-other';
const SECOND_RELATIONSHIP_OCCURRED_AT = '2026-03-29T12:00:00.000Z';

function createGuestPracticeHeaders(guestSessionId) {
  return {
    'x-guest-session-id': guestSessionId,
    'x-player-role': 'guest_user'
  };
}

function createRegisteredPracticeHeaders(sessionId) {
  return {
    'x-session-id': sessionId
  };
}

function seedPracticeGraph(context) {
  context.services.graphIngestionService.submitBatch(
    createValidRelationshipBatch({
      playerRecords: createEdmontonPlayerRecords()
    })
  );

  context.graph.repository.upsertTeammateRelationship(
    createTeammateRelationshipRecord({
      batchId: 'batch-uc32-secondary-link',
      lastValidatedFromSourceAt: SECOND_RELATIONSHIP_OCCURRED_AT,
      playerAId: '8477934',
      playerBId: '8475786',
      sourceSnapshotId: 'snapshot-uc32-secondary-link',
      supportingGameId: '2025022003',
      supportingGameType: 'regular_season',
      supportingSeasonLabel: '2025-2026',
      supportingTeamId: '22'
    })
  );
}

async function seedRegisteredPracticeOwner(context) {
  const ownerAccount = await seedRegisteredAccount(context, {
    suffix: 'uc32-owner'
  });
  const otherAccount = await seedRegisteredAccount(context, {
    suffix: 'uc32-other'
  });

  const ownerSession = seedSession(context, {
    accountId: ownerAccount.accountId,
    sessionId: OWNER_SESSION_ID
  });
  const otherSession = seedSession(context, {
    accountId: otherAccount.accountId,
    sessionId: OTHER_SESSION_ID
  });

  return {
    ownerHeaders: createRegisteredPracticeHeaders(ownerSession.sessionId),
    otherHeaders: createRegisteredPracticeHeaders(otherSession.sessionId)
  };
}

function seedGuestPracticeOwner(context) {
  const ownerSession = seedGuestSession(context, {
    guestSessionId: OWNER_GUEST_SESSION_ID
  });
  const otherSession = seedGuestSession(context, {
    guestSessionId: OTHER_GUEST_SESSION_ID
  });

  return {
    ownerHeaders: createGuestPracticeHeaders(ownerSession.guestSessionId),
    otherHeaders: createGuestPracticeHeaders(otherSession.guestSessionId)
  };
}

/**
 * Create a seeded single-player practice harness for UC-32 tests.
 * @param {{
 *   createAppOptions?: Parameters<typeof createTestApp>[0],
 *   ownerType?: 'guest' | 'registered'
 * }} options
 */
export async function createPracticeHarness({
  createAppOptions = {},
  ownerType = 'guest'
} = {}) {
  const { app, context } = createTestApp(createAppOptions);
  const server = await startTestServer(app);

  seedPracticeGraph(context);

  const seededSessions =
    ownerType === 'registered'
      ? await seedRegisteredPracticeOwner(context)
      : seedGuestPracticeOwner(context);

  function queueChallenge(challenge = {}) {
    context.practice.services.challengeGenerationPolicy.queueOutcome({
      endPlayerId: '8475786',
      startPlayerId: '8478402',
      type: 'success',
      ...challenge
    });
  }

  async function startAttempt(challenge = {}) {
    queueChallenge(challenge);
    return postStartSinglePlayerPractice(app, seededSessions.ownerHeaders);
  }

  return {
    adminHeaders: {
      'x-player-role': 'admin'
    },
    app,
    close: async () => server.close(),
    context,
    otherHeaders: seededSessions.otherHeaders,
    ownerHeaders: seededSessions.ownerHeaders,
    queueChallenge,
    startAttempt
  };
}

/* Purpose: Execute AT-09 acceptance scenarios for UC-09 chain history display, resync, and spectator access. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createCanonicalPlayerRecord } from '../../src/models/canonical-player-record.js';
import { getMatchChainSnapshot, postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';

function seedLongChainMatch(harness, entryCount) {
  const existingMatch = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);
  const participants = existingMatch.participants;
  const playerIds = Array.from({ length: entryCount }, (_, index) => `uc09-player-${index}`);

  for (const [index, playerId] of playerIds.entries()) {
    const displayName = `UC09 Player ${index}`;
    harness.context.graph.repository.upsertCanonicalPlayer(
      createCanonicalPlayerRecord({
        canonicalPlayerId: playerId,
        displayName,
        lastGraphWriteAt: '2026-03-20T18:00:00.000Z',
        lastSourceUpdateAt: '2026-03-20T18:00:00.000Z',
        normalizedName: displayName.toLowerCase(),
        sourceAttributes: {
          teamDisplayName: 'Edmonton Oilers'
        }
      })
    );
  }

  harness.context.validation.services.matchRuntimeService.createMatch({
    activeTurnParticipantId: participants[0].participantId,
    chainPlayerIds: playerIds,
    currentPlayerId: playerIds.at(-1),
    matchId: harness.matchId,
    participants,
    turnId: `turn-${entryCount}`,
    turnSequence: entryCount
  });

  return playerIds;
}

test('AT-09-01 displays the chain in chronological order with no duplicates', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    harness.context.validation.services.matchRuntimeService.createMatch({
      activeTurnParticipantId: harness.submitterParticipantId,
      chainPlayerIds: ['8478402', '8477934', '8475786'],
      currentPlayerId: '8475786',
      matchId: harness.matchId,
      participants: harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId).participants,
      turnId: 'turn-3',
      turnSequence: 3
    });

    const response = await getMatchChainSnapshot(
      harness.app,
      harness.matchId,
      {},
      harness.submitterHeaders
    );

    assert.equal(response.status, 200);
    assert.deepEqual(response.body.entries.map((entry) => entry.orderIndex), [0, 1, 2]);
    assert.equal(response.body.entries.at(-1).entryId, 'chain-entry-2');
    assert.equal(new Set(response.body.entries.map((entry) => entry.entryId)).size, 3);
  } finally {
    await harness.close();
  }
});

test('AT-09-02 appends a valid move exactly once for all connected participants', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const accepted = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at09-02-accepted'
      }),
      harness.submitterHeaders
    );
    const submitterSnapshot = await getMatchChainSnapshot(
      harness.app,
      harness.matchId,
      {},
      harness.submitterHeaders
    );
    const opponentSnapshot = await getMatchChainSnapshot(
      harness.app,
      harness.matchId,
      {},
      harness.opponentHeaders
    );

    assert.equal(accepted.status, 202);
    assert.equal(submitterSnapshot.body.entries.length, 2);
    assert.equal(opponentSnapshot.body.entries.length, 2);
    assert.equal(submitterSnapshot.body.entries.at(-1).displayName, 'Leon Draisaitl');
    assert.equal(opponentSnapshot.body.entries.at(-1).displayName, 'Leon Draisaitl');
  } finally {
    await harness.close();
  }
});

test('AT-09-03 keeps long chains ordered and navigable for earliest and latest entries', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const playerIds = seedLongChainMatch(harness, 55);

    const response = await getMatchChainSnapshot(
      harness.app,
      harness.matchId,
      {},
      harness.submitterHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.entries.length, 55);
    assert.equal(response.body.entries[0].playerId, playerIds[0]);
    assert.equal(response.body.entries.at(-1).playerId, playerIds.at(-1));
    assert.deepEqual(
      response.body.entries.map((entry) => entry.orderIndex),
      Array.from({ length: 55 }, (_, index) => index)
    );
  } finally {
    await harness.close();
  }
});

test('AT-09-04 preserves all data for chains beyond the collapse threshold', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    seedLongChainMatch(harness, 60);

    const response = await getMatchChainSnapshot(
      harness.app,
      harness.matchId,
      {},
      harness.submitterHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.entries.length, 60);
    assert.equal(new Set(response.body.entries.map((entry) => entry.entryId)).size, 60);
    assert.equal(response.body.entries.at(-1).orderIndex, 59);
  } finally {
    await harness.close();
  }
});

test('AT-09-05 resynchronizes stale clients to the authoritative server chain snapshot', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at09-05-accepted'
      }),
      harness.submitterHeaders
    );

    const response = await getMatchChainSnapshot(
      harness.app,
      harness.matchId,
      {
        reason: 'out_of_order',
        requestContext: 'resync'
      },
      harness.submitterHeaders
    );

    const resyncEvent = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .find((event) => event.eventType === 'chain.resync_required');

    assert.equal(response.status, 200);
    assert.deepEqual(response.body.entries.map((entry) => entry.orderIndex), [0, 1]);
    assert.equal(resyncEvent.payload.reason, 'out_of_order');
  } finally {
    await harness.close();
  }
});

test('AT-09-06 exposes validation detail context when available and keeps chain state unchanged', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const before = await getMatchChainSnapshot(
      harness.app,
      harness.matchId,
      {},
      harness.submitterHeaders
    );

    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at09-06-accepted'
      }),
      harness.submitterHeaders
    );

    const after = await getMatchChainSnapshot(
      harness.app,
      harness.matchId,
      {},
      harness.submitterHeaders
    );

    assert.equal(before.body.entries.length, 1);
    assert.equal(after.body.entries.length, 2);
    assert.equal(after.body.entries[0].validationDetail, null);
    assert.equal(after.body.entries[1].validationDetail.teamName, 'Edmonton Oilers');
    assert.equal(after.body.entries[1].validationDetail.seasonRange, '2025-2026');
  } finally {
    await harness.close();
  }
});

test('AT-09-07 keeps chain accessible for spectators while gameplay continues', async () => {
  const harness = await createTurnSubmissionHarness({
    includeSpectatorParticipant: true
  });

  try {
    const spectatorViewBefore = await getMatchChainSnapshot(
      harness.app,
      harness.matchId,
      {},
      harness.spectatorHeaders
    );
    const spectatorBlocked = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at09-07-spectator-blocked'
      }),
      harness.spectatorHeaders
    );

    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at09-07-opponent-update'
      }),
      harness.submitterHeaders
    );

    const spectatorViewAfter = await getMatchChainSnapshot(
      harness.app,
      harness.matchId,
      {},
      harness.spectatorHeaders
    );

    assert.equal(spectatorViewBefore.status, 200);
    assert.equal(spectatorViewBefore.body.entries.length, 1);
    assert.equal(spectatorBlocked.status, 403);
    assert.equal(spectatorBlocked.body.errorCode, 'match_submission_forbidden');
    assert.equal(spectatorViewAfter.status, 200);
    assert.equal(spectatorViewAfter.body.entries.length, 2);
  } finally {
    await harness.close();
  }
});

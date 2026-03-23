/* Purpose: Verify UC-08 reconnecting participants get authoritative turn snapshots after reconnect. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchTurnState, postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';

test('reconnecting participant receives current authoritative turn state after being disconnected', async () => {
  const harness = await createTurnSubmissionHarness({
    includeDisconnectedParticipant: true
  });

  try {
    harness.context.validation.services.matchRuntimeService.setParticipantConnection({
      isConnected: false,
      matchId: harness.matchId,
      participantId: harness.disconnectedParticipantId
    });

    const accepted = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'turn-indicator-reconnect'
      }),
      harness.submitterHeaders
    );

    harness.context.validation.services.matchRuntimeService.setParticipantConnection({
      isConnected: true,
      matchId: harness.matchId,
      participantId: harness.disconnectedParticipantId
    });

    const snapshot = await getMatchTurnState(
      harness.app,
      harness.matchId,
      {},
      harness.disconnectedHeaders
    );

    assert.equal(accepted.status, 202);
    assert.equal(snapshot.status, 200);
    assert.equal(snapshot.body.turnId, 'turn-2');
    assert.equal(snapshot.body.currentParticipantId, harness.opponentParticipantId);
    assert.equal(typeof snapshot.body.remainingMs, 'number');
    assert.equal(snapshot.body.resyncState, 'idle');
  } finally {
    await harness.close();
  }
});

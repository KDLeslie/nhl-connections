/* Purpose: Verify UC-08 disconnect pause messaging and pause realtime event output for active-turn disruption. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchTurnState, postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';

test('turn snapshots expose paused status and waiting message when active turn cannot advance due disconnects', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    harness.context.validation.services.matchRuntimeService.setParticipantConnection({
      isConnected: false,
      matchId: harness.matchId,
      participantId: harness.submitterParticipantId
    });
    harness.context.validation.services.matchRuntimeService.setParticipantConnection({
      isConnected: false,
      matchId: harness.matchId,
      participantId: harness.opponentParticipantId
    });

    const accepted = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'turn-indicator-disconnect'
      }),
      harness.submitterHeaders
    );
    const snapshot = await getMatchTurnState(harness.app, harness.matchId, {}, harness.submitterHeaders);
    const pauseEvent = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .find((event) => event.eventType === 'match.turn.pause');

    assert.equal(accepted.status, 202);
    assert.equal(snapshot.status, 200);
    assert.equal(snapshot.body.isPaused, true);
    assert.match(snapshot.body.statusMessage, /waiting for the active player to reconnect/i);
    assert.equal(typeof pauseEvent?.payload?.statusMessage, 'string');
  } finally {
    await harness.close();
  }
});

/* Purpose: Verify UC-06 turn advancement skips disconnected players and pauses when none are connected. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';

test('turn advancement skips disconnected participants in seating order', async () => {
  const harness = await createTurnSubmissionHarness({
    includeDisconnectedParticipant: true
  });

  try {
    harness.context.validation.services.matchRuntimeService.setParticipantConnection({
      isConnected: false,
      matchId: harness.matchId,
      participantId: harness.opponentParticipantId
    });

    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'submission-disconnect-skip'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 202);
    const match = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);
    assert.equal(match.activeTurnParticipantId, harness.submitterParticipantId);
    const turnAdvanceEvent = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .find((event) => event.eventType === 'match.turn.advance');
    assert.deepEqual(turnAdvanceEvent.payload.skippedParticipantIds.sort(), [
      harness.disconnectedParticipantId,
      harness.opponentParticipantId
    ]);
    assert.equal(turnAdvanceEvent.payload.paused, false);
  } finally {
    await harness.close();
  }
});

test('turn advancement pauses when no connected participants remain', async () => {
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

    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'submission-disconnect-pause'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 202);
    assert.equal(response.body.turnAdvanced, false);
    const match = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);
    assert.equal(match.status, 'paused');
  } finally {
    await harness.close();
  }
});

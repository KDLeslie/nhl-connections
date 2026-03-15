/* Purpose: Verify UC-35 rejection and ambiguity outcomes preserve authoritative match state. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import {
  createSubmissionPayload,
  createUc35Harness,
  seedAmbiguousPlayers
} from '../helpers/uc35-test-harness.js';

test('rejected and ambiguous submissions leave the chain and turn unchanged', async () => {
  const harness = await createUc35Harness();

  try {
    const beforeRejected = harness.context.validation.services.matchRuntimeService.getMatch(
      harness.matchId
    );
    const rejectedResponse = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-rejected-state',
        submittedPlayerText: 'Matt Savoie'
      }),
      harness.submitterHeaders
    );
    const afterRejected = harness.context.validation.services.matchRuntimeService.getMatch(
      harness.matchId
    );

    seedAmbiguousPlayers(harness.context);
    const ambiguousResponse = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-ambiguous-state',
        submittedPlayerText: 'John Smith'
      }),
      harness.submitterHeaders
    );
    const afterAmbiguous = harness.context.validation.services.matchRuntimeService.getMatch(
      harness.matchId
    );

    assert.equal(rejectedResponse.status, 409);
    assert.equal(ambiguousResponse.status, 200);
    assert.equal(afterRejected.currentPlayerId, beforeRejected.currentPlayerId);
    assert.equal(afterRejected.turnId, beforeRejected.turnId);
    assert.deepEqual(afterRejected.chainPlayerIds, beforeRejected.chainPlayerIds);
    assert.equal(afterAmbiguous.currentPlayerId, beforeRejected.currentPlayerId);
    assert.equal(afterAmbiguous.turnId, beforeRejected.turnId);
    assert.deepEqual(afterAmbiguous.chainPlayerIds, beforeRejected.chainPlayerIds);
  } finally {
    await harness.close();
  }
});

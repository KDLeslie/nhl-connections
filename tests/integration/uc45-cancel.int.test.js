/* Purpose: Verify UC-45 cancel behavior preserves state. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmissionCancel } from '../../backend/tests/helpers/http.js';
import { createUc45Harness } from '../helpers/uc45-test-harness.js';

test('canceling a pending submission leaves match state unchanged', async () => {
  const harness = await createUc45Harness();

  try {
    const before = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    harness.context.validation.services.matchRuntimeService.registerSubmission({
      matchId: harness.matchId,
      participantId: harness.submitterParticipantId,
      receivedAt: harness.clock.now().toISOString(),
      submissionId: 'uc45-cancel',
      submittedPlayerText: 'Leon Draisaitl',
      turnId: 'turn-1'
    });

    const response = await postMatchSubmissionCancel(
      harness.app,
      harness.matchId,
      'uc45-cancel',
      harness.submitterHeaders
    );
    const after = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(response.status, 200);
    assert.equal(response.body.validationStatus, 'canceled');
    assert.equal(after.currentPlayerId, before.currentPlayerId);
    assert.equal(after.turnId, before.turnId);
    assert.deepEqual(after.chainPlayerIds, before.chainPlayerIds);
  } finally {
    await harness.close();
  }
});

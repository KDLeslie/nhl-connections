/* Purpose: Verify UC-45 duplicate rejection preserves authoritative state. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import { createUc45Harness, createUc45SubmissionPayload } from '../helpers/uc45-test-harness.js';

test('duplicate submissions leave chain and turn state unchanged', async () => {
  const harness = await createUc45Harness({
    chainPlayerIds: ['8478402', '8477934']
  });

  try {
    const before = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc45SubmissionPayload({
        submissionId: 'uc45-duplicate-int',
        submittedPlayerText: 'Leon Draisaitl'
      }),
      harness.submitterHeaders
    );
    const after = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(response.status, 409);
    assert.equal(response.body.stateChanged, false);
    assert.equal(after.currentPlayerId, before.currentPlayerId);
    assert.equal(after.turnId, before.turnId);
    assert.deepEqual(after.chainPlayerIds, before.chainPlayerIds);
  } finally {
    await harness.close();
  }
});

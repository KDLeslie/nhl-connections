/* Purpose: Verify UC-44 unknown-player rejection preserves state and a corrected resubmission can continue the turn. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../../backend/tests/helpers/http.js';
import {
  createUc44Harness,
  createUc44SubmissionPayload
} from '../../helpers/uc44-test-harness.js';

test('unknown players reject immediately, keep state unchanged, and allow a corrected resubmit', async () => {
  const harness = await createUc44Harness();

  try {
    const before = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);
    const rejected = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'submission-rejected-then-corrected',
        submittedPlayerText: 'Unknown Player'
      }),
      harness.submitterHeaders
    );
    const unchanged = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    const accepted = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'submission-corrected',
        submittedPlayerText: 'Leon Draisaitl'
      }),
      harness.submitterHeaders
    );
    const advanced = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(rejected.status, 409);
    assert.equal(unchanged.turnId, before.turnId);
    assert.deepEqual(unchanged.chainPlayerIds, before.chainPlayerIds);
    assert.equal(accepted.status, 202);
    assert.notEqual(advanced.turnId, before.turnId);
    assert.equal(advanced.currentPlayerId, '8477934');
  } finally {
    await harness.close();
  }
});

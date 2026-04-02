/* Purpose: Verify UC-45 deterministic tie-break behavior for concurrent duplicate conflicts. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import { createUc45Harness, createUc45SubmissionPayload } from '../helpers/uc45-test-harness.js';

test('tie-break selects lexicographically smaller submission id on equal timestamps', async () => {
  const harness = await createUc45Harness();

  try {
    const first = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc45SubmissionPayload({
        submissionId: 'aaa-submission',
        submittedPlayerText: 'Leon Draisaitl'
      }),
      harness.submitterHeaders
    );
    const second = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc45SubmissionPayload({
        submissionId: 'bbb-submission',
        submittedPlayerText: 'Leon Draisaitl',
        turnId: 'turn-2'
      }),
      harness.opponentHeaders
    );

    assert.equal(first.status, 202);
    assert.equal(second.status, 409);
    assert.equal(second.body.errors[0].tieBreakApplied, true);
    assert.equal(second.body.errors[0].wonBySubmissionId, 'aaa-submission');
  } finally {
    await harness.close();
  }
});

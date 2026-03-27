/* Purpose: Verify UC-44 rejection language states what failed, what to do next, and avoids internal jargon. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../../backend/tests/helpers/http.js';
import {
  createUc44Harness,
  createUc44SubmissionPayload
} from '../../helpers/uc44-test-harness.js';

test('rejection messages include next-step guidance and avoid disallowed jargon', async () => {
  const harness = await createUc44Harness();

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'submission-language-quality',
        submittedPlayerText: 'Unknown Person'
      }),
      harness.submitterHeaders
    );

    for (const error of response.body.errors) {
      assert.match(error.message, /player/i);
      assert.equal(typeof error.nextStep, 'string');
      assert.ok(error.nextStep.length > 0);
      assert.doesNotMatch(error.message, /pipeline|traversal|exception/i);
    }
  } finally {
    await harness.close();
  }
});

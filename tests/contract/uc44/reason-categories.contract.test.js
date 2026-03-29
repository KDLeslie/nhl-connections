/* Purpose: Verify UC-44 can emit duplicate and blocked reasons as separate messages in one rejection. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../../backend/tests/helpers/http.js';
import {
  createUc44Harness,
  createUc44SubmissionPayload
} from '../../helpers/uc44-test-harness.js';

test('duplicate and blocked validations appear as separate messages in the same rejection event', async () => {
  const harness = await createUc44Harness({
    blockedPlayerPolicies: [
      {
        blockedCanonicalPlayerId: '8477934',
        blockedPlayerName: 'Leon Draisaitl',
        blockingOpponentDisplayName: 'Away Opponent',
        participantId: 'participant-submitter'
      }
    ],
    chainPlayerIds: ['8478402', '8477934']
  });

  try {
    const rejected = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'submission-duplicate-blocked',
        submittedPlayerText: 'Leon Draisaitl'
      }),
      harness.submitterHeaders
    );

    assert.equal(rejected.status, 409);
    assert.deepEqual(
      rejected.body.errors.map((error) => error.reasonCategory),
      ['duplicate_submission', 'powerup_blocked']
    );
    assert.match(rejected.body.errors[0].message, /duplicate submission/i);
    assert.match(rejected.body.errors[1].message, /player blocked/i);
  } finally {
    await harness.close();
  }
});

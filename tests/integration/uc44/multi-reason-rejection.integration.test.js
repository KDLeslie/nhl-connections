/* Purpose: Verify UC-44 repeated invalid feedback replaces the prior group and restarts dismissal timing metadata. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../../backend/tests/helpers/http.js';
import {
  createUc44Harness,
  createUc44SubmissionPayload
} from '../../helpers/uc44-test-harness.js';

test('a later invalid rejection replaces the prior visible message group', async () => {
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
    const first = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'submission-first-invalid',
        submittedPlayerText: 'Unknown Player'
      }),
      harness.submitterHeaders
    );
    harness.clock.advanceByMilliseconds(1_000);
    const second = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'submission-second-invalid',
        submittedPlayerText: 'Leon Draisaitl'
      }),
      harness.submitterHeaders
    );

    assert.equal(second.body.replacedPriorMessageGroup, true);
    assert.equal(second.body.replacedPriorMessageGroupId, first.body.messageGroupId);
    assert.equal(second.body.dismissalTimerRestarted, true);
  } finally {
    await harness.close();
  }
});

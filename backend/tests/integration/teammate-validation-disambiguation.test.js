/* Purpose: Verify UC-11 ambiguous-name handling blocks validation until one candidate is selected. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postMatchSubmission,
  postMatchSubmissionResolveAmbiguity
} from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload,
  seedAmbiguousTurnCandidates
} from '../helpers/turn-submission-harness.js';

test('ambiguous submissions keep the chain unchanged until resolution and then commit the selected identity', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const seeded = seedAmbiguousTurnCandidates(harness.context);
    const before = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);
    const ambiguous = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'uc11-integration-ambiguous',
        submittedPlayerText: 'John Smith'
      }),
      harness.submitterHeaders
    );
    const afterAmbiguous = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(ambiguous.status, 200);
    assert.equal(ambiguous.body.validationStatus, 'ambiguous');
    assert.deepEqual(afterAmbiguous.chainPlayerIds, before.chainPlayerIds);

    const resolved = await postMatchSubmissionResolveAmbiguity(
      harness.app,
      harness.matchId,
      'uc11-integration-ambiguous',
      {
        candidateId: seeded.firstPlayerId
      },
      harness.submitterHeaders
    );

    assert.equal(resolved.status, 202);
    assert.equal(resolved.body.canonicalPlayerId, seeded.firstPlayerId);
  } finally {
    await harness.close();
  }
});

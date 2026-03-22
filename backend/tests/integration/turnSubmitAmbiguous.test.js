/* Purpose: Verify UC-06 ambiguous-name handling blocks turn advance until one candidate is selected. */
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

test('ambiguous submissions keep chain unchanged until resolution then accept selected candidate', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const seeded = seedAmbiguousTurnCandidates(harness.context);
    const before = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    const ambiguous = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'submission-ambiguous-integration',
        submittedPlayerText: 'John Smith'
      }),
      harness.submitterHeaders
    );

    const unchanged = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);
    const resolved = await postMatchSubmissionResolveAmbiguity(
      harness.app,
      harness.matchId,
      'submission-ambiguous-integration',
      {
        candidateId: seeded.firstPlayerId
      },
      harness.submitterHeaders
    );

    assert.equal(ambiguous.status, 200);
    assert.equal(ambiguous.body.validationStatus, 'ambiguous');
    assert.deepEqual(unchanged.chainPlayerIds, before.chainPlayerIds);
    assert.equal(unchanged.turnId, before.turnId);
    assert.equal(resolved.status, 202);
    assert.equal(resolved.body.canonicalPlayerId, seeded.firstPlayerId);
  } finally {
    await harness.close();
  }
});

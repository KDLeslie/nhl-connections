/* Purpose: Verify the UC-11 ambiguity-resolution contract for candidate selection and invalid resolution handling. */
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

test('validate-teammate resolve contract finalizes an ambiguous submission after candidate selection', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const seeded = seedAmbiguousTurnCandidates(harness.context);
    const ambiguous = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'uc11-contract-ambiguous',
        submittedPlayerText: 'John Smith'
      }),
      harness.submitterHeaders
    );

    assert.equal(ambiguous.status, 200);
    assert.equal(ambiguous.body.validationStatus, 'ambiguous');

    const resolved = await postMatchSubmissionResolveAmbiguity(
      harness.app,
      harness.matchId,
      'uc11-contract-ambiguous',
      {
        candidateId: seeded.firstPlayerId
      },
      harness.submitterHeaders
    );

    assert.equal(resolved.status, 202);
    assert.equal(resolved.body.validationStatus, 'accepted');
    assert.equal(resolved.body.canonicalPlayerId, seeded.firstPlayerId);
  } finally {
    await harness.close();
  }
});

test('validate-teammate resolve contract rejects invalid candidate selections with stable error fields', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    seedAmbiguousTurnCandidates(harness.context);
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'uc11-contract-ambiguous-invalid',
        submittedPlayerText: 'John Smith'
      }),
      harness.submitterHeaders
    );

    const response = await postMatchSubmissionResolveAmbiguity(
      harness.app,
      harness.matchId,
      'uc11-contract-ambiguous-invalid',
      {
        candidateId: 'missing-candidate'
      },
      harness.submitterHeaders
    );

    assert.equal(response.status, 422);
    assert.equal(response.body.validationStatus, 'rejected');
    assert.equal(response.body.errors[0].reasonCode, 'ambiguous_player_name');
  } finally {
    await harness.close();
  }
});

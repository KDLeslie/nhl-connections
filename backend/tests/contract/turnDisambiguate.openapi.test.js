/* Purpose: Validate UC-06 ambiguity-resolution endpoint request and response contracts. */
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

test('resolve-ambiguity endpoint accepts candidate selection and finalizes submission', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const candidates = seedAmbiguousTurnCandidates(harness.context);
    const ambiguousResponse = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'submission-ambiguous-contract',
        submittedPlayerText: 'John Smith'
      }),
      harness.submitterHeaders
    );

    assert.equal(ambiguousResponse.status, 200);
    assert.equal(ambiguousResponse.body.validationStatus, 'ambiguous');
    assert.equal(Array.isArray(ambiguousResponse.body.disambiguation.candidates), true);
    assert.deepEqual(
      Object.keys(ambiguousResponse.body.disambiguation.candidates[0]).sort(),
      ['birthYear', 'candidateId', 'displayName', 'position', 'seasonLabel', 'teamDisplayName']
    );

    const resolvedResponse = await postMatchSubmissionResolveAmbiguity(
      harness.app,
      harness.matchId,
      'submission-ambiguous-contract',
      {
        candidateId: candidates.firstPlayerId
      },
      harness.submitterHeaders
    );

    assert.equal(resolvedResponse.status, 202);
    assert.equal(resolvedResponse.body.validationStatus, 'accepted');
    assert.equal(resolvedResponse.body.canonicalPlayerId, candidates.firstPlayerId);
  } finally {
    await harness.close();
  }
});

test('resolve-ambiguity endpoint rejects empty candidate identifiers', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    seedAmbiguousTurnCandidates(harness.context);
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'submission-ambiguous-invalid-resolution',
        submittedPlayerText: 'John Smith'
      }),
      harness.submitterHeaders
    );

    const response = await postMatchSubmissionResolveAmbiguity(
      harness.app,
      harness.matchId,
      'submission-ambiguous-invalid-resolution',
      {
        candidateId: ' '
      },
      harness.submitterHeaders
    );

    assert.equal(response.status, 400);
    assert.equal(response.body.errorCode, 'invalid_disambiguation_resolution');
  } finally {
    await harness.close();
  }
});

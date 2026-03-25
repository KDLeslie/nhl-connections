/* Purpose: Validate GET /api/matches/{matchId}/chain contract fields and authz error paths for UC-09. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchChainSnapshot, postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';

test('chain snapshot response includes required contract fields', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'chain-contract-required-fields'
      }),
      harness.submitterHeaders
    );

    const response = await getMatchChainSnapshot(
      harness.app,
      harness.matchId,
      {},
      harness.submitterHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.matchId, harness.matchId);
    assert.equal(typeof response.body.version, 'number');
    assert.equal(typeof response.body.lastUpdatedAt, 'string');
    assert.equal(Array.isArray(response.body.entries), true);
    assert.equal(response.body.entries.length >= 1, true);

    const newestEntry = response.body.entries.at(-1);
    assert.equal(typeof newestEntry.entryId, 'string');
    assert.equal(typeof newestEntry.orderIndex, 'number');
    assert.equal(typeof newestEntry.playerId, 'string');
    assert.equal(typeof newestEntry.displayName, 'string');
    assert.equal(typeof newestEntry.submittedAt, 'string');
    assert.equal(typeof newestEntry.submittedByParticipantId, 'string');
    assert.equal(typeof newestEntry.explanationDetail, 'object');
    assert.equal(Array.isArray(newestEntry.explanationDetail.supportingRecords), true);
  } finally {
    await harness.close();
  }
});

test('chain snapshot endpoint enforces unauthorized, forbidden, and not-found contracts', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const unauthorized = await getMatchChainSnapshot(
      harness.app,
      harness.matchId,
      {}
    );
    const forbidden = await getMatchChainSnapshot(
      harness.app,
      harness.matchId,
      {},
      {
        'x-match-participant-id': harness.opponentParticipantId,
        'x-session-id': harness.submitterHeaders['x-session-id']
      }
    );
    const notFound = await getMatchChainSnapshot(
      harness.app,
      'missing-match-id',
      {},
      harness.submitterHeaders
    );

    assert.equal(unauthorized.status, 401);
    assert.equal(unauthorized.body.errorCode, 'match_session_invalid');

    assert.equal(forbidden.status, 403);
    assert.equal(forbidden.body.errorCode, 'match_submission_forbidden');

    assert.equal(notFound.status, 404);
    assert.equal(notFound.body.errorCode, 'match_not_found');
  } finally {
    await harness.close();
  }
});

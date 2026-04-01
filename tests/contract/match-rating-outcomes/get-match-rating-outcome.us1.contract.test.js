/* Purpose: Verify UC-26 self-only finalized outcome retrieval and access boundaries. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchRatingOutcome,
  postMatchRatingOutcomeProcess
} from '../../../backend/tests/helpers/http.js';
import { createUc26Harness } from '../../helpers/uc26-test-harness.js';

test('GET /api/ranked-matches/{matchId}/rating-outcome returns finalized self-only outcomes', async () => {
  const harness = await createUc26Harness();

  try {
    await postMatchRatingOutcomeProcess(
      harness.app,
      harness.matchId,
      harness.buildProcessPayload(),
      harness.systemHeaders
    );

    const viewerOutcome = await getMatchRatingOutcome(
      harness.app,
      harness.matchId,
      harness.playerOneHeaders
    );

    assert.equal(viewerOutcome.status, 200);
    assert.equal(viewerOutcome.body.outcomeStatus, 'finalized');
    assert.equal(viewerOutcome.body.messageCode, 'NONE');
    assert.equal(viewerOutcome.body.policyLabel, 'standard');
    assert.equal(viewerOutcome.body.visibleScope, 'self_only');
    assert.equal(typeof viewerOutcome.body.ratingDelta, 'number');
    assert.equal(typeof viewerOutcome.body.updatedEloRating, 'number');
    assert.equal(viewerOutcome.body.matchId, harness.matchId);
  } finally {
    await harness.close();
  }
});

test('GET /api/ranked-matches/{matchId}/rating-outcome denies guest, admin, and non-participant access', async () => {
  const harness = await createUc26Harness();

  try {
    await postMatchRatingOutcomeProcess(
      harness.app,
      harness.matchId,
      harness.buildProcessPayload(),
      harness.systemHeaders
    );

    const guestOutcome = await getMatchRatingOutcome(
      harness.app,
      harness.matchId,
      harness.guestHeaders
    );
    const adminOutcome = await getMatchRatingOutcome(
      harness.app,
      harness.matchId,
      harness.adminHeaders
    );
    const nonParticipantOutcome = await getMatchRatingOutcome(
      harness.app,
      harness.matchId,
      harness.nonParticipantHeaders
    );

    for (const response of [guestOutcome, adminOutcome, nonParticipantOutcome]) {
      assert.equal(response.status, 403);
      assert.equal(response.body.errorCode, 'MATCH_RATING_OUTCOME_FORBIDDEN');
    }
  } finally {
    await harness.close();
  }
});

/* Purpose: Verify UC-26 non-final retrieval states and access boundaries. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchRatingOutcome,
  postMatchRatingOutcomeProcess
} from '../../../backend/tests/helpers/http.js';
import { createUc26Harness } from '../../helpers/uc26-test-harness.js';

test('GET /api/ranked-matches/{matchId}/rating-outcome returns processing-not-started pending state', async () => {
  const harness = await createUc26Harness();

  try {
    const response = await getMatchRatingOutcome(
      harness.app,
      harness.matchId,
      harness.playerOneHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.outcomeStatus, 'pending');
    assert.equal(response.body.pendingReason, 'processing_not_started');
    assert.equal(response.body.messageCode, 'RATING_PENDING');
    assert.equal(response.body.visibleScope, 'self_only');
  } finally {
    await harness.close();
  }
});

test('GET /api/ranked-matches/{matchId}/rating-outcome returns adjudication and missing-state holds', async () => {
  const adjudicationHarness = await createUc26Harness();
  const missingStateHarness = await createUc26Harness({
    playerTwoProfile: false
  });

  try {
    await postMatchRatingOutcomeProcess(
      adjudicationHarness.app,
      adjudicationHarness.matchId,
      adjudicationHarness.buildProcessPayload({
        resultStatus: 'under_adjudication'
      }),
      adjudicationHarness.systemHeaders
    );
    await postMatchRatingOutcomeProcess(
      missingStateHarness.app,
      missingStateHarness.matchId,
      missingStateHarness.buildProcessPayload(),
      missingStateHarness.systemHeaders
    );

    const adjudicationOutcome = await getMatchRatingOutcome(
      adjudicationHarness.app,
      adjudicationHarness.matchId,
      adjudicationHarness.playerOneHeaders
    );
    const missingStateOutcome = await getMatchRatingOutcome(
      missingStateHarness.app,
      missingStateHarness.matchId,
      missingStateHarness.playerOneHeaders
    );

    assert.equal(adjudicationOutcome.status, 200);
    assert.equal(adjudicationOutcome.body.outcomeStatus, 'under_adjudication');
    assert.equal(adjudicationOutcome.body.pendingReason, 'adjudication_hold');
    assert.equal(adjudicationOutcome.body.messageCode, 'RATING_UNDER_REVIEW');

    assert.equal(missingStateOutcome.status, 200);
    assert.equal(missingStateOutcome.body.outcomeStatus, 'pending');
    assert.equal(missingStateOutcome.body.pendingReason, 'missing_rating_state');
    assert.equal(missingStateOutcome.body.messageCode, 'RATING_PENDING');
  } finally {
    await adjudicationHarness.close();
    await missingStateHarness.close();
  }
});

test('GET /api/ranked-matches/{matchId}/rating-outcome denies guest, admin, and non-participant access', async () => {
  const harness = await createUc26Harness();

  try {
    await postMatchRatingOutcomeProcess(
      harness.app,
      harness.matchId,
      harness.buildProcessPayload({
        resultStatus: 'under_adjudication'
      }),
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

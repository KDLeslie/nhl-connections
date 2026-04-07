/* Purpose: Verify UC-027 retry, partial-success, and temporary-unavailable contract responses. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  UC27_MATCH_ID,
  UC27_OPPONENT_PARTICIPANT_ID,
  createUc27Harness
} from '../../helpers/uc27-test-harness.js';
import { getMatchParticipantRatings } from '../../../backend/tests/helpers/http.js';

test('GET /api/matches/:matchId/participants/ratings returns retryable temporary-unavailable payloads and recovers on later attempts', async () => {
  const harness = await createUc27Harness({
    testControls: {
      matchParticipantRatingsRequestFailuresRemainingByMatchId: {
        [UC27_MATCH_ID]: 2
      }
    }
  });

  try {
    const firstFailure = await getMatchParticipantRatings(
      harness.app,
      harness.matchId,
      {
        phase: 'in_match',
        source: 'panel_open'
      },
      harness.registeredViewerHeaders
    );
    const secondFailure = await getMatchParticipantRatings(
      harness.app,
      harness.matchId,
      {
        phase: 'in_match',
        source: 'auto_retry'
      },
      harness.registeredViewerHeaders
    );
    const recovered = await getMatchParticipantRatings(
      harness.app,
      harness.matchId,
      {
        phase: 'in_match',
        source: 'manual_retry'
      },
      harness.registeredViewerHeaders
    );

    assert.equal(firstFailure.status, 503);
    assert.equal(firstFailure.body.panelState, 'temporarily_unavailable');
    assert.equal(firstFailure.body.retryable, true);
    assert.equal(firstFailure.body.autoRetryScheduled, true);
    assert.equal(firstFailure.body.manualRetryAvailable, true);
    assert.equal(firstFailure.body.nextAutoRetrySeconds <= 5, true);

    assert.equal(secondFailure.status, 503);
    assert.equal(secondFailure.body.nextAutoRetrySeconds <= 15, true);
    assert.equal(secondFailure.body.nextAutoRetrySeconds >= 5, true);

    assert.equal(recovered.status, 200);
    assert.equal(recovered.body.panelState, 'loaded');
  } finally {
    await harness.close();
  }
});

test('GET /api/matches/:matchId/participants/ratings returns partial-success payloads when only part of the roster is unavailable', async () => {
  const harness = await createUc27Harness({
    testControls: {
      matchParticipantRatingsTemporarilyUnavailableParticipantIdsByMatchId: {
        [UC27_MATCH_ID]: [UC27_OPPONENT_PARTICIPANT_ID]
      }
    }
  });

  try {
    const response = await getMatchParticipantRatings(
      harness.app,
      harness.matchId,
      {
        phase: 'pre_match',
        source: 'roster_open'
      },
      harness.registeredViewerHeaders
    );

    assert.equal(response.status, 206);
    assert.equal(response.body.panelState, 'partial_success');
    assert.equal(response.body.autoRetryScheduled, true);
    assert.equal(response.body.manualRetryAvailable, true);
    assert.equal(response.body.temporaryNoticeVisible, true);
    assert.equal(response.body.visibilityPolicy, 'exact_rating_display');
    assert.equal(
      response.body.participants.some(
        (participant) =>
          participant.participantId === UC27_OPPONENT_PARTICIPANT_ID &&
          participant.ratingState === 'temporarily_unavailable' &&
          participant.exactEloRating === null
      ),
      true
    );
    assert.equal(
      response.body.participants.some(
        (participant) =>
          participant.participantId === harness.registeredViewerParticipant.participantId &&
          participant.ratingState === 'exact_rating'
      ),
      true
    );
  } finally {
    await harness.close();
  }
});

/* Purpose: Verify AT-27-03 temporary-unavailable handling supports automatic and manual retry semantics with operational evidence. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { UC27_MATCH_ID, createUc27Harness } from '../../helpers/uc27-test-harness.js';
import { getMatchParticipantRatings } from '../../../backend/tests/helpers/http.js';

test('full-request temporary failures expose retry controls, then recover on later retries while recording operational events', async () => {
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
    assert.equal(firstFailure.body.manualRetryAvailable, true);
    assert.equal(firstFailure.body.autoRetryScheduled, true);
    assert.equal(firstFailure.body.nextAutoRetrySeconds <= 5, true);

    assert.equal(secondFailure.status, 503);
    assert.equal(secondFailure.body.nextAutoRetrySeconds <= 15, true);

    assert.equal(recovered.status, 200);
    assert.equal(recovered.body.panelState, 'loaded');

    const operationalEvents =
      harness.context.matchParticipantRatings.services.matchParticipantRatingsOperationalEventService.listEvents();
    assert.equal(
      operationalEvents.filter(
        (event) => event.eventType === 'rating_retrieval_temporarily_unavailable'
      ).length >= 2,
      true
    );
  } finally {
    await harness.close();
  }
});

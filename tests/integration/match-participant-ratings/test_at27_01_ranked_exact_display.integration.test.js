/* Purpose: Verify AT-27-01 ranked exact opponent-rating loads for pre-match, in-match, and guest-enabled participant views. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchParticipantRatings } from '../../../backend/tests/helpers/http.js';
import { createUc27Harness } from '../../helpers/uc27-test-harness.js';

test('ranked pre-match, in-match, and guest-enabled views show exact opponent ELO beside the correct participant identities', async () => {
  const registeredHarness = await createUc27Harness({
    phase: 'pre_match'
  });
  const guestHarness = await createUc27Harness({
    useGuestViewer: true
  });

  try {
    const preMatchResponse = await getMatchParticipantRatings(
      registeredHarness.app,
      registeredHarness.matchId,
      {
        phase: 'pre_match',
        source: 'roster_open'
      },
      registeredHarness.registeredViewerHeaders
    );
    registeredHarness.setMatch({
      nextPhase: 'in_match',
      status: 'active'
    });
    const inMatchResponse = await getMatchParticipantRatings(
      registeredHarness.app,
      registeredHarness.matchId,
      {
        phase: 'in_match',
        source: 'panel_open'
      },
      registeredHarness.registeredViewerHeaders
    );
    const guestResponse = await getMatchParticipantRatings(
      guestHarness.app,
      guestHarness.matchId,
      {
        phase: 'in_match',
        source: 'panel_open'
      },
      guestHarness.guestViewerHeaders
    );

    for (const response of [preMatchResponse, inMatchResponse]) {
      assert.equal(response.status, 200);
      assert.equal(response.body.panelState, 'loaded');
      assert.equal(response.body.visibilityPolicy, 'ranked_exact_display');
      assert.equal(
        response.body.participants.every(
          (participant) =>
            participant.ratingState === 'exact_rating' &&
            typeof participant.exactEloRating === 'number'
        ),
        true
      );
    }

    assert.equal(guestResponse.status, 200);
    assert.equal(guestResponse.body.panelState, 'loaded');
    assert.equal(guestResponse.body.visibilityPolicy, 'ranked_exact_display');

    const opponentInGuestResponse = guestResponse.body.participants.find(
      (participant) => participant.participantId === guestHarness.opponentParticipant.participantId
    );
    const guestViewerParticipant = guestResponse.body.participants.find(
      (participant) => participant.participantId === guestHarness.guestViewerParticipant.participantId
    );
    assert.equal(opponentInGuestResponse.displayName, 'opponent_uc27');
    assert.equal(opponentInGuestResponse.ratingState, 'exact_rating');
    assert.equal(guestViewerParticipant.ratingState, 'provisional_unrated');
  } finally {
    await registeredHarness.close();
    await guestHarness.close();
  }
});

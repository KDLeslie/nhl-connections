/* Purpose: Verify AT-27-02 provisional-or-unrated labeling integrates correctly in roster responses. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchParticipantRatings } from '../../../backend/tests/helpers/http.js';
import { createUc27Harness } from '../../helpers/uc27-test-harness.js';

test('participants without established ratings are labeled provisional_or_unrated without fabricated exact ELO', async () => {
  const harness = await createUc27Harness();

  try {
    harness.setMatch({
      participants: [
        harness.registeredViewerParticipant,
        harness.opponentParticipant,
        harness.provisionalParticipant
      ]
    });

    const response = await getMatchParticipantRatings(
      harness.app,
      harness.matchId,
      {
        phase: 'pre_match',
        source: 'roster_open'
      },
      harness.registeredViewerHeaders
    );

    assert.equal(response.status, 200);
    const provisionalParticipant = response.body.participants.find(
      (participant) => participant.participantId === harness.provisionalParticipant.participantId
    );

    assert.equal(provisionalParticipant.ratingState, 'provisional_unrated');
    assert.equal(provisionalParticipant.policyReason, 'no_established_rating');
    assert.equal(provisionalParticipant.exactEloRating, null);
  } finally {
    await harness.close();
  }
});

/* Purpose: Verify UC-027 provisional-or-unrated contract semantics for ranked mixed-state rosters. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchParticipantRatings } from '../../../backend/tests/helpers/http.js';
import { createUc27Harness } from '../../helpers/uc27-test-harness.js';

test('GET /api/matches/:matchId/participants/ratings returns provisional-or-unrated items without fabricated exact values', async () => {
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
    assert.equal(response.body.panelState, 'loaded');

    const provisionalParticipant = response.body.participants.find(
      (participant) => participant.participantId === harness.provisionalParticipant.participantId
    );
    const establishedParticipant = response.body.participants.find(
      (participant) => participant.participantId === harness.opponentParticipant.participantId
    );

    assert.equal(provisionalParticipant.ratingState, 'provisional_unrated');
    assert.equal(provisionalParticipant.stateLabelKey, 'PROVISIONAL_OR_UNRATED');
    assert.equal('exactEloRating' in provisionalParticipant, true);
    assert.equal(provisionalParticipant.exactEloRating, null);

    assert.equal(establishedParticipant.ratingState, 'exact_rating');
    assert.equal(typeof establishedParticipant.exactEloRating, 'number');
  } finally {
    await harness.close();
  }
});

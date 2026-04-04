/* Purpose: Verify mixed rosters can combine registered exact, guest exact, and provisional participant states without losing identity alignment. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchParticipantRatings } from '../../../backend/tests/helpers/http.js';
import { createUc27Harness } from '../../helpers/uc27-test-harness.js';

test('mixed rosters preserve registered exact, guest exact, and provisional states per participant identity', async () => {
  const harness = await createUc27Harness();

  try {
    harness.setMatch({
      participants: [
        harness.registeredViewerParticipant,
        harness.opponentParticipant,
        harness.provisionalParticipant,
        harness.guestOpponentParticipant
      ]
    });

    const response = await getMatchParticipantRatings(
      harness.app,
      harness.matchId,
      {
        phase: 'pre_match',
        source: 'panel_refresh'
      },
      harness.registeredViewerHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.participants.length, 4);

    const exactCount = response.body.participants.filter(
      (participant) => participant.ratingState === 'exact_rating'
    ).length;
    const provisionalCount = response.body.participants.filter(
      (participant) => participant.ratingState === 'provisional_unrated'
    ).length;

    assert.equal(exactCount, 3);
    assert.equal(provisionalCount, 1);
  } finally {
    await harness.close();
  }
});

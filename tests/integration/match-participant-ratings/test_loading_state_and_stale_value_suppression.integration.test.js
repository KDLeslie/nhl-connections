/* Purpose: Verify unresolved participant states suppress stale exact values while leaving the roster readable during retries. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  UC27_MATCH_ID,
  UC27_OPPONENT_PARTICIPANT_ID,
  createUc27Harness
} from '../../helpers/uc27-test-harness.js';
import { getMatchParticipantRatings } from '../../../backend/tests/helpers/http.js';

test('partially unavailable participants never keep stale exactEloRating values while available roster entries remain readable', async () => {
  const harness = await createUc27Harness({
    testControls: {
      matchParticipantRatingsTemporarilyUnavailableParticipantIdsByMatchId: {
        [UC27_MATCH_ID]: [UC27_OPPONENT_PARTICIPANT_ID]
      }
    }
  });

  try {
    const partial = await getMatchParticipantRatings(
      harness.app,
      harness.matchId,
      {
        phase: 'in_match',
        source: 'panel_open'
      },
      harness.registeredViewerHeaders
    );

    assert.equal(partial.status, 206);
    assert.equal(partial.body.panelState, 'partial_success');
    assert.equal(partial.body.temporaryNoticeVisible, true);

    const unavailableParticipant = partial.body.participants.find(
      (participant) => participant.participantId === UC27_OPPONENT_PARTICIPANT_ID
    );
    const availableParticipant = partial.body.participants.find(
      (participant) => participant.participantId === harness.registeredViewerParticipant.participantId
    );

    assert.equal(unavailableParticipant.ratingState, 'temporarily_unavailable');
    assert.equal(unavailableParticipant.exactEloRating, null);
    assert.equal(availableParticipant.ratingState, 'exact_rating');
    assert.equal(typeof availableParticipant.exactEloRating, 'number');
  } finally {
    await harness.close();
  }
});

/* Purpose: Verify reconnect-triggered reloads recover current roster state and preserve participant identity after changes. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  UC27_MATCH_ID,
  UC27_OPPONENT_PARTICIPANT_ID,
  createUc27Harness
} from '../../helpers/uc27-test-harness.js';
import { getMatchParticipantRatings } from '../../../backend/tests/helpers/http.js';

test('reconnect reload refreshes current roster membership after partial failure and records dropped-participant suppression events', async () => {
  const testControls = {
    matchParticipantRatingsTemporarilyUnavailableParticipantIdsByMatchId: {
      [UC27_MATCH_ID]: [UC27_OPPONENT_PARTICIPANT_ID]
    }
  };
  const harness = await createUc27Harness({
    testControls
  });

  try {
    harness.setMatch({
      participants: [
        harness.registeredViewerParticipant,
        harness.opponentParticipant,
        harness.provisionalParticipant
      ]
    });
    const partial = await getMatchParticipantRatings(
      harness.app,
      harness.matchId,
      {
        phase: 'in_match',
        source: 'panel_open'
      },
      harness.registeredViewerHeaders
    );

    testControls.matchParticipantRatingsTemporarilyUnavailableParticipantIdsByMatchId[UC27_MATCH_ID] = [];
    harness.setMatch({
      participants: [
        harness.registeredViewerParticipant,
        harness.guestOpponentParticipant,
        harness.opponentParticipant
      ]
    });
    const reloaded = await getMatchParticipantRatings(
      harness.app,
      harness.matchId,
      {
        phase: 'in_match',
        source: 'reconnect_reload'
      },
      harness.registeredViewerHeaders
    );

    assert.equal(partial.status, 206);
    assert.equal(partial.body.panelState, 'partial_success');

    assert.equal(reloaded.status, 200);
    assert.equal(reloaded.body.panelState, 'loaded');
    assert.equal(
      reloaded.body.participants.some(
        (participant) => participant.participantId === harness.provisionalParticipant.participantId
      ),
      false
    );
    assert.equal(
      reloaded.body.participants.some(
        (participant) =>
          participant.participantId === harness.guestOpponentParticipant.participantId &&
          participant.ratingState === 'exact_rating' &&
          participant.exactEloRating === 1388
      ),
      true
    );

    const operationalEvents =
      harness.context.matchParticipantRatings.services.matchParticipantRatingsOperationalEventService.listEvents();
    assert.equal(
      operationalEvents.some(
        (event) =>
          event.eventType === 'participant_alignment_suppressed' &&
          event.affectedParticipantId === harness.provisionalParticipant.participantId
      ),
      true
    );
  } finally {
    await harness.close();
  }
});

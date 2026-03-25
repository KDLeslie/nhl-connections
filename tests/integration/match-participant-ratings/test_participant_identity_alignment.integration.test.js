/* Purpose: Verify roster refreshes drop departed participants cleanly and record alignment-suppression evidence when identities change. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchParticipantRatings } from '../../../backend/tests/helpers/http.js';
import { createUc27Harness } from '../../helpers/uc27-test-harness.js';

test('refreshes keep rating states attached to current participant identities and remove departed roster members', async () => {
  const harness = await createUc27Harness();

  try {
    harness.setMatch({
      participants: [
        harness.registeredViewerParticipant,
        harness.opponentParticipant,
        harness.provisionalParticipant
      ]
    });
    const initial = await getMatchParticipantRatings(
      harness.app,
      harness.matchId,
      {
        phase: 'pre_match',
        source: 'roster_open'
      },
      harness.registeredViewerHeaders
    );

    harness.setMatch({
      participants: [harness.opponentParticipant, harness.registeredViewerParticipant]
    });
    const refreshed = await getMatchParticipantRatings(
      harness.app,
      harness.matchId,
      {
        phase: 'pre_match',
        source: 'panel_refresh'
      },
      harness.registeredViewerHeaders
    );

    assert.equal(initial.status, 200);
    assert.equal(initial.body.participants.length, 3);

    assert.equal(refreshed.status, 200);
    assert.equal(refreshed.body.participants.length, 2);
    assert.equal(
      refreshed.body.participants.some(
        (participant) => participant.participantId === harness.provisionalParticipant.participantId
      ),
      false
    );
    assert.equal(refreshed.body.participants[0].participantId, harness.opponentParticipant.participantId);
    assert.equal(refreshed.body.participants[1].participantId, harness.registeredViewerParticipant.participantId);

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

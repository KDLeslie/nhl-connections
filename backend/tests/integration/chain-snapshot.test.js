/* Purpose: Verify chain snapshot integration behavior for ordering, metadata, and spectator read access. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchChainSnapshot, postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';

test('chain snapshot returns authoritative ordered entries and includes accepted submission metadata', async () => {
  const harness = await createTurnSubmissionHarness({
    includeSpectatorParticipant: true
  });

  try {
    const accepted = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'chain-snapshot-order-accepted'
      }),
      harness.submitterHeaders
    );

    assert.equal(accepted.status, 202);

    const submitterSnapshot = await getMatchChainSnapshot(
      harness.app,
      harness.matchId,
      {},
      harness.submitterHeaders
    );
    const spectatorSnapshot = await getMatchChainSnapshot(
      harness.app,
      harness.matchId,
      {},
      harness.spectatorHeaders
    );

    assert.equal(submitterSnapshot.status, 200);
    assert.equal(spectatorSnapshot.status, 200);
    assert.deepEqual(
      submitterSnapshot.body.entries.map((entry) => entry.orderIndex),
      [0, 1]
    );
    assert.equal(submitterSnapshot.body.entries[1].submittedByParticipantId, harness.submitterParticipantId);
    assert.equal(typeof submitterSnapshot.body.entries[1].validationDetailId, 'string');
    assert.equal(submitterSnapshot.body.entries[1].validationDetail.teamName, 'Edmonton Oilers');
    assert.equal(Array.isArray(submitterSnapshot.body.entries[1].explanationDetail.supportingRecords), true);
    assert.equal(submitterSnapshot.body.entries[1].explanationDetail.supportingRecords.length >= 1, true);
    assert.match(
      submitterSnapshot.body.entries[1].explanationDetail.supportingRecords[0].explanationText,
      /Connection accepted/u
    );
    assert.equal(submitterSnapshot.body.entries[1].displayName, 'Leon Draisaitl');
    assert.equal(spectatorSnapshot.body.entries.length, submitterSnapshot.body.entries.length);
  } finally {
    await harness.close();
  }
});

test('chain snapshot with resync request context emits chain.resync_required realtime events', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const response = await getMatchChainSnapshot(
      harness.app,
      harness.matchId,
      {
        reason: 'out_of_order',
        requestContext: 'resync'
      },
      harness.submitterHeaders
    );

    assert.equal(response.status, 200);
    const event = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .find((candidate) => candidate.eventType === 'chain.resync_required');

    assert.equal(event.payload.matchId, harness.matchId);
    assert.equal(event.payload.reason, 'out_of_order');
  } finally {
    await harness.close();
  }
});

/* Purpose: Verify the UC-36 live accepted-connection metadata event contract and response shape. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import {
  createAlternateMetadataCandidates,
  createSubmissionPayload,
  createUc36Harness
} from '../helpers/uc36-test-harness.js';

test('accepted submissions publish the documented live metadata payload to all active participants', async () => {
  const harness = await createUc36Harness();
  harness.setEvidenceCandidates(createAlternateMetadataCandidates());

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-live'
      }),
      harness.submitterHeaders
    );
    const [metadataEvent] =
      harness.context.validation.realtime.connectionMetadataChannel.listPublishedEvents(
        harness.matchId
      );

    assert.equal(response.status, 202);
    assert.deepEqual(response.body.connectionMetadata, metadataEvent);
    assert.deepEqual(metadataEvent, {
      acceptedPlayerId: '8477934',
      alternateContextCount: 2,
      historyRecorded: true,
      participantAudience: 'all_active_participants',
      primaryMetadata: {
        completenessStatus: 'complete',
        gameType: 'regular_season',
        missingFields: [],
        seasonLabel: '2023-2024',
        teamDisplayName: 'Toronto Maple Leafs',
        teamId: '10'
      },
      submissionId: 'submission-live',
      turnId: 'turn-1'
    });
  } finally {
    await harness.close();
  }
});

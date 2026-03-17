/* Purpose: Verify the UC-39 live accepted-connection explanation event contract and response shape. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import {
  createMultipleSupportingRecordCandidates,
  createSubmissionPayload,
  createUc39Harness
} from '../helpers/uc39-test-harness.js';

test('accepted submissions publish the documented live explanation payload to all active participants', async () => {
  const harness = await createUc39Harness();
  harness.setExplanationCandidates(createMultipleSupportingRecordCandidates());

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-live-explanation'
      }),
      harness.submitterHeaders
    );
    const [explanationEvent] =
      harness.context.validation.realtime.connectionExplanationChannel.listPublishedEvents(
        harness.matchId
      );

    assert.equal(response.status, 202);
    assert.deepEqual(response.body.connectionExplanation, explanationEvent);
    assert.deepEqual(explanationEvent, {
      acceptedPlayerId: '8477934',
      additionalSupportingRecordCount: 2,
      historyRecorded: true,
      nextTurnReady: true,
      participantAudience: 'all_active_participants',
      primaryExplanation: {
        completenessStatus: 'complete',
        explanationText:
          'Connection accepted: both players were teammates on Toronto Maple Leafs during the 2023-2024 regular season.',
        gameType: 'regular_season',
        missingFields: [],
        seasonLabel: '2023-2024',
        teamDisplayName: 'Toronto Maple Leafs',
        teamId: '10'
      },
      submissionId: 'submission-live-explanation',
      turnId: 'turn-1'
    });
  } finally {
    await harness.close();
  }
});

/* Purpose: Verify UC-35 accepted submissions advance match state and persist evidence end to end. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import {
  createSubmissionPayload,
  createUc35Harness
} from '../helpers/uc35-test-harness.js';

test('accepted submissions advance the chain, rotate the turn, and persist an evidence reference', async () => {
  const harness = await createUc35Harness();

  try {
    const beforeMatch = harness.context.validation.services.matchRuntimeService.getMatch(
      harness.matchId
    );
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-accepted'
      }),
      harness.submitterHeaders
    );
    const afterMatch = harness.context.validation.services.matchRuntimeService.getMatch(
      harness.matchId
    );
    const evidenceReference =
      harness.context.validation.services.validationEvidenceService.findBySubmissionId(
        'submission-accepted'
      );
    const [eventPayload] =
      harness.context.validation.realtime.connectionValidationPublisher.listPublishedEvents(
        harness.matchId
      );

    assert.equal(response.status, 202);
    assert.equal(beforeMatch.currentPlayerId, '8478402');
    assert.equal(afterMatch.currentPlayerId, '8477934');
    assert.equal(afterMatch.turnId, 'turn-2');
    assert.equal(afterMatch.activeTurnParticipantId, 'participant-opponent');
    assert.deepEqual(afterMatch.chainPlayerIds, ['8478402', '8477934']);
    assert.equal(evidenceReference?.teamId, '22');
    assert.equal(eventPayload.validationStatus, 'accepted');
    assert.equal(eventPayload.submissionId, 'submission-accepted');
  } finally {
    await harness.close();
  }
});

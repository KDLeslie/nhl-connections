/* Purpose: Validate UC-06 submission endpoint payloads against the documented OpenAPI shape. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';

test('submit endpoint returns 202 accepted payload with evidence and turn advancement fields', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload(),
      harness.submitterHeaders
    );

    assert.equal(response.status, 202);
    assert.equal(response.body.validationStatus, 'accepted');
    assert.equal(typeof response.body.submissionId, 'string');
    assert.equal(typeof response.body.canonicalPlayerId, 'string');
    assert.equal(typeof response.body.chainEntryId, 'string');
    assert.equal(typeof response.body.stateChanged, 'boolean');
    assert.equal(typeof response.body.turnAdvanced, 'boolean');
    assert.equal(
      response.body.nextParticipantId === null || typeof response.body.nextParticipantId === 'string',
      true
    );
    assert.deepEqual(Object.keys(response.body.evidenceSummary).sort(), [
      'evidenceSource',
      'gameType',
      'seasonLabel',
      'teamDisplayName',
      'teamId'
    ]);
  } finally {
    await harness.close();
  }
});

test('submit endpoint returns 409 rejected payload for invalid text format', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'submission-invalid-format',
        submittedPlayerText: 'Connor McDavid!'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.validationStatus, 'rejected');
    assert.equal(response.body.stateChanged, false);
    assert.equal(response.body.turnAdvanced, false);
    assert.equal(response.body.timerBehavior, 'running_unchanged');
    assert.equal(Array.isArray(response.body.errors), true);
    assert.equal(response.body.errors[0].reasonCode, 'invalid_submitted_player_text');
  } finally {
    await harness.close();
  }
});

test('submit endpoint returns 503 unavailable payload while validation dependency is down', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    harness.context.validation.services.nhlEvidenceLookupService.setFailureMode({
      dependencyName: 'nhl_data_store'
    });

    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'submission-unavailable-contract'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 503);
    assert.equal(response.body.validationStatus, 'validation_unavailable');
    assert.equal(response.body.stateChanged, false);
    assert.equal(response.body.turnAdvanced, false);
    assert.equal(response.body.timerBehavior, 'running_unchanged');
    assert.equal(response.body.retryContext.retryMode, 'auto_retry_then_manual');
    assert.equal(response.body.retryContext.stateExpectation, 'match_progress_unchanged');
  } finally {
    await harness.close();
  }
});

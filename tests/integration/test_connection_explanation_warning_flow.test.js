/* Purpose: Verify UC-39 post-validation explanation warning behavior preserves acceptance and progression stability. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSubmissionConnectionExplanationHistory,
  postMatchSubmission
} from '../../backend/tests/helpers/http.js';
import {
  createExplanationCandidate,
  createIncompleteExplanationCandidates,
  createSubmissionPayload,
  createUc39Harness
} from '../helpers/uc39-test-harness.js';

test('incomplete and unavailable explanation warnings stay non-blocking and replay identically in history', async () => {
  const harness = await createUc39Harness();

  try {
    harness.setExplanationCandidates(createIncompleteExplanationCandidates('season'));
    const incompleteResponse = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-warning-flow-incomplete'
      }),
      harness.submitterHeaders
    );
    const incompleteHistory = await getSubmissionConnectionExplanationHistory(
      harness.app,
      harness.matchId,
      'submission-warning-flow-incomplete',
      harness.submitterHeaders
    );

    assert.equal(incompleteResponse.status, 202);
    assert.match(incompleteResponse.body.connectionExplanation.transparencyWarning, /incomplete/i);
    assert.match(incompleteHistory.body.transparencyWarning, /season/i);

    harness.setExplanationCandidates([
      createExplanationCandidate({
        qualifies: true,
        supportingGameId: 'warning-flow-unavailable',
        supportingGameType: undefined,
        supportingSeasonLabel: undefined,
        supportingTeamId: undefined
      })
    ], {
      currentPlayerId: '8477934',
      submittedCanonicalPlayerId: '8475786'
    });
    const unavailableResponse = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-warning-flow-unavailable',
        submittedPlayerText: 'Zach Hyman',
        turnId: 'turn-2'
      }),
      harness.opponentHeaders
    );
    const unavailableHistory = await getSubmissionConnectionExplanationHistory(
      harness.app,
      harness.matchId,
      'submission-warning-flow-unavailable',
      harness.opponentHeaders
    );
    const unavailableRecord =
      harness.context.validation.services.connectionExplanationService.getStoredRecord(
        'submission-warning-flow-unavailable'
      );
    const matchState = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(unavailableResponse.status, 202);
    assert.match(
      unavailableResponse.body.connectionExplanation.transparencyWarning,
      /could not be produced/i
    );
    assert.match(unavailableHistory.body.transparencyWarning, /could not be produced/i);
    assert.equal(unavailableRecord?.warningRecord?.issueStatus, 'open');
    assert.equal(matchState?.turnId, 'turn-3');
  } finally {
    await harness.close();
  }
});

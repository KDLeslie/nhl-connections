/* Purpose: Verify UC-39 warning payload contracts for incomplete and unavailable explanation states in live and history responses. */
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

test('live and history payloads preserve incomplete and unavailable transparency warnings for accepted moves', async () => {
  const harness = await createUc39Harness();

  try {
    harness.setExplanationCandidates(createIncompleteExplanationCandidates('season'));
    const incompleteResponse = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-warning-incomplete'
      }),
      harness.submitterHeaders
    );
    const incompleteHistory = await getSubmissionConnectionExplanationHistory(
      harness.app,
      harness.matchId,
      'submission-warning-incomplete',
      harness.submitterHeaders
    );

    assert.equal(incompleteResponse.status, 202);
    assert.equal(incompleteResponse.body.connectionExplanation.primaryExplanation.seasonLabel, null);
    assert.match(incompleteResponse.body.connectionExplanation.transparencyWarning, /season/i);
    assert.match(incompleteResponse.body.connectionExplanation.transparencyWarning, /incomplete/i);
    assert.equal(incompleteHistory.status, 200);
    assert.match(incompleteHistory.body.transparencyWarning, /season/i);

    harness.setExplanationCandidates([
      createExplanationCandidate({
        qualifies: true,
        supportingGameId: 'warning-unavailable',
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
        submissionId: 'submission-warning-unavailable',
        submittedPlayerText: 'Zach Hyman',
        turnId: 'turn-2'
      }),
      harness.opponentHeaders
    );
    const unavailableHistory = await getSubmissionConnectionExplanationHistory(
      harness.app,
      harness.matchId,
      'submission-warning-unavailable',
      harness.opponentHeaders
    );

    assert.equal(unavailableResponse.status, 202);
    assert.equal(
      unavailableResponse.body.connectionExplanation.primaryExplanation.explanationText,
      null
    );
    assert.match(
      unavailableResponse.body.connectionExplanation.transparencyWarning,
      /could not be produced/i
    );
    assert.match(unavailableHistory.body.transparencyWarning, /could not be produced/i);
  } finally {
    await harness.close();
  }
});

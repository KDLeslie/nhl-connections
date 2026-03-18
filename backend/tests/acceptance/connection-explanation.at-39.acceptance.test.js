/* Purpose: Execute the AT-39 acceptance scenarios as automated backend acceptance tests. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSubmissionConnectionExplanationHistory,
  getSubmissionConnectionExplanationSupportingRecords,
  postMatchSubmission
} from '../helpers/http.js';
import {
  createExplanationCandidate,
  createIncompleteExplanationCandidates,
  createMultipleSupportingRecordCandidates,
  createSubmissionPayload,
  createUc39Harness
} from '../../../tests/helpers/uc39-test-harness.js';

test('AT-39-01 shows a human-readable accepted explanation in live and history contexts', async () => {
  const harness = await createUc39Harness();

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'at39-01'
      }),
      harness.submitterHeaders
    );
    const historyResponse = await getSubmissionConnectionExplanationHistory(
      harness.app,
      harness.matchId,
      'at39-01',
      harness.submitterHeaders
    );

    assert.equal(response.status, 202);
    assert.match(response.body.connectionExplanation.primaryExplanation.explanationText, /teammates/i);
    assert.equal(response.body.connectionExplanation.primaryExplanation.teamDisplayName, 'Edmonton Oilers');
    assert.equal(response.body.connectionExplanation.primaryExplanation.seasonLabel, '2025-2026');
    assert.equal(response.body.connectionExplanation.primaryExplanation.gameType, 'regular_season');
    assert.deepEqual(
      historyResponse.body.primaryExplanation,
      response.body.connectionExplanation.primaryExplanation
    );
  } finally {
    await harness.close();
  }
});

test('AT-39-02 rejects invalid submissions and does not display a valid-connection explanation', async () => {
  const harness = await createUc39Harness();
  harness.setExplanationCandidates([
    createExplanationCandidate({
      qualifies: false,
      supportingGameId: 'at39-rejected'
    })
  ]);

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'at39-02'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.validationStatus, 'rejected_no_evidence');
    assert.equal('connectionExplanation' in response.body, false);
  } finally {
    await harness.close();
  }
});

test('AT-39-03 shows one primary explanation and allows review of additional supporting records', async () => {
  const harness = await createUc39Harness();
  harness.setExplanationCandidates(createMultipleSupportingRecordCandidates());

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'at39-03'
      }),
      harness.submitterHeaders
    );
    const supportingRecordsResponse = await getSubmissionConnectionExplanationSupportingRecords(
      harness.app,
      harness.matchId,
      'at39-03',
      harness.opponentHeaders
    );

    assert.equal(response.status, 202);
    assert.equal(response.body.connectionExplanation.additionalSupportingRecordCount, 2);
    assert.equal(supportingRecordsResponse.status, 200);
    assert.equal(supportingRecordsResponse.body.supportingRecords.length, 2);
    assert.equal(
      supportingRecordsResponse.body.primaryExplanation.teamDisplayName,
      response.body.connectionExplanation.primaryExplanation.teamDisplayName
    );
  } finally {
    await harness.close();
  }
});

test('AT-39-04 keeps accepted moves authoritative when explanation retrieval is incomplete or unavailable', async () => {
  const harness = await createUc39Harness();
  harness.setExplanationCandidates(createIncompleteExplanationCandidates('season'));

  try {
    const incompleteResponse = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'at39-04-incomplete'
      }),
      harness.submitterHeaders
    );
    const incompleteHistory = await getSubmissionConnectionExplanationHistory(
      harness.app,
      harness.matchId,
      'at39-04-incomplete',
      harness.submitterHeaders
    );

    assert.equal(incompleteResponse.status, 202);
    assert.match(incompleteResponse.body.connectionExplanation.transparencyWarning, /season/i);
    assert.match(incompleteHistory.body.transparencyWarning, /season/i);

    harness.setExplanationCandidates([
      createExplanationCandidate({
        qualifies: true,
        supportingGameId: 'at39-warning-unavailable',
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
        submissionId: 'at39-04-unavailable',
        submittedPlayerText: 'Zach Hyman',
        turnId: 'turn-2'
      }),
      harness.opponentHeaders
    );
    const unavailableRecord =
      harness.context.validation.services.connectionExplanationService.getStoredRecord(
        'at39-04-unavailable'
      );

    assert.equal(unavailableResponse.status, 202);
    assert.match(unavailableResponse.body.connectionExplanation.transparencyWarning, /could not be produced/i);
    assert.equal(unavailableRecord?.warningRecord?.issueStatus, 'open');
    assert.equal(unavailableRecord?.liveResult.nextTurnReady, true);
  } finally {
    await harness.close();
  }
});

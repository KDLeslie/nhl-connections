/* Purpose: Execute the AT-36 acceptance scenarios as automated backend acceptance tests. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSubmissionConnectionContexts,
  getSubmissionConnectionMetadataHistory,
  postMatchSubmission
} from '../helpers/http.js';
import {
  createAlternateMetadataCandidates,
  createIncompleteMetadataCandidates,
  createSubmissionPayload,
  createUc36Harness
} from '../../../tests/helpers/uc36-test-harness.js';

test('AT-36-01 displays team, season, and game type for an accepted connection and stores the same snapshot in history', async () => {
  const harness = await createUc36Harness();

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'at36-01'
      }),
      harness.submitterHeaders
    );
    const historyResponse = await getSubmissionConnectionMetadataHistory(
      harness.app,
      harness.matchId,
      'at36-01',
      harness.submitterHeaders
    );

    assert.equal(response.body.connectionMetadata.primaryMetadata.teamDisplayName, 'Edmonton Oilers');
    assert.equal(response.body.connectionMetadata.primaryMetadata.seasonLabel, '2025-2026');
    assert.equal(response.body.connectionMetadata.primaryMetadata.gameType, 'regular_season');
    assert.deepEqual(historyResponse.body.primaryMetadata, response.body.connectionMetadata.primaryMetadata);
  } finally {
    await harness.close();
  }
});

test('AT-36-02 exposes additional valid contexts without changing the accepted primary record', async () => {
  const harness = await createUc36Harness();
  harness.setEvidenceCandidates(createAlternateMetadataCandidates());

  try {
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'at36-02'
      }),
      harness.submitterHeaders
    );
    const contextsResponse = await getSubmissionConnectionContexts(
      harness.app,
      harness.matchId,
      'at36-02',
      harness.submitterHeaders
    );

    assert.equal(contextsResponse.body.primaryMetadata.seasonLabel, '2023-2024');
    assert.equal(contextsResponse.body.alternateContexts.length, 2);
  } finally {
    await harness.close();
  }
});

test('AT-36-03 keeps incomplete metadata accepted, shows a transparency notice, and records a review flag', async () => {
  const harness = await createUc36Harness();
  harness.setEvidenceCandidates(createIncompleteMetadataCandidates('season'));

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'at36-03'
      }),
      harness.submitterHeaders
    );
    const storedRecord =
      harness.context.validation.services.connectionMetadataService.getStoredRecord('at36-03');

    assert.match(response.body.connectionMetadata.transparencyNotice, /metadata is incomplete/i);
    assert.deepEqual(response.body.connectionMetadata.primaryMetadata.missingFields, ['season']);
    assert.equal(storedRecord?.reviewFlag?.playerNoticeRequired, true);
  } finally {
    await harness.close();
  }
});

test('AT-36-04 replays the same metadata snapshot later from match history', async () => {
  const harness = await createUc36Harness();

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'at36-04'
      }),
      harness.submitterHeaders
    );
    harness.context.validation.services.matchRuntimeService.setMatchStatus(
      harness.matchId,
      'completed'
    );
    const historyResponse = await getSubmissionConnectionMetadataHistory(
      harness.app,
      harness.matchId,
      'at36-04',
      harness.opponentHeaders
    );

    assert.deepEqual(historyResponse.body.primaryMetadata, response.body.connectionMetadata.primaryMetadata);
  } finally {
    await harness.close();
  }
});

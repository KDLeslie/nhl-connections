/* Purpose: Verify the UC-35 accepted submission contract and evidence payload shape. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import {
  createSubmissionPayload,
  createUc35Harness
} from '../helpers/uc35-test-harness.js';

test('accepted submissions return the documented evidence-backed payload', async () => {
  const harness = await createUc35Harness();

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload(),
      harness.submitterHeaders
    );

    assert.equal(response.status, 202);
    assert.equal(response.body.submissionId, 'submission-1');
    assert.equal(response.body.validationStatus, 'accepted');
    assert.equal(response.body.canonicalPlayerId, '8477934');
    assert.equal(response.body.turnAdvanced, true);
    assert.equal(response.body.stateChanged, true);
    assert.deepEqual(response.body.evidenceSummary, {
      evidenceSource: 'derived_from_nhl_game_records',
      gameType: 'regular_season',
      seasonLabel: '2025-2026',
      teamDisplayName: 'Edmonton Oilers',
      teamId: '22'
    });
  } finally {
    await harness.close();
  }
});

/* Purpose: Verify spectator chain snapshot and update paths stay comfortably within the documented timing thresholds in-memory. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSpectatorChain,
  postMatchSubmission
} from '../../backend/tests/helpers/http.js';
import {
  createUc22Harness,
  createUc22SubmissionPayload
} from '../helpers/uc22-test-harness.js';

test('spectator chain load and update timings remain below the UC-22 thresholds', async () => {
  const harness = await createUc22Harness();

  try {
    const loadStartedAt = Date.now();
    const snapshotResponse = await getSpectatorChain(
      harness.app,
      harness.matchId,
      harness.spectatorHeaders
    );
    const loadDurationMs = Date.now() - loadStartedAt;
    assert.equal(snapshotResponse.status, 200);
    assert.ok(loadDurationMs < 3000);

    const updateStartedAt = Date.now();
    const acceptedResponse = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc22SubmissionPayload(),
      harness.submitterHeaders
    );
    const updateDurationMs = Date.now() - updateStartedAt;
    assert.equal(acceptedResponse.status, 202);
    assert.ok(updateDurationMs < 1000);
  } finally {
    await harness.close();
  }
});


/* Purpose: Verify UC-08 resyncing and resync-failed indicator states are exposed through turn snapshots. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchTurnState } from '../helpers/http.js';
import { createTurnSubmissionHarness } from '../helpers/turn-submission-harness.js';

test('turn snapshots expose resyncing and failed states, then return to idle after recovery', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    harness.context.validation.services.matchTurnStateService.markResyncing({
      matchId: harness.matchId,
      participantId: harness.submitterParticipantId,
      resyncRequestedAt: '2026-03-20T18:00:10.000Z'
    });

    const resyncing = await getMatchTurnState(
      harness.app,
      harness.matchId,
      {},
      harness.submitterHeaders
    );

    harness.context.validation.services.matchTurnStateService.markResyncFailed({
      errorMessage: 'Snapshot request failed.',
      matchId: harness.matchId,
      participantId: harness.submitterParticipantId,
      serverTimestamp: '2026-03-20T18:00:11.000Z'
    });

    const failed = await getMatchTurnState(harness.app, harness.matchId, {}, harness.submitterHeaders);

    harness.context.validation.services.matchTurnStateService.clearResyncStatus({
      matchId: harness.matchId,
      participantId: harness.submitterParticipantId
    });

    const recovered = await getMatchTurnState(
      harness.app,
      harness.matchId,
      {},
      harness.submitterHeaders
    );

    assert.equal(resyncing.status, 200);
    assert.equal(resyncing.body.resyncState, 'resyncing');
    assert.equal(typeof resyncing.body.resyncRequestedAt, 'string');

    assert.equal(failed.status, 200);
    assert.equal(failed.body.resyncState, 'failed');
    assert.equal(failed.body.errorMessage, 'Snapshot request failed.');

    assert.equal(recovered.status, 200);
    assert.equal(recovered.body.resyncState, 'idle');
    assert.equal(recovered.body.errorMessage, null);
  } finally {
    await harness.close();
  }
});

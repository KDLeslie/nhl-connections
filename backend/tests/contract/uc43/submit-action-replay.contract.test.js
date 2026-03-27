/* Purpose: Verify UC-43 replay duplicates are rejected distinctly within the 100ms fingerprint window. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc43Harness } from '../../helpers/uc43-authoritative-harness.js';

test('replayed duplicate actions return rejected_replay inside the fixed replay window', async () => {
  const harness = await createUc43Harness();
  const payload = {
    actionId: 'first-action',
    nextTurnOwnerParticipantId: 'participant-guest',
    payload: {
      toPlayerId: 'player-2'
    }
  };

  const firstResponse = await harness.postAction(payload, harness.headers.registered());
  const replayResponse = await harness.postAction(payload, harness.headers.registered());

  assert.equal(firstResponse.status, 202);
  assert.equal(replayResponse.status, 409);
  assert.equal(replayResponse.body.validationStatus, 'rejected_replay');
  assert.equal(replayResponse.body.reasonCode, 'replay_window_duplicate');
  assert.equal(replayResponse.body.partialStateApplied, false);
});


/* Purpose: Verify spectators can read turn state and chain snapshots as match progress changes. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSpectatorChain,
  getSpectatorTurnState,
  postMatchSubmission
} from '../../backend/tests/helpers/http.js';
import {
  createUc22Harness,
  createUc22SubmissionPayload
} from '../helpers/uc22-test-harness.js';

test('spectators see the starting player, then the accepted chain update, through read-only endpoints', async () => {
  const harness = await createUc22Harness();

  try {
    const beforeSnapshot = await getSpectatorChain(
      harness.app,
      harness.matchId,
      harness.spectatorHeaders
    );
    assert.equal(beforeSnapshot.status, 200);
    assert.equal(beforeSnapshot.body.entries.length, 1);
    assert.equal(beforeSnapshot.body.entries[0].playerName, 'Connor McDavid');

    const turnStateResponse = await getSpectatorTurnState(
      harness.app,
      harness.matchId,
      {},
      harness.spectatorHeaders
    );
    assert.equal(turnStateResponse.status, 200);
    assert.equal(turnStateResponse.body.isCurrentUsersTurn, false);
    assert.equal(turnStateResponse.body.startingPlayer.displayName, 'Connor McDavid');

    const acceptedResponse = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc22SubmissionPayload(),
      harness.submitterHeaders
    );
    assert.equal(acceptedResponse.status, 202);

    const afterSnapshot = await getSpectatorChain(
      harness.app,
      harness.matchId,
      harness.spectatorHeaders
    );
    assert.equal(afterSnapshot.body.entries.length, 2);
    assert.equal(afterSnapshot.body.entries[1].playerName, 'Leon Draisaitl');
  } finally {
    await harness.close();
  }
});

test('restricted-live spectator chain requests never return partial chain data', async () => {
  const harness = await createUc22Harness({
    restrictedLive: true
  });

  try {
    const response = await getSpectatorChain(harness.app, harness.matchId, harness.spectatorHeaders);
    assert.equal(response.status, 200);
    assert.equal(response.body.visibilityStatus, 'restricted_live');
    assert.equal('entries' in response.body, false);
  } finally {
    await harness.close();
  }
});


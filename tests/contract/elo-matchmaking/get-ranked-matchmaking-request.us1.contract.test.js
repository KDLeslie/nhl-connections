/* Purpose: Verify UC-28 matched-state status contract payloads for ranked queue requests. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getRankedMatchmakingRequest,
  postRankedMatchmakingRequest
} from '../../../backend/tests/helpers/http.js';
import { createUc28Harness } from '../../helpers/uc28-test-harness.js';

test('GET /api/matchmaking/ranked/requests/{requestId} returns canonical matched payloads', async () => {
  const harness = await createUc28Harness();

  try {
    const requesterEntry = await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.requester
    );
    const opponentEntry = await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.candidateHighConnection
    );

    const requesterStatus = await getRankedMatchmakingRequest(
      harness.app,
      requesterEntry.body.requestId,
      harness.headers.requester
    );
    const opponentStatus = await getRankedMatchmakingRequest(
      harness.app,
      opponentEntry.body.requestId,
      harness.headers.candidateHighConnection
    );

    assert.equal(requesterStatus.status, 200);
    assert.equal(requesterStatus.body.status, 'matched');
    assert.equal(requesterStatus.body.messageCode, 'RANKED_QUEUE_MATCHED');
    assert.equal(typeof requesterStatus.body.matchId, 'string');
    assert.equal(requesterStatus.body.activeBandState, 'initial');

    assert.equal(opponentStatus.status, 200);
    assert.equal(opponentStatus.body.status, 'matched');
    assert.equal(opponentStatus.body.messageCode, 'RANKED_QUEUE_MATCHED');
    assert.equal(opponentStatus.body.matchId, requesterStatus.body.matchId);
  } finally {
    await harness.close();
  }
});

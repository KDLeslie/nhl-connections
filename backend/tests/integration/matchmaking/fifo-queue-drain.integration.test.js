/* Purpose: Verify UC-41 queued requests drain in FIFO order when later arrivals provide a matchable pair. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchmakingRequest, postMatchmakingRequest } from '../../helpers/http.js';
import { createMatchmakingHarness } from '../../helpers/matchmaking-harness.js';

test('the earliest queued request is matched first when a later request enables queue drain', async () => {
  const harness = await createMatchmakingHarness();

  try {
    const thirdPlayer = await harness.seedRegisteredPlayer('fifo-third');
    const fourthPlayer = await harness.seedRegisteredPlayer('fifo-fourth');

    const first = await postMatchmakingRequest(harness.server.baseUrl, {}, harness.registeredHeaders);
    const second = await postMatchmakingRequest(harness.server.baseUrl, {}, harness.opponentHeaders);
    const third = await postMatchmakingRequest(harness.server.baseUrl, {}, thirdPlayer.headers);
    const fourth = await postMatchmakingRequest(harness.server.baseUrl, {}, fourthPlayer.headers);

    const thirdStatus = await getMatchmakingRequest(
      harness.server.baseUrl,
      third.body.requestId,
      thirdPlayer.headers
    );
    const fourthStatus = await getMatchmakingRequest(
      harness.server.baseUrl,
      fourth.body.requestId,
      fourthPlayer.headers
    );

    assert.equal(first.status, 202);
    assert.equal(second.status, 201);
    assert.equal(thirdStatus.body.status, 'matched');
    assert.equal(fourthStatus.body.status, 'matched');
    assert.equal(thirdStatus.body.matchId, fourthStatus.body.matchId);
  } finally {
    await harness.close();
  }
});

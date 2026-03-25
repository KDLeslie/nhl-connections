/* Purpose: Verify UC-41 concurrent bursts create parallel matches quickly and keep match state isolated. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchmakingRequest, postMatchmakingRequest } from '../../helpers/http.js';
import { createMatchmakingHarness } from '../../helpers/matchmaking-harness.js';

test('concurrent request bursts produce independent matched pairs without cross-match leakage', async () => {
  const harness = await createMatchmakingHarness();

  try {
    const players = [harness.registeredHeaders, harness.opponentHeaders];
    for (let index = 0; index < 18; index += 1) {
      const seeded = await harness.seedRegisteredPlayer(`burst-${index}`);
      players.push(seeded.headers);
    }

    const responses = await Promise.all(
      players.map((headers) => postMatchmakingRequest(harness.server.baseUrl, {}, headers))
    );
    const matchedResponses = responses.filter((response) => response.status === 201);

    assert.equal(responses.length, 20);
    assert.equal(matchedResponses.length, 10);
    assert.equal(
      new Set(matchedResponses.map((response) => response.body.matchId)).size,
      10
    );

    const firstStatus = await getMatchmakingRequest(
      harness.server.baseUrl,
      responses[0].body.requestId,
      players[0]
    );
    const secondStatus = await getMatchmakingRequest(
      harness.server.baseUrl,
      responses[1].body.requestId,
      players[1]
    );

    assert.equal(firstStatus.body.status, 'matched');
    assert.equal(secondStatus.body.status, 'matched');
    assert.equal(firstStatus.body.matchId, secondStatus.body.matchId);
  } finally {
    await harness.close();
  }
});

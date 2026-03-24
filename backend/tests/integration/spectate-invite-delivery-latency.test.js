/* Purpose: Verify UC-20 invite delivery stays within the documented create-flow latency threshold. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { performance } from 'node:perf_hooks';
import { SPECTATE_INVITE_LIMITS } from '../../src/services/spectate/spectateInviteRetryPolicy.js';
import { postSpectateInvites } from '../helpers/http.js';
import { createSpectateInviteHarness } from '../helpers/spectate-invite-harness.js';

test('spectate invite creation completes within the documented latency threshold', async () => {
  const harness = await createSpectateInviteHarness();

  try {
    const match = harness.createMatch();

    const startedAt = performance.now();
    const response = await postSpectateInvites(
      harness.server.baseUrl,
      match.matchId,
      {
        friendUserIds: [harness.onlineFriendAccount.accountId]
      },
      harness.hostHeaders
    );
    const elapsed = performance.now() - startedAt;

    assert.equal(response.status, 200);
    assert.ok(elapsed < SPECTATE_INVITE_LIMITS.deliveryTimeoutMilliseconds);
  } finally {
    await harness.close();
  }
});

/* Purpose: Verify UC-20 spectator invite acceptance stays within the documented join-flow latency threshold. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { performance } from 'node:perf_hooks';
import { SPECTATE_INVITE_LIMITS } from '../../src/services/spectate/spectateInviteRetryPolicy.js';
import {
  postSpectateInviteAccept,
  postSpectateInvites
} from '../helpers/http.js';
import { createSpectateInviteHarness } from '../helpers/spectate-invite-harness.js';

test('spectate invite acceptance completes within the documented latency threshold', async () => {
  const harness = await createSpectateInviteHarness();

  try {
    const match = harness.createMatch();
    const inviteResponse = await postSpectateInvites(
      harness.server.baseUrl,
      match.matchId,
      {
        friendUserIds: [harness.onlineFriendAccount.accountId]
      },
      harness.hostHeaders
    );

    const startedAt = performance.now();
    const acceptResponse = await postSpectateInviteAccept(
      harness.server.baseUrl,
      match.matchId,
      inviteResponse.body.invites[0].inviteId,
      harness.onlineFriendHeaders
    );
    const elapsed = performance.now() - startedAt;

    assert.equal(acceptResponse.status, 200);
    assert.ok(elapsed < SPECTATE_INVITE_LIMITS.acceptanceTimeoutMilliseconds);
  } finally {
    await harness.close();
  }
});

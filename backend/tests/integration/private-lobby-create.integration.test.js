/* Purpose: Verify UC-17 lobby creation persists invite-only state and host ownership end to end. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postPrivateLobbyCreate } from '../helpers/http.js';
import { createPrivateLobbyHarness } from '../helpers/private-lobby-harness.js';

test('private-lobby creation stores a host-owned invite-only lobby that stays off public listings', async () => {
  const harness = await createPrivateLobbyHarness();

  try {
    const response = await postPrivateLobbyCreate(
      harness.server.baseUrl,
      {
        settings: {
          matchTimerMinutes: 20,
          maxPlayers: 4,
          ruleVariants: ['captains_pick', 'team_shuffle'],
          turnTimerSeconds: 60
        }
      },
      harness.hostHeaders
    );

    const lobby = harness.context.lobby.services.lobbyRepository.getLobby(response.body.lobbyId);

    assert.equal(response.status, 201);
    assert.equal(lobby.hostAccountId, harness.hostAccount.accountId);
    assert.equal(lobby.visibility, 'private');
    assert.equal(lobby.status, 'pending');
    assert.equal(lobby.participants.length, 1);
    assert.deepEqual(
      harness.context.lobby.services.lobbyRepository.listPublicLobbies(),
      []
    );
  } finally {
    await harness.close();
  }
});

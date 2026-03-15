/* Purpose: Verify the private-lobby creation endpoint returns the documented host and invite payload. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postPrivateLobbyCreate } from '../helpers/http.js';
import { createPrivateLobbyHarness } from '../helpers/private-lobby-harness.js';

test('private-lobby creation returns the documented invite-only payload shape', async () => {
  const harness = await createPrivateLobbyHarness();

  try {
    const response = await postPrivateLobbyCreate(
      harness.server.baseUrl,
      {
        settings: {
          matchTimerMinutes: 15,
          maxPlayers: 4,
          ruleVariants: ['captains_pick'],
          turnTimerSeconds: 45
        }
      },
      {
        ...harness.hostHeaders,
        'Idempotency-Key': 'private-lobby-create-1'
      }
    );

    assert.equal(response.status, 201);
    assert.equal(typeof response.body.lobbyId, 'string');
    assert.equal(typeof response.body.hostParticipantId, 'string');
    assert.equal(response.body.status, 'pending');
    assert.equal(response.body.visibility, 'private');
    assert.equal(response.body.graceWindowSeconds, 600);
    assert.equal(response.body.idempotencyWindowSeconds, 30);
    assert.equal(response.body.settings.maxPlayers, 4);
    assert.equal(response.body.settings.turnTimerSeconds, 45);
    assert.equal(response.body.settings.matchTimerMinutes, 15);
    assert.deepEqual(response.body.settings.ruleVariants, ['captains_pick']);
    assert.match(response.body.inviteCode, /^[A-Z0-9]{8,}$/);
    assert.match(response.body.inviteLink, /\/join\/[A-Z0-9]+$/);
    assert.equal(response.body.participants.length, 1);
    assert.equal(response.body.participants[0].role, 'host');
  } finally {
    await harness.close();
  }
});

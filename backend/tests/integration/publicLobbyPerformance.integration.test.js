/* Purpose: Verify UC-18 public-lobby join and state-sync behavior stays within the documented SLA thresholds. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { performance } from 'node:perf_hooks';
import { PUBLIC_LOBBY_CONFIG } from '../../src/config/publicLobbyConfig.js';
import { postPublicLobbyJoin } from '../helpers/http.js';
import { createPublicLobbyHarness } from '../helpers/public-lobby-harness.js';

test('public-lobby join completes within the documented join and state-sync thresholds', async () => {
  const harness = await createPublicLobbyHarness();

  try {
    harness.seedPublicLobby({
      lobbyId: 'PUBLIC-PERFORMANCE',
      settings: {
        maxPlayers: 4,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    });

    const startedAt = performance.now();
    const response = await postPublicLobbyJoin(
      harness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      harness.registeredHeaders
    );
    const elapsedMilliseconds = performance.now() - startedAt;

    assert.equal(response.status, 200);
    assert.equal(response.body.result, 'assigned');
    assert.ok(elapsedMilliseconds < PUBLIC_LOBBY_CONFIG.joinTimeoutMilliseconds);
    assert.ok(elapsedMilliseconds < PUBLIC_LOBBY_CONFIG.stateSyncTimeoutMilliseconds);
  } finally {
    await harness.close();
  }
});

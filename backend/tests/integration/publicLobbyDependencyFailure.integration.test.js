/* Purpose: Verify UC-18 allows retry after transient matchmaking failures without duplicate assignments. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postPublicLobbyJoin } from '../helpers/http.js';
import { createPublicLobbyHarness } from '../helpers/public-lobby-harness.js';

test('public-lobby join returns a retryable service-unavailable error and succeeds on the next retry', async () => {
  const harness = await createPublicLobbyHarness({
    testControls: {
      publicLobbyMatchmakingFailuresRemaining: 1
    }
  });

  try {
    harness.seedPublicLobby({
      lobbyId: 'PUBLIC-DEPENDENCY',
      settings: {
        maxPlayers: 4,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    });

    const failedAttempt = await postPublicLobbyJoin(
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
      {
        ...harness.registeredHeaders,
        'Idempotency-Key': 'dependency-retry-key'
      }
    );

    assert.equal(failedAttempt.status, 503);
    assert.equal(failedAttempt.body.errorCode, 'SERVICE_UNAVAILABLE');
    assert.equal(failedAttempt.body.retryable, true);
    assert.equal(typeof failedAttempt.body.retryAfterSeconds, 'number');

    const retriedAttempt = await postPublicLobbyJoin(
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
      {
        ...harness.registeredHeaders,
        'Idempotency-Key': 'dependency-retry-key'
      }
    );

    assert.equal(retriedAttempt.status, 200);
    assert.equal(retriedAttempt.body.result, 'assigned');
    assert.equal(
      harness.context.lobby.services.joinAttemptService.listAssignments().filter(
        (assignment) => assignment.status === 'connected'
      ).length,
      1
    );
  } finally {
    await harness.close();
  }
});

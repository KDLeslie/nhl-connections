/* Purpose: Verify SC-005 reconnect success rate >= 95% within window. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc46Harness } from '../../helpers/uc46-test-harness.js';

test('within-window reconnect success rate meets 95% target', async () => {
  const harness = await createUc46Harness();
  try {
    const { disconnectDiagnosticsRecorder, reconnectService } =
      harness.context.disconnectHandling.services;
    harness.context.realtimeMatch.services.realtimeMatchService.updateMatchState(
      harness.matchId,
      {
        timerRemainingMs: 10_000
      }
    );

    const actor = {
      accountId: 'account-uc46-b',
      role: 'registered_user'
    };

    for (let i = 0; i < 20; i += 1) {
      if (i === 0) {
        reconnectService.reconnect({
          actor: {
            accountId: 'mismatch',
            role: 'registered_user'
          },
          matchId: harness.matchId,
          participantId: harness.participantBId
        });
      } else {
        reconnectService.reconnect({
          actor,
          matchId: harness.matchId,
          participantId: harness.participantBId
        });
      }
    }

    const summary = disconnectDiagnosticsRecorder.summarize(harness.matchId);
    assert.equal(summary.reconnectAttemptCount, 20);
    assert.equal(summary.reconnectSuccessRate >= 0.95, true);
  } finally {
    await harness.close();
  }
});

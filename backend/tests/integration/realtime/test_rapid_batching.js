/* Purpose: Verify UC-40 rapid updates consolidate into batched authoritative events without losing final state. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRealtimeMatchHarness } from '../../helpers/realtime-match-fixtures.js';

test('rapid batching consolidates sequential ordered states into one batched publish', async () => {
  const harness = await createRealtimeMatchHarness();
  const service = harness.context.realtimeMatch.services.realtimeMatchService;

  service.submitAction({
    action: {
      actionId: 'batch-1',
      expectedVersion: 0,
      nextTurnOwnerParticipantId: 'participant-guest'
    },
    actor: {
      accountId: 'account-uc40-host',
      role: 'registered_user'
    },
    matchId: harness.matchId,
    participantId: 'participant-host'
  });
  service.submitAction({
    action: {
      actionId: 'batch-2',
      expectedVersion: 1
    },
    actor: {
      guestSessionId: 'uc40-guest-session',
      role: 'guest_user'
    },
    matchId: harness.matchId,
    participantId: 'participant-guest'
  });

  const events = service.listPublishedEvents(harness.matchId);
  assert.equal(events.length, 2);
  assert.equal(events[1].payload.stateVersion, 2);
});

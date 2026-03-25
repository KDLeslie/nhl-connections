/* Purpose: Verify UC-40 concurrent matches avoid authoritative version regression and excessive skew. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRealtimeMatchHarness } from '../../helpers/realtime-match-fixtures.js';

test('concurrent matches maintain non-regressing authoritative versions', async () => {
  const harness = await createRealtimeMatchHarness();
  const service = harness.context.realtimeMatch.services.realtimeMatchService;
  service.createMatch({
    matchId: 'match-uc40-2',
    participants: [
      {
        accountId: 'account-uc40-host',
        participantId: 'participant-host-2',
        role: 'registered_user'
      },
      {
        guestSessionId: 'uc40-guest-session',
        participantId: 'participant-guest-2',
        role: 'guest_user'
      }
    ],
    turnOwnerParticipantId: 'participant-host-2'
  });

  service.submitAction({
    action: {
      actionId: 'match-1-action',
      expectedVersion: 0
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
      actionId: 'match-2-action',
      expectedVersion: 0
    },
    actor: {
      accountId: 'account-uc40-host',
      role: 'registered_user'
    },
    matchId: 'match-uc40-2',
    participantId: 'participant-host-2'
  });

  assert.equal(service.getMatch(harness.matchId).state.stateVersion, 1);
  assert.equal(service.getMatch('match-uc40-2').state.stateVersion, 1);
});

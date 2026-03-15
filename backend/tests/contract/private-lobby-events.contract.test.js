/* Purpose: Verify the private-lobby realtime publisher emits the documented event names and payloads. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  deletePrivateLobbyParticipant,
  postPrivateLobbyConnect,
  postPrivateLobbyCreate,
  postPrivateLobbyInviteRegenerate
} from '../helpers/http.js';
import { createPrivateLobbyHarness } from '../helpers/private-lobby-harness.js';

test('private-lobby realtime events follow the documented payload contracts', async () => {
  const harness = await createPrivateLobbyHarness({
    testControls: {
      initialLobbyConnectFailuresRemaining: 1
    }
  });

  try {
    const createResponse = await postPrivateLobbyCreate(
      harness.server.baseUrl,
      {
        settings: {
          maxPlayers: 4
        }
      },
      harness.hostHeaders
    );
    const lobbyId = createResponse.body.lobbyId;
    const participant = harness.context.lobby.services.lobbyRepository.addParticipant({
      joinedAt: harness.clock.now().toISOString(),
      lobbyId,
      participantId: 'participant-event-target',
      playerLabel: 'Event Target',
      role: 'invited'
    });

    await postPrivateLobbyInviteRegenerate(harness.server.baseUrl, lobbyId, harness.hostHeaders);
    await deletePrivateLobbyParticipant(
      harness.server.baseUrl,
      lobbyId,
      participant.participantId,
      harness.hostHeaders
    );
    const failedConnect = await postPrivateLobbyConnect(
      harness.server.baseUrl,
      lobbyId,
      harness.hostHeaders
    );

    assert.equal(failedConnect.status, 503);

    const events = harness.context.lobby.realtime.lobbyEventsPublisher.listPublishedEvents(lobbyId);

    assert.equal(events.length, 4);
    assert.deepEqual(
      events.map((event) => event.eventType),
      ['lobby.created', 'lobby.invite_regenerated', 'lobby.participant_removed', 'lobby.connection_failed']
    );
    assert.equal(events[0].payload.status, 'pending');
    assert.equal(events[1].payload.invalidatedPrevious, true);
    assert.equal(events[2].payload.participantId, participant.participantId);
    assert.equal(events[3].payload.errorCode, 'REALTIME_CONNECT_FAILED');
    assert.equal(events[3].payload.retryable, true);
  } finally {
    await harness.close();
  }
});

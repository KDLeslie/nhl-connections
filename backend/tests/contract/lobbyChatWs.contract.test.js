/* Purpose: Verify the UC-23 realtime lobby-chat publisher emits the documented WebSocket-like event payloads. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createLobbyChatHarness } from '../setup/chatTestHarness.js';

test('lobby-chat realtime publisher emits message, history, duplicate, error, and locked payloads', async () => {
  const harness = await createLobbyChatHarness();

  try {
    const lobby = harness.createLobby();
    const joinedRegistered = harness.joinAsRegistered(lobby.lobbyId);
    const hostParticipant = harness.context.lobby.services.lobbyRepository
      .getLobby(lobby.lobbyId)
      .participants.find((participant) => participant.participantId === lobby.hostParticipantId);
    const registeredParticipant = joinedRegistered.lobby.participants.find(
      (participant) => participant.playerId === `account:${harness.registeredAccount.accountId}`
    );

    const subscriberEvents = [];
    const unsubscribe = harness.context.lobby.realtime.lobbyChatRealtimePublisher.subscribe(
      lobby.lobbyId,
      (event) => {
        subscriberEvents.push(event);
      }
    );

    const acceptedResult = harness.context.lobby.realtime.lobbyChatSocket.handleSend({
      clientMessageId: 'socket-1',
      content: 'socket hello',
      lobbyId: lobby.lobbyId,
      participant: hostParticipant
    });
    assert.equal(acceptedResult.kind, 'accepted');

    const historyResult = harness.context.lobby.realtime.lobbyChatSocket.handleRequestHistory({
      lobbyId: lobby.lobbyId,
      participant: hostParticipant
    });
    assert.equal(historyResult.messages.length, 1);

    const duplicateResult = harness.context.lobby.realtime.lobbyChatSocket.handleSend({
      clientMessageId: 'socket-1',
      content: 'socket hello',
      lobbyId: lobby.lobbyId,
      participant: hostParticipant
    });
    assert.equal(duplicateResult.kind, 'duplicate');

    harness.setPermission({
      lobbyId: lobby.lobbyId,
      participantId: registeredParticipant.participantId,
      permission: 'muted'
    });
    assert.throws(
      () =>
        harness.context.lobby.realtime.lobbyChatSocket.handleSend({
          clientMessageId: 'socket-muted',
          content: 'should fail',
          lobbyId: lobby.lobbyId,
          participant: registeredParticipant
        }),
      (error) => error.errorCode === 'CHAT_SEND_MUTED'
    );

    harness.markMatchStarted(lobby.lobbyId);
    assert.throws(
      () =>
        harness.context.lobby.realtime.lobbyChatSocket.handleSend({
          clientMessageId: 'socket-locked',
          content: 'locked',
          lobbyId: lobby.lobbyId,
          participant: hostParticipant
        }),
      (error) => error.errorCode === 'CHAT_LOCKED'
    );

    unsubscribe();
    const publishedEvents = harness.context.lobby.realtime.lobbyChatRealtimePublisher.listPublishedEvents(
      lobby.lobbyId
    );
    assert.deepEqual(
      publishedEvents.map((event) => event.eventType),
      [
        'lobby.chat.message',
        'lobby.chat.history',
        'lobby.chat.duplicate_suppressed',
        'lobby.chat.error',
        'lobby.chat.locked',
        'lobby.chat.error'
      ]
    );
    assert.equal(publishedEvents[0].payload.message.clientMessageId, 'socket-1');
    assert.equal(publishedEvents[1].payload.historyLimit, 50);
    assert.equal(publishedEvents[2].payload.clientMessageId, 'socket-1');
    assert.equal(publishedEvents[3].payload.error.errorCode, 'CHAT_SEND_MUTED');
    assert.equal(publishedEvents[4].payload.chatState, 'locked');
    assert.equal(publishedEvents[5].payload.error.errorCode, 'CHAT_LOCKED');
    assert.equal(subscriberEvents.length, 6);
  } finally {
    await harness.close();
  }
});

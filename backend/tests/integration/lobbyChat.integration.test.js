/* Purpose: Verify UC-23 moderation, reconnect resend, permission, and dependency failure behavior. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getLobbyChatHistory, postLobbyChatMessage } from '../helpers/http.js';
import { createLobbyChatHarness } from '../setup/chatTestHarness.js';

test('moderation blocks configured content, records audits, and preserves empty history', async () => {
  const harness = await createLobbyChatHarness();

  try {
    const lobby = harness.createLobby();
    const blockedResponse = await postLobbyChatMessage(
      harness.server.baseUrl,
      lobby.lobbyId,
      {
        clientMessageId: 'blocked-1',
        content: 'this message is blocked'
      },
      harness.hostHeaders
    );
    assert.equal(blockedResponse.status, 403);
    assert.equal(blockedResponse.body.errorCode, 'CHAT_MESSAGE_BLOCKED');

    const historyResponse = await getLobbyChatHistory(
      harness.server.baseUrl,
      lobby.lobbyId,
      harness.hostHeaders
    );
    assert.equal(historyResponse.body.messages.length, 0);
    assert.equal(harness.context.lobby.services.chatModerationAuditStore.listEntries().length, 1);
    assert.equal(
      harness.context.lobby.services.chatMetrics.listEvents()[0].type,
      'moderation_block'
    );
  } finally {
    await harness.close();
  }
});

test('disconnect queues one resend and reconnect delivers at most one message', async () => {
  const harness = await createLobbyChatHarness();

  try {
    const lobby = harness.createLobby();
    const joinedRegistered = harness.joinAsRegistered(lobby.lobbyId);
    const registeredParticipant = joinedRegistered.lobby.participants.find(
      (participant) => participant.playerId === `account:${harness.registeredAccount.accountId}`
    );

    const queuedResult = harness.context.lobby.realtime.lobbyChatSocket.handleSend({
      clientMessageId: 'reconnect-1',
      connectionState: 'disconnected',
      content: 'queued until reconnect',
      lobbyId: lobby.lobbyId,
      participant: registeredParticipant
    });
    assert.deepEqual(queuedResult, {
      clientMessageId: 'reconnect-1',
      kind: 'queued',
      queued: true
    });

    const flushResults = harness.context.lobby.realtime.lobbyChatSocket.flushQueuedRetries({
      lobbyId: lobby.lobbyId,
      participant: registeredParticipant
    });
    assert.equal(flushResults.length, 1);
    assert.equal(flushResults[0].kind, 'accepted');

    const secondFlush = harness.context.lobby.realtime.lobbyChatSocket.flushQueuedRetries({
      lobbyId: lobby.lobbyId,
      participant: registeredParticipant
    });
    assert.deepEqual(secondFlush, []);

    const duplicateResponse = await postLobbyChatMessage(
      harness.server.baseUrl,
      lobby.lobbyId,
      {
        clientMessageId: 'reconnect-1',
        content: 'queued until reconnect'
      },
      harness.registeredHeaders
    );
    assert.equal(duplicateResponse.status, 409);

    const historyResponse = await getLobbyChatHistory(
      harness.server.baseUrl,
      lobby.lobbyId,
      harness.registeredHeaders
    );
    assert.equal(historyResponse.body.messages.length, 1);
  } finally {
    await harness.close();
  }
});

test('muted participants can read but not send, while banned participants can do neither', async () => {
  const harness = await createLobbyChatHarness();

  try {
    const lobby = harness.createLobby();
    const joinedGuest = harness.joinAsGuest(lobby.lobbyId);
    const guestParticipant = joinedGuest.lobby.participants.find(
      (participant) => participant.playerId === `guest:${harness.guestSession.guestSessionId}`
    );

    await postLobbyChatMessage(
      harness.server.baseUrl,
      lobby.lobbyId,
      {
        clientMessageId: 'host-1',
        content: 'history for guests'
      },
      harness.hostHeaders
    );

    harness.setPermission({
      lobbyId: lobby.lobbyId,
      participantId: guestParticipant.participantId,
      permission: 'muted'
    });
    const mutedHistory = await getLobbyChatHistory(
      harness.server.baseUrl,
      lobby.lobbyId,
      harness.guestHeaders
    );
    assert.equal(mutedHistory.status, 200);
    assert.equal(mutedHistory.body.messages.length, 1);

    const mutedSend = await postLobbyChatMessage(
      harness.server.baseUrl,
      lobby.lobbyId,
      {
        clientMessageId: 'guest-muted',
        content: 'cannot send'
      },
      harness.guestHeaders
    );
    assert.equal(mutedSend.status, 403);
    assert.equal(mutedSend.body.errorCode, 'CHAT_SEND_MUTED');

    harness.setPermission({
      lobbyId: lobby.lobbyId,
      participantId: guestParticipant.participantId,
      permission: 'banned'
    });
    const bannedHistory = await getLobbyChatHistory(
      harness.server.baseUrl,
      lobby.lobbyId,
      harness.guestHeaders
    );
    assert.equal(bannedHistory.status, 403);
    assert.equal(bannedHistory.body.errorCode, 'CHAT_HISTORY_FORBIDDEN');

    const bannedSend = await postLobbyChatMessage(
      harness.server.baseUrl,
      lobby.lobbyId,
      {
        clientMessageId: 'guest-banned',
        content: 'cannot send'
      },
      harness.guestHeaders
    );
    assert.equal(bannedSend.status, 403);
    assert.equal(bannedSend.body.errorCode, 'CHAT_SEND_BANNED');
  } finally {
    await harness.close();
  }
});

test('history dependency failures surface retryable unavailable responses', async () => {
  const harness = await createLobbyChatHarness({
    testControls: {
      chatHistoryFailuresRemaining: 1
    }
  });

  try {
    const lobby = harness.createLobby();
    const response = await getLobbyChatHistory(
      harness.server.baseUrl,
      lobby.lobbyId,
      harness.hostHeaders
    );
    assert.equal(response.status, 503);
    assert.deepEqual(response.body, {
      category: 'dependency',
      details: {
        operation: 'history'
      },
      errorCode: 'CHAT_HISTORY_UNAVAILABLE',
      message: 'Recent lobby chat is unavailable right now.',
      retryable: true
    });
  } finally {
    await harness.close();
  }
});

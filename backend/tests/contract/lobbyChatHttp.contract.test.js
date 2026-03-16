/* Purpose: Verify the UC-23 HTTP contract for lobby-chat history, send, duplicate suppression, and rate limits. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getLobbyChatHistory, postLobbyChatMessage } from '../helpers/http.js';
import { createLobbyChatHarness } from '../setup/chatTestHarness.js';

test('lobby-chat HTTP contract returns history, delivered messages, duplicate suppression, and rate-limit metadata', async () => {
  const harness = await createLobbyChatHarness();

  try {
    const lobby = harness.createLobby();
    const sendResponse = await postLobbyChatMessage(
      harness.server.baseUrl,
      lobby.lobbyId,
      {
        clientMessageId: 'msg-1',
        content: 'First lobby chat message'
      },
      harness.hostHeaders
    );

    assert.equal(sendResponse.status, 201);
    assert.equal(sendResponse.body.lobbyId, lobby.lobbyId);
    assert.equal(sendResponse.body.deliverySequence, 1);
    assert.equal(sendResponse.body.senderId, `account:${harness.hostAccount.accountId}`);

    const historyResponse = await getLobbyChatHistory(
      harness.server.baseUrl,
      lobby.lobbyId,
      harness.hostHeaders
    );
    assert.equal(historyResponse.status, 200);
    assert.equal(historyResponse.body.historyLimit, 50);
    assert.equal(historyResponse.body.messages.length, 1);
    assert.equal(historyResponse.body.messages[0].messageId, sendResponse.body.messageId);

    const duplicateResponse = await postLobbyChatMessage(
      harness.server.baseUrl,
      lobby.lobbyId,
      {
        clientMessageId: 'msg-1',
        content: 'First lobby chat message'
      },
      harness.hostHeaders
    );
    assert.equal(duplicateResponse.status, 409);
    assert.equal(duplicateResponse.body.duplicate, true);
    assert.equal(duplicateResponse.body.existingMessage.messageId, sendResponse.body.messageId);

    for (let index = 2; index <= 5; index += 1) {
      const acceptedResponse = await postLobbyChatMessage(
        harness.server.baseUrl,
        lobby.lobbyId,
        {
          clientMessageId: `msg-${index}`,
          content: `Chat ${index}`
        },
        harness.hostHeaders
      );
      assert.equal(acceptedResponse.status, 201);
    }

    const rateLimitedResponse = await postLobbyChatMessage(
      harness.server.baseUrl,
      lobby.lobbyId,
      {
        clientMessageId: 'msg-6',
        content: 'Chat 6'
      },
      harness.hostHeaders
    );
    assert.equal(rateLimitedResponse.status, 429);
    assert.deepEqual(rateLimitedResponse.body.errorCode, 'CHAT_RATE_LIMITED');
    assert.equal(rateLimitedResponse.body.category, 'rate_limit');
    assert.equal(rateLimitedResponse.body.retryable, true);
    assert.equal(rateLimitedResponse.body.retryAfterSeconds, 15);
    assert.equal(typeof rateLimitedResponse.body.cooldownEndsAt, 'string');
    assert.deepEqual(rateLimitedResponse.body.details, {
      rateLimitMaxMessages: 5,
      rateLimitWindowSeconds: 10
    });
  } finally {
    await harness.close();
  }
});

test('lobby-chat HTTP contract rejects unauthenticated and banned history requests and returns structured validation failures', async () => {
  const harness = await createLobbyChatHarness();

  try {
    const lobby = harness.createLobby();
    const joinedGuest = harness.joinAsGuest(lobby.lobbyId);

    const unauthenticatedHistory = await getLobbyChatHistory(
      harness.server.baseUrl,
      lobby.lobbyId
    );
    assert.equal(unauthenticatedHistory.status, 401);
    assert.deepEqual(unauthenticatedHistory.body, {
      category: 'authentication',
      errorCode: 'CHAT_UNAUTHENTICATED',
      message: 'Authentication is required to access lobby chat.',
      retryable: false
    });

    harness.setPermission({
      lobbyId: lobby.lobbyId,
      participantId: joinedGuest.lobby.participants.find(
        (participant) => participant.playerId === `guest:${harness.guestSession.guestSessionId}`
      ).participantId,
      permission: 'banned'
    });
    const bannedHistory = await getLobbyChatHistory(
      harness.server.baseUrl,
      lobby.lobbyId,
      harness.guestHeaders
    );
    assert.equal(bannedHistory.status, 403);
    assert.equal(bannedHistory.body.errorCode, 'CHAT_HISTORY_FORBIDDEN');
    assert.equal(bannedHistory.body.details.permissionState, 'banned');

    const validationFailure = await postLobbyChatMessage(
      harness.server.baseUrl,
      lobby.lobbyId,
      {
        clientMessageId: 'msg-invalid',
        content: '   '
      },
      harness.hostHeaders
    );
    assert.equal(validationFailure.status, 400);
    assert.equal(validationFailure.body.errorCode, 'CHAT_MESSAGE_EMPTY');
    assert.equal(validationFailure.body.category, 'validation');
    assert.equal(validationFailure.body.retryable, true);
    assert.deepEqual(validationFailure.body.details, {
      field: 'content'
    });
  } finally {
    await harness.close();
  }
});

/* Purpose: Verify the UC-23 lobby-chat client maps HTTP responses and local realtime events into stable UI results. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createLobbyChatEventsClient,
  getLobbyChatHistory,
  sendLobbyChatMessage
} from './lobbyChatClient';

describe('lobbyChatClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps successful history and send responses with the correct session headers', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            historyLimit: 50,
            lobbyId: 'LOBBY123',
            messages: []
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            clientMessageId: 'chat-1',
            content: 'hello',
            createdAt: '2026-03-16T18:00:00.000Z',
            deliverySequence: 1,
            lobbyId: 'LOBBY123',
            messageId: 'message-1',
            senderDisplayName: 'Host',
            senderId: 'account:host'
          }),
          {
            status: 201
          }
        )
      );

    await expect(
      getLobbyChatHistory({
        lobbyId: 'LOBBY123',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      history: {
        historyLimit: 50,
        lobbyId: 'LOBBY123',
        messages: []
      },
      kind: 'success'
    });

    await expect(
      sendLobbyChatMessage({
        clientMessageId: 'chat-1',
        content: 'hello',
        lobbyId: 'LOBBY123',
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      })
    ).resolves.toEqual({
      kind: 'success',
      message: {
        clientMessageId: 'chat-1',
        content: 'hello',
        createdAt: '2026-03-16T18:00:00.000Z',
        deliverySequence: 1,
        lobbyId: 'LOBBY123',
        messageId: 'message-1',
        senderDisplayName: 'Host',
        senderId: 'account:host'
      }
    });

    expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/lobbies/LOBBY123/chat/messages', {
      headers: {
        'x-session-id': 'session-1'
      },
      method: 'GET'
    });
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/lobbies/LOBBY123/chat/messages', {
      body: JSON.stringify({
        clientMessageId: 'chat-1',
        content: 'hello'
      }),
      headers: {
        'content-type': 'application/json',
        'x-guest-session-id': 'guest-1',
        'x-player-role': 'guest_user'
      },
      method: 'POST'
    });
  });

  it('maps duplicate and error responses and throws on unexpected statuses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            clientMessageId: 'chat-1',
            duplicate: true,
            existingMessage: {
              clientMessageId: 'chat-1',
              content: 'hello',
              createdAt: '2026-03-16T18:00:00.000Z',
              deliverySequence: 1,
              lobbyId: 'LOBBY123',
              messageId: 'message-1',
              senderDisplayName: 'Host',
              senderId: 'account:host'
            }
          }),
          {
            status: 409
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            category: 'rate_limit',
            cooldownEndsAt: '2026-03-16T18:00:15.000Z',
            details: {
              rateLimitMaxMessages: 5
            },
            errorCode: 'CHAT_RATE_LIMITED',
            message: 'Slow down. Try again in 15s.',
            retryAfterSeconds: 15,
            retryable: true
          }),
          {
            status: 429
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            weird: true
          }),
          {
            status: 418
          }
        )
      );

    await expect(
      sendLobbyChatMessage({
        clientMessageId: 'chat-1',
        content: 'hello',
        lobbyId: 'LOBBY123',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      clientMessageId: 'chat-1',
      existingMessage: {
        clientMessageId: 'chat-1',
        content: 'hello',
        createdAt: '2026-03-16T18:00:00.000Z',
        deliverySequence: 1,
        lobbyId: 'LOBBY123',
        messageId: 'message-1',
        senderDisplayName: 'Host',
        senderId: 'account:host'
      },
      kind: 'duplicate'
    });

    await expect(
      getLobbyChatHistory({
        lobbyId: 'LOBBY123',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      category: 'rate_limit',
      cooldownEndsAt: '2026-03-16T18:00:15.000Z',
      details: {
        rateLimitMaxMessages: 5
      },
      errorCode: 'CHAT_RATE_LIMITED',
      kind: 'error',
      message: 'Slow down. Try again in 15s.',
      retryAfterSeconds: 15,
      retryable: true
    });

    await expect(
      getLobbyChatHistory({
        lobbyId: 'LOBBY123',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).rejects.toThrow(/unexpected lobby chat history response/i);
  });

  it('short-circuits unauthenticated callers and exposes a replayable local event bus', async () => {
    const eventClient = createLobbyChatEventsClient();
    const listener = vi.fn();
    const unsubscribe = eventClient.subscribe(listener);

    const publishedEvent = eventClient.publish({
      lobbyId: 'LOBBY123',
      message: {
        clientMessageId: 'chat-1',
        content: 'hello',
        createdAt: '2026-03-16T18:00:00.000Z',
        deliverySequence: 1,
        lobbyId: 'LOBBY123',
        messageId: 'message-1',
        senderDisplayName: 'Host',
        senderId: 'account:host'
      },
      type: 'lobby.chat.message'
    });
    publishedEvent.message.content = 'mutated';
    unsubscribe();
    eventClient.publish({
      lobbyId: 'LOBBY123',
      message: {
        clientMessageId: 'chat-2',
        content: 'second',
        createdAt: '2026-03-16T18:00:01.000Z',
        deliverySequence: 2,
        lobbyId: 'LOBBY123',
        messageId: 'message-2',
        senderDisplayName: 'Host',
        senderId: 'account:host'
      },
      type: 'lobby.chat.message'
    });

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls[0][0].message.content).toBe('hello');
    expect(eventClient.listEvents()).toHaveLength(2);

    await expect(
      getLobbyChatHistory({
        lobbyId: 'LOBBY123',
        sessionContext: null
      })
    ).resolves.toEqual({
      category: 'authentication',
      errorCode: 'CHAT_UNAUTHENTICATED',
      kind: 'error',
      message: 'Authentication is required to access lobby chat.',
      retryable: false
    });
  });

  it('short-circuits unauthenticated sends and throws on unexpected send statuses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          weird: true
        }),
        {
          status: 418
        }
      )
    );

    await expect(
      sendLobbyChatMessage({
        clientMessageId: 'chat-unauth',
        content: 'hello',
        lobbyId: 'LOBBY123',
        sessionContext: null
      })
    ).resolves.toEqual({
      category: 'authentication',
      errorCode: 'CHAT_UNAUTHENTICATED',
      kind: 'error',
      message: 'Authentication is required to access lobby chat.',
      retryable: false
    });

    await expect(
      sendLobbyChatMessage({
        clientMessageId: 'chat-weird',
        content: 'hello',
        lobbyId: 'LOBBY123',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).rejects.toThrow(/unexpected lobby chat send response/i);
  });

  it('maps send error responses into structured error results', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          category: 'authorization',
          details: {
            permissionState: 'muted'
          },
          errorCode: 'CHAT_SEND_MUTED',
          message: 'You are muted and cannot send lobby messages.',
          retryable: false
        }),
        {
          status: 403
        }
      )
    );

    await expect(
      sendLobbyChatMessage({
        clientMessageId: 'chat-muted',
        content: 'hello',
        lobbyId: 'LOBBY123',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      category: 'authorization',
      details: {
        permissionState: 'muted'
      },
      errorCode: 'CHAT_SEND_MUTED',
      kind: 'error',
      message: 'You are muted and cannot send lobby messages.',
      retryable: false
    });
  });
});

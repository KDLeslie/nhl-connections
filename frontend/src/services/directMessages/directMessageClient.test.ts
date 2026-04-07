/* Purpose: Verify the UC-24 direct-message client maps thread, send, hide, and access responses into stable unions. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getDirectMessageInbox,
  getDirectMessageThread,
  hideDirectMessageThread,
  sendDirectMessage
} from './directMessageClient';

describe('directMessageClient', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('maps a successful thread load and hide response for registered sessions', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            friendId: 'friend-1',
            messages: [],
            threadId: 'thread-1'
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(null, {
          status: 204
        })
      ));

    await expect(
      getDirectMessageThread({
        friendId: 'friend-1',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      kind: 'success',
      thread: {
        friendId: 'friend-1',
        messages: [],
        threadId: 'thread-1'
      }
    });

    await expect(
      hideDirectMessageThread({
        friendId: 'friend-1',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      hidden: true,
      kind: 'success'
    });
  });

  it('maps duplicate sends, rate-limit errors, and local access-denied states', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            clientMessageId: 'dm-1',
            dedupeWindowSeconds: 600,
            errorCode: 'DUPLICATE_MESSAGE',
            existingMessageId: 'message-1',
            message: 'Duplicate message suppressed.',
            threadId: 'thread-1'
          }),
          {
            status: 409
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'RATE_LIMITED',
            limitWindowSeconds: 60,
            maxAcceptedMessages: 20,
            message: 'Slow down.',
            retryAfterSeconds: 60,
            retryable: true
          }),
          {
            status: 429
          }
        )
      ));

    await expect(
      sendDirectMessage({
        clientMessageId: 'dm-1',
        content: 'hello',
        friendId: 'friend-1',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      clientMessageId: 'dm-1',
      dedupeWindowSeconds: 600,
      existingMessageId: 'message-1',
      kind: 'duplicate',
      threadId: 'thread-1'
    });

    await expect(
      sendDirectMessage({
        clientMessageId: 'dm-2',
        content: 'hello',
        friendId: 'friend-1',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      errorCode: 'RATE_LIMITED',
      kind: 'error',
      limitWindowSeconds: 60,
      maxAcceptedMessages: 20,
      message: 'Slow down.',
      retryAfterSeconds: 60,
      retryable: true
    });

    await expect(
      getDirectMessageThread({
        friendId: 'friend-1',
        sessionContext: null
      })
    ).resolves.toEqual({
      errorCode: 'DIRECT_MESSAGE_UNAUTHENTICATED',
      kind: 'error',
      message: 'Sign in with a registered account to use direct messages.',
      retryable: false
    });

    await expect(
      sendDirectMessage({
        clientMessageId: 'guest-send',
        content: 'hello',
        friendId: 'friend-1',
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      })
    ).resolves.toEqual({
      errorCode: 'DIRECT_MESSAGE_FORBIDDEN',
      kind: 'error',
      message: 'Direct messages are only available to registered players.',
      retryable: false
    });
  });

  it('fills duplicate-send fallbacks when the server omits optional identifiers', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          errorCode: 'DUPLICATE_MESSAGE',
          message: 'Duplicate message suppressed.'
        }),
        {
          status: 409
        }
      )
    ));

    await expect(
      sendDirectMessage({
        clientMessageId: 'dm-fallback',
        content: 'hello',
        friendId: 'friend-1',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      clientMessageId: 'dm-fallback',
      dedupeWindowSeconds: 600,
      existingMessageId: '',
      kind: 'duplicate',
      threadId: ''
    });
  });

  it('maps successful sends plus server-reported thread and hide errors', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            clientMessageId: 'dm-1',
            content: 'hello',
            createdAt: '2026-03-16T20:00:00.000Z',
            deliveryState: 'delivered_online',
            messageId: 'message-1',
            recipientId: 'friend-1',
            senderId: 'account-1',
            threadId: 'thread-1'
          }),
          {
            status: 201
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'DIRECT_MESSAGE_HISTORY_UNAVAILABLE',
            message: 'History is unavailable right now.',
            retryable: true
          }),
          {
            status: 503
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'DIRECT_MESSAGE_FORBIDDEN',
            message: 'Only confirmed friends can exchange direct messages.',
            retryable: false
          }),
          {
            status: 403
          }
        )
      ));

    await expect(
      sendDirectMessage({
        clientMessageId: 'dm-1',
        content: 'hello',
        friendId: 'friend-1',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      kind: 'success',
      message: {
        clientMessageId: 'dm-1',
        content: 'hello',
        createdAt: '2026-03-16T20:00:00.000Z',
        deliveryState: 'delivered_online',
        messageId: 'message-1',
        recipientId: 'friend-1',
        senderId: 'account-1',
        threadId: 'thread-1'
      }
    });

    await expect(
      getDirectMessageThread({
        friendId: 'friend-1',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      errorCode: 'DIRECT_MESSAGE_HISTORY_UNAVAILABLE',
      kind: 'error',
      message: 'History is unavailable right now.',
      retryable: true
    });

    await expect(
      hideDirectMessageThread({
        friendId: 'friend-1',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      errorCode: 'DIRECT_MESSAGE_FORBIDDEN',
      kind: 'error',
      message: 'Only confirmed friends can exchange direct messages.',
      retryable: false
    });
  });

  it('returns local access errors for hide requests when no registered session is available', async () => {
    await expect(
      hideDirectMessageThread({
        friendId: 'friend-1',
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      })
    ).resolves.toEqual({
      errorCode: 'DIRECT_MESSAGE_FORBIDDEN',
      kind: 'error',
      message: 'Direct messages are only available to registered players.',
      retryable: false
    });
  });

  it('throws for unexpected server responses so the caller can surface a generic fallback', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            unexpected: true
          }),
          {
            status: 418
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            unexpected: true
          }),
          {
            status: 418
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            unexpected: true
          }),
          {
            status: 418
          }
        )
      ));

    await expect(
      getDirectMessageThread({
        friendId: 'friend-1',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).rejects.toThrow(/unexpected direct-message thread response/i);

    await expect(
      hideDirectMessageThread({
        friendId: 'friend-1',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).rejects.toThrow(/unexpected direct-message hide response/i);

    await expect(
      sendDirectMessage({
        clientMessageId: 'dm-3',
        content: 'hello',
        friendId: 'friend-1',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).rejects.toThrow(/unexpected direct-message send response/i);
  });

  it('maps inbox loads, inbox errors, local access errors, and unexpected inbox responses', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [
              {
                friendUserId: 'friend-1',
                message: {
                  clientMessageId: 'dm-inbox-1',
                  content: 'hello from inbox',
                  createdAt: '2026-03-16T21:00:00.000Z',
                  deliveryState: 'presented_after_reconnect',
                  messageId: 'message-inbox-1',
                  recipientId: 'account-1',
                  senderId: 'friend-1',
                  threadId: 'thread-1'
                }
              }
            ]
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'DIRECT_MESSAGE_HISTORY_UNAVAILABLE',
            message: 'Inbox is unavailable right now.',
            retryable: true
          }),
          {
            status: 503
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            unexpected: true
          }),
          {
            status: 418
          }
        )
      ));

    await expect(
      getDirectMessageInbox({
        limit: 5,
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      items: [
        {
          friendUserId: 'friend-1',
          message: {
            clientMessageId: 'dm-inbox-1',
            content: 'hello from inbox',
            createdAt: '2026-03-16T21:00:00.000Z',
            deliveryState: 'presented_after_reconnect',
            messageId: 'message-inbox-1',
            recipientId: 'account-1',
            senderId: 'friend-1',
            threadId: 'thread-1'
          }
        }
      ],
      kind: 'success'
    });

    await expect(
      getDirectMessageInbox({
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      errorCode: 'DIRECT_MESSAGE_HISTORY_UNAVAILABLE',
      kind: 'error',
      message: 'Inbox is unavailable right now.',
      retryable: true
    });

    await expect(
      getDirectMessageInbox({
        sessionContext: null
      })
    ).resolves.toEqual({
      errorCode: 'DIRECT_MESSAGE_UNAUTHENTICATED',
      kind: 'error',
      message: 'Sign in with a registered account to use direct messages.',
      retryable: false
    });

    await expect(
      getDirectMessageInbox({
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      })
    ).resolves.toEqual({
      errorCode: 'DIRECT_MESSAGE_FORBIDDEN',
      kind: 'error',
      message: 'Direct messages are only available to registered players.',
      retryable: false
    });

    await expect(
      getDirectMessageInbox({
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).rejects.toThrow(/unexpected direct-message inbox response/i);
  });
});

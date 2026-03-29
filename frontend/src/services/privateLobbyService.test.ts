/* Purpose: Verify the private-lobby client maps API responses into stable UI-friendly result unions. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  closePrivateLobby,
  connectPrivateLobby,
  createPrivateLobby,
  getPrivateLobbyPowerupLoadout,
  getPrivateLobbyState,
  joinPrivateLobby,
  leavePrivateLobby,
  requestPrivateLobbyRematch,
  regeneratePrivateLobbyInvite,
  removePrivateLobbyParticipant,
  savePrivateLobbyPowerupLoadout,
  startPrivateLobbyMatch
} from './privateLobbyService';

describe('privateLobbyService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps a successful private-lobby creation response and forwards the idempotency key', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          graceWindowSeconds: 600,
          hostParticipantId: 'participant-host',
          idempotencyWindowSeconds: 30,
          inviteCode: 'INVITE123',
          inviteExpiresAt: '2026-03-16T18:00:00.000Z',
          inviteLink: 'https://example.test/lobbies/join/INVITE123',
          lobbyId: 'LOBBY123',
          participants: [
            {
              joinedAt: '2026-03-15T18:00:00.000Z',
              participantId: 'participant-host',
              playerLabel: 'Host',
              removedAt: null,
              role: 'host'
            }
          ],
          settings: {
            maxPlayers: 4,
            powerupSlotsPerPlayer: 2,
            turnTimerSeconds: 45
          },
          status: 'pending',
          visibility: 'private'
        }),
        {
          status: 201
        }
      )
    );

    const result = await createPrivateLobby({
      idempotencyKey: 'create-private-lobby-1',
      sessionId: 'session-1',
      settings: {
        maxPlayers: 4,
        powerupSlotsPerPlayer: 2,
        turnTimerSeconds: 45
      }
    });

    expect(fetchMock).toHaveBeenCalledWith('/api/lobbies/private', {
      body: JSON.stringify({
        settings: {
          maxPlayers: 4,
          powerupSlotsPerPlayer: 2,
          turnTimerSeconds: 45
        }
      }),
      headers: {
        'Idempotency-Key': 'create-private-lobby-1',
        'content-type': 'application/json',
        'x-session-id': 'session-1'
      },
      method: 'POST'
    });
    expect(result.kind).toBe('success');
    if (result.kind === 'success') {
      expect(result.lobby.inviteCode).toBe('INVITE123');
    }
  });

  it('maps error responses and throws on unexpected statuses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'INVALID_SETTINGS',
            fieldErrors: [
              {
                field: 'settings.maxPlayers',
                message: 'Pick 2 to 4 players.',
                reason: 'out_of_bounds'
              }
            ],
            message: 'Invalid settings.',
            retryable: false
          }),
          {
            status: 400
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'weird' }), {
          status: 418
        })
      );

    await expect(
      createPrivateLobby({
        sessionId: 'session-1',
        settings: {
          maxPlayers: 5
        }
      })
    ).resolves.toEqual({
      errorCode: 'INVALID_SETTINGS',
      fieldErrors: [
        {
          field: 'settings.maxPlayers',
          message: 'Pick 2 to 4 players.',
          reason: 'out_of_bounds'
        }
      ],
      kind: 'error',
      message: 'Invalid settings.',
      retryable: false
    });

    await expect(
      createPrivateLobby({
        sessionId: 'session-1',
        settings: {
          maxPlayers: 4
        }
      })
    ).rejects.toThrow(/unexpected private lobby create response/i);
  });

  it('maps connect, regenerate, and remove operations into success and error results', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            connectedAt: '2026-03-15T18:00:05.000Z',
            hostParticipantId: 'participant-host',
            lobbyId: 'LOBBY123',
            participants: [],
            recoverable: true,
            status: 'active'
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            invalidatedPrevious: true,
            inviteCode: 'INVITE456',
            inviteExpiresAt: '2026-03-16T18:05:00.000Z',
            inviteLink: 'https://example.test/lobbies/join/INVITE456',
            lobbyId: 'LOBBY123'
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
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'REALTIME_CONNECT_FAILED',
            message: 'Retry without re-creating the lobby.',
            retryAfterSeconds: 60,
            retryable: true
          }),
          {
            status: 503
          }
        )
      );

    await expect(
      connectPrivateLobby({
        lobbyId: 'LOBBY123',
        sessionId: 'session-1'
      })
    ).resolves.toEqual({
      kind: 'success',
      lobby: {
        connectedAt: '2026-03-15T18:00:05.000Z',
        hostParticipantId: 'participant-host',
        lobbyId: 'LOBBY123',
        participants: [],
        recoverable: true,
        status: 'active'
      }
    });
    await expect(
      regeneratePrivateLobbyInvite({
        lobbyId: 'LOBBY123',
        sessionId: 'session-1'
      })
    ).resolves.toEqual({
      invite: {
        invalidatedPrevious: true,
        inviteCode: 'INVITE456',
        inviteExpiresAt: '2026-03-16T18:05:00.000Z',
        inviteLink: 'https://example.test/lobbies/join/INVITE456',
        lobbyId: 'LOBBY123'
      },
      kind: 'success'
    });
    await expect(
      removePrivateLobbyParticipant({
        lobbyId: 'LOBBY123',
        participantId: 'participant-friend',
        sessionId: 'session-1'
      })
    ).resolves.toEqual({
      kind: 'success'
    });
    await expect(
      connectPrivateLobby({
        lobbyId: 'LOBBY123',
        sessionId: 'session-1'
      })
    ).resolves.toEqual({
      errorCode: 'REALTIME_CONNECT_FAILED',
      kind: 'error',
      message: 'Retry without re-creating the lobby.',
      retryAfterSeconds: 60,
      retryable: true
    });
  });

  it('maps start-match responses into success and error results', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            graceWindowSeconds: 600,
            hostParticipantId: 'participant-host',
            idempotencyWindowSeconds: 30,
            inviteCode: 'INVITE123',
            inviteExpiresAt: '2026-03-16T18:00:00.000Z',
            inviteLink: 'https://example.test/lobbies/join/INVITE123',
            lobbyId: 'LOBBY123',
            matchStartedAt: '2026-03-15T18:02:00.000Z',
            participants: [],
            settings: {
              maxPlayers: 4,
              powerupSlotsPerPlayer: 2,
              turnTimerSeconds: 45
            },
            status: 'active',
            visibility: 'private'
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'LOBBY_NOT_READY',
            message: 'Lobby is not ready.',
            retryable: false
          }),
          {
            status: 409
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            message: 'unexpected start'
          }),
          {
            status: 418
          }
        )
      );

    await expect(
      startPrivateLobbyMatch({
        lobbyId: 'LOBBY123',
        sessionId: 'session-1'
      })
    ).resolves.toEqual({
      kind: 'success',
      lobby: {
        graceWindowSeconds: 600,
        hostParticipantId: 'participant-host',
        idempotencyWindowSeconds: 30,
        inviteCode: 'INVITE123',
        inviteExpiresAt: '2026-03-16T18:00:00.000Z',
        inviteLink: 'https://example.test/lobbies/join/INVITE123',
        lobbyId: 'LOBBY123',
        matchStartedAt: '2026-03-15T18:02:00.000Z',
        participants: [],
        settings: {
          maxPlayers: 4,
          powerupSlotsPerPlayer: 2,
          turnTimerSeconds: 45
        },
        status: 'active',
        visibility: 'private'
      }
    });

    await expect(
      startPrivateLobbyMatch({
        lobbyId: 'LOBBY123',
        sessionId: 'session-1'
      })
    ).resolves.toEqual({
      errorCode: 'LOBBY_NOT_READY',
      kind: 'error',
      message: 'Lobby is not ready.',
      retryable: false
    });

    await expect(
      startPrivateLobbyMatch({
        lobbyId: 'LOBBY123',
        sessionId: 'session-1'
      })
    ).rejects.toThrow(/unexpected private lobby start-match response/i);
  });

  it('maps rematch responses for authorized sessions and handles local-auth and unexpected failures', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            hostParticipantId: 'participant-host',
            lobbyId: 'LOBBY123',
            matchStartedAt: null,
            ownerTransferred: true,
            participants: [],
            settings: {
              matchTimerMinutes: 15,
              maxPlayers: 4,
              ruleVariants: ['captains_pick'],
              turnTimerSeconds: 45
            },
            status: 'active',
            visibility: 'private'
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'LOBBY_NOT_READY',
            message: 'Rematch is available once the current match has completed.',
            retryable: false
          }),
          {
            status: 409
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            message: 'unexpected rematch'
          }),
          {
            status: 418
          }
        )
      );

    await expect(
      requestPrivateLobbyRematch({
        lobbyId: 'LOBBY123',
        sessionContext: null
      })
    ).resolves.toEqual({
      errorCode: 'UNAUTHORIZED',
      kind: 'error',
      message: 'Start a guest session or sign in before requesting a rematch.'
    });

    await expect(
      requestPrivateLobbyRematch({
        lobbyId: 'LOBBY 123/ABC',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      kind: 'success',
      lobby: {
        hostParticipantId: 'participant-host',
        lobbyId: 'LOBBY123',
        matchStartedAt: null,
        ownerTransferred: true,
        participants: [],
        settings: {
          matchTimerMinutes: 15,
          maxPlayers: 4,
          ruleVariants: ['captains_pick'],
          turnTimerSeconds: 45
        },
        status: 'active',
        visibility: 'private'
      },
      ownerTransferred: true
    });
    expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/lobbies/private/LOBBY%20123%2FABC/rematch', {
      body: JSON.stringify({}),
      headers: {
        'content-type': 'application/json',
        'x-session-id': 'session-1'
      },
      method: 'POST'
    });

    await expect(
      requestPrivateLobbyRematch({
        lobbyId: 'LOBBY123',
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      })
    ).resolves.toEqual({
      errorCode: 'LOBBY_NOT_READY',
      kind: 'error',
      message: 'Rematch is available once the current match has completed.',
      retryable: false
    });
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/lobbies/private/LOBBY123/rematch', {
      body: JSON.stringify({}),
      headers: {
        'content-type': 'application/json',
        'x-guest-session-id': 'guest-1',
        'x-player-role': 'guest_user'
      },
      method: 'POST'
    });

    await expect(
      requestPrivateLobbyRematch({
        lobbyId: 'LOBBY123',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).rejects.toThrow(/unexpected private lobby rematch response/i);
  });

  it('maps invite-link joins for registered and guest sessions', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            connectedAt: '2026-03-15T18:00:05.000Z',
            hostParticipantId: 'participant-host',
            lobbyId: 'LOBBY123',
            participantId: 'participant-guest',
            participants: [
              {
                joinedAt: '2026-03-15T18:00:00.000Z',
                participantId: 'participant-host',
                playerLabel: 'Host',
                removedAt: null,
                role: 'host'
              },
              {
                joinedAt: '2026-03-15T18:00:05.000Z',
                participantId: 'participant-guest',
                playerLabel: 'Guest-join',
                removedAt: null,
                role: 'invited'
              }
            ],
            settings: {
              maxPlayers: 4,
              powerupSlotsPerPlayer: 2,
              turnTimerSeconds: 45
            },
            status: 'active',
            visibility: 'private'
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'INVITE_NOT_FOUND',
            message: 'Invite not found.',
            retryable: false
          }),
          {
            status: 404
          }
        )
      );

    await expect(
      joinPrivateLobby({
        inviteCode: 'INVITE123',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      kind: 'success',
      lobby: {
        connectedAt: '2026-03-15T18:00:05.000Z',
        hostParticipantId: 'participant-host',
        lobbyId: 'LOBBY123',
        participantId: 'participant-guest',
        participants: [
          {
            joinedAt: '2026-03-15T18:00:00.000Z',
            participantId: 'participant-host',
            playerLabel: 'Host',
            removedAt: null,
            role: 'host'
          },
          {
            joinedAt: '2026-03-15T18:00:05.000Z',
            participantId: 'participant-guest',
            playerLabel: 'Guest-join',
            removedAt: null,
            role: 'invited'
          }
        ],
        settings: {
          maxPlayers: 4,
          powerupSlotsPerPlayer: 2,
          turnTimerSeconds: 45
        },
        status: 'active',
        visibility: 'private'
      }
    });
    expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/lobbies/private/join', {
      body: JSON.stringify({
        inviteCode: 'INVITE123'
      }),
      headers: {
        'content-type': 'application/json',
        'x-session-id': 'session-1'
      },
      method: 'POST'
    });

    await expect(
      joinPrivateLobby({
        inviteCode: 'MISSING123',
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      })
    ).resolves.toEqual({
      errorCode: 'INVITE_NOT_FOUND',
      kind: 'error',
      message: 'Invite not found.',
      retryable: false
    });
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/lobbies/private/join', {
      body: JSON.stringify({
        inviteCode: 'MISSING123'
      }),
      headers: {
        'content-type': 'application/json',
        'x-guest-session-id': 'guest-1',
        'x-player-role': 'guest_user'
      },
      method: 'POST'
    });
  });

  it('returns an auth error locally and throws on unexpected join statuses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ message: 'unexpected join' }), {
        status: 418
      })
    );

    await expect(
      joinPrivateLobby({
        inviteCode: 'INVITE123',
        sessionContext: null
      })
    ).resolves.toEqual({
      errorCode: 'UNAUTHORIZED',
      kind: 'error',
      message: 'Start a guest session or sign in before joining a private lobby.'
    });

    await expect(
      joinPrivateLobby({
        inviteCode: 'INVITE123',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).rejects.toThrow(/unexpected private lobby join response/i);
  });

  it('maps private-lobby state polling, invitee leave, and host close operations', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            graceWindowSeconds: 600,
            hostParticipantId: 'participant-host',
            idempotencyWindowSeconds: 30,
            inviteCode: 'INVITE123',
            inviteExpiresAt: '2026-03-16T18:00:00.000Z',
            inviteLink: 'http://localhost:5173/lobbies/join/INVITE123',
            lobbyId: 'LOBBY123',
            participants: [],
            settings: {
              maxPlayers: 4,
              powerupSlotsPerPlayer: 2,
              turnTimerSeconds: 45
            },
            status: 'active',
            visibility: 'private'
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'LOBBY_EXPIRED',
            message: 'The private lobby expired before the host reconnected.',
            retryable: false
          }),
          {
            status: 409
          }
        )
      );

    await expect(
      getPrivateLobbyState({
        lobbyId: 'LOBBY123',
        participantId: 'participant-host',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      kind: 'success',
      lobby: {
        graceWindowSeconds: 600,
        hostParticipantId: 'participant-host',
        idempotencyWindowSeconds: 30,
        inviteCode: 'INVITE123',
        inviteExpiresAt: '2026-03-16T18:00:00.000Z',
        inviteLink: 'http://localhost:5173/lobbies/join/INVITE123',
        lobbyId: 'LOBBY123',
        participants: [],
        settings: {
          maxPlayers: 4,
          powerupSlotsPerPlayer: 2,
          turnTimerSeconds: 45
        },
        status: 'active',
        visibility: 'private'
      }
    });
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/lobbies/private/LOBBY123/state?participantId=participant-host',
      {
        headers: {
          'x-session-id': 'session-1'
        },
        method: 'GET'
      }
    );

    await expect(
      leavePrivateLobby({
        lobbyId: 'LOBBY123',
        participantId: 'participant-guest',
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      })
    ).resolves.toEqual({
      kind: 'success'
    });
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/lobbies/private/LOBBY123/participants/participant-guest', {
      headers: {
        'x-guest-session-id': 'guest-1',
        'x-player-role': 'guest_user'
      },
      method: 'DELETE'
    });

    await expect(
      closePrivateLobby({
        lobbyId: 'LOBBY123',
        sessionId: 'session-1'
      })
    ).resolves.toEqual({
      kind: 'success'
    });
    expect(fetchMock).toHaveBeenNthCalledWith(3, '/api/lobbies/private/LOBBY123', {
      headers: {
        'x-session-id': 'session-1'
      },
      method: 'DELETE'
    });

    await expect(
      getPrivateLobbyState({
        lobbyId: 'LOBBY123',
        participantId: 'participant-host',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      errorCode: 'LOBBY_EXPIRED',
      kind: 'error',
      message: 'The private lobby expired before the host reconnected.',
      retryable: false
    });
  });

  it('returns local auth errors and handles mapped or unexpected state, leave, and close failures', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'unexpected state' }), {
          status: 418
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'LOBBY_FORBIDDEN',
            message: 'Only invited participants can leave this lobby.',
            retryable: false
          }),
          {
            status: 403
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'unexpected leave' }), {
          status: 418
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'LOBBY_FORBIDDEN',
            message: 'Only the host may close this private lobby.',
            retryable: false
          }),
          {
            status: 403
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'unexpected close' }), {
          status: 418
        })
      );

    await expect(
      getPrivateLobbyState({
        lobbyId: 'LOBBY123',
        participantId: 'participant-host',
        sessionContext: null
      })
    ).resolves.toEqual({
      errorCode: 'UNAUTHORIZED',
      kind: 'error',
      message: 'Start a guest session or sign in before reading private lobby state.'
    });

    await expect(
      getPrivateLobbyState({
        lobbyId: 'LOBBY123',
        participantId: 'participant-host',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).rejects.toThrow(/unexpected private lobby state response/i);

    await expect(
      leavePrivateLobby({
        lobbyId: 'LOBBY123',
        participantId: 'participant-guest',
        sessionContext: null
      })
    ).resolves.toEqual({
      errorCode: 'UNAUTHORIZED',
      kind: 'error',
      message: 'Start a guest session or sign in before leaving a private lobby.'
    });

    await expect(
      leavePrivateLobby({
        lobbyId: 'LOBBY123',
        participantId: 'participant-guest',
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      })
    ).resolves.toEqual({
      errorCode: 'LOBBY_FORBIDDEN',
      kind: 'error',
      message: 'Only invited participants can leave this lobby.',
      retryable: false
    });

    await expect(
      leavePrivateLobby({
        lobbyId: 'LOBBY123',
        participantId: 'participant-guest',
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      })
    ).rejects.toThrow(/unexpected private lobby leave response/i);

    await expect(
      closePrivateLobby({
        lobbyId: 'LOBBY123',
        sessionId: 'session-1'
      })
    ).resolves.toEqual({
      errorCode: 'LOBBY_FORBIDDEN',
      kind: 'error',
      message: 'Only the host may close this private lobby.',
      retryable: false
    });

    await expect(
      closePrivateLobby({
        lobbyId: 'LOBBY123',
        sessionId: 'session-1'
      })
    ).rejects.toThrow(/unexpected private lobby close response/i);
  });

  it('maps regenerate/remove errors and throws on unexpected connect, regenerate, and remove statuses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'unexpected connect' }), {
          status: 418
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'LOBBY_FORBIDDEN',
            message: 'Only the host may regenerate the invite.',
            retryable: false
          }),
          {
            status: 403
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'unexpected invite' }), {
          status: 418
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'PARTICIPANT_REMOVAL_FORBIDDEN',
            message: 'Participants can only be removed before match start.',
            retryable: false
          }),
          {
            status: 409
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'unexpected remove' }), {
          status: 418
        })
      );

    await expect(
      connectPrivateLobby({
        lobbyId: 'LOBBY123',
        sessionId: 'session-1'
      })
    ).rejects.toThrow(/unexpected private lobby connect response/i);

    await expect(
      regeneratePrivateLobbyInvite({
        lobbyId: 'LOBBY123',
        sessionId: 'session-1'
      })
    ).resolves.toEqual({
      errorCode: 'LOBBY_FORBIDDEN',
      kind: 'error',
      message: 'Only the host may regenerate the invite.',
      retryable: false
    });

    await expect(
      regeneratePrivateLobbyInvite({
        lobbyId: 'LOBBY123',
        sessionId: 'session-1'
      })
    ).rejects.toThrow(/unexpected private lobby invite response/i);

    await expect(
      removePrivateLobbyParticipant({
        lobbyId: 'LOBBY123',
        participantId: 'participant-friend',
        sessionId: 'session-1'
      })
    ).resolves.toEqual({
      errorCode: 'PARTICIPANT_REMOVAL_FORBIDDEN',
      kind: 'error',
      message: 'Participants can only be removed before match start.',
      retryable: false
    });

    await expect(
      removePrivateLobbyParticipant({
        lobbyId: 'LOBBY123',
        participantId: 'participant-friend',
        sessionId: 'session-1'
      })
    ).rejects.toThrow(/unexpected private lobby remove response/i);
  });

  it('maps powerup loadout read and save responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            powerupOptions: [
              {
                description: 'Skip your turn and immediately pass play to the next player.',
                displayName: 'Skip',
                powerupId: 'skip'
              }
            ],
            selectedPowerupIds: ['skip', 'skip'],
            selectionLimit: 3,
            setupWindowState: 'open'
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'INVALID_SETTINGS',
            message: 'The selected powerup loadout is invalid.',
            retryable: false
          }),
          {
            status: 400
          }
        )
      );

    await expect(
      getPrivateLobbyPowerupLoadout({
        lobbyId: 'LOBBY123',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      kind: 'success',
      loadout: {
        powerupOptions: [
          {
            description: 'Skip your turn and immediately pass play to the next player.',
            displayName: 'Skip',
            powerupId: 'skip'
          }
        ],
        selectedPowerupIds: ['skip', 'skip'],
        selectionLimit: 3,
        setupWindowState: 'open'
      }
    });

    await expect(
      savePrivateLobbyPowerupLoadout({
        lobbyId: 'LOBBY123',
        selectedPowerupIds: ['skip'],
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      errorCode: 'INVALID_SETTINGS',
      kind: 'error',
      message: 'The selected powerup loadout is invalid.',
      retryable: false
    });
  });

  it('maps private-lobby powerup loadout save success responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          powerupOptions: [
            {
              description: 'Skip your turn and immediately pass play to the next player.',
              displayName: 'Skip',
              powerupId: 'skip'
            },
            {
              description: 'Block selected players or teams from being used on this turn.',
              displayName: 'Block',
              powerupId: 'block'
            }
          ],
          selectedPowerupIds: ['skip', 'block'],
          selectionLimit: 3,
          setupWindowState: 'open'
        }),
        {
          status: 200
        }
      )
    );

    await expect(
      savePrivateLobbyPowerupLoadout({
        lobbyId: 'LOBBY123',
        selectedPowerupIds: ['skip', 'block'],
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      kind: 'success',
      loadout: {
        powerupOptions: [
          {
            description: 'Skip your turn and immediately pass play to the next player.',
            displayName: 'Skip',
            powerupId: 'skip'
          },
          {
            description: 'Block selected players or teams from being used on this turn.',
            displayName: 'Block',
            powerupId: 'block'
          }
        ],
        selectedPowerupIds: ['skip', 'block'],
        selectionLimit: 3,
        setupWindowState: 'open'
      }
    });
  });

  it('maps and rejects read-loadout responses for expected error statuses and unexpected statuses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'LOBBY_FORBIDDEN',
            message: 'Only lobby participants can access this loadout.',
            retryable: false
          }),
          {
            status: 403
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            message: 'unexpected loadout response'
          }),
          {
            status: 418
          }
        )
      );

    await expect(
      getPrivateLobbyPowerupLoadout({
        lobbyId: 'LOBBY123',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      errorCode: 'LOBBY_FORBIDDEN',
      kind: 'error',
      message: 'Only lobby participants can access this loadout.',
      retryable: false
    });

    await expect(
      getPrivateLobbyPowerupLoadout({
        lobbyId: 'LOBBY123',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).rejects.toThrow(/unexpected private lobby loadout response/i);
  });

  it('returns unauthorized when reading private-lobby powerup loadout without a session', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');

    await expect(
      getPrivateLobbyPowerupLoadout({
        lobbyId: 'LOBBY123',
        sessionContext: null
      })
    ).resolves.toEqual({
      errorCode: 'UNAUTHORIZED',
      kind: 'error',
      message: 'Start a guest session or sign in before configuring powerups.'
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns unauthorized when saving private-lobby powerup loadout without a session', async () => {
    await expect(
      savePrivateLobbyPowerupLoadout({
        lobbyId: 'LOBBY123',
        selectedPowerupIds: ['skip'],
        sessionContext: null
      })
    ).resolves.toEqual({
      errorCode: 'UNAUTHORIZED',
      kind: 'error',
      message: 'Start a guest session or sign in before configuring powerups.'
    });
  });

  it('throws for unexpected private-lobby powerup loadout save statuses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          message: 'unexpected save payload'
        }),
        {
          status: 418
        }
      )
    );

    await expect(
      savePrivateLobbyPowerupLoadout({
        lobbyId: 'LOBBY123',
        selectedPowerupIds: ['skip'],
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).rejects.toThrow(/unexpected private lobby loadout save response/i);
  });
});

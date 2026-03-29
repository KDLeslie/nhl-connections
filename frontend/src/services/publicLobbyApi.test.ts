/* Purpose: Verify the public-lobby API client maps registered, guest, retry, and auth-failure branches. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PublicLobbyMatchmakingPreferences } from '../types/publicLobby';
import {
  createPublicLobby,
  getPublicLobbyState,
  joinPublicLobby,
  leavePublicLobby
} from './publicLobbyApi';

describe('publicLobbyApi', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns a local auth error without calling fetch when no session context is available', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');

    await expect(
      joinPublicLobby({
        sessionContext: null
      })
    ).resolves.toEqual({
      errorCode: 'UNAUTHORIZED',
      kind: 'error',
      message: 'Start a guest session or log in before joining public matchmaking.'
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('maps a successful registered-player assignment response and forwards the idempotency key', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          assignment: {
            assignmentId: 'assignment-1',
            connectToken: 'connect-1',
            idempotencyWindowSeconds: 30,
            lobbyId: 'PUBLIC-1',
            participantId: 'participant-1',
            stateSnapshot: {
              capturedAt: '2026-03-15T18:00:00.000Z',
              lobbyId: 'PUBLIC-1',
              participants: [
                {
                  displayName: 'Existing Skater',
                  participantId: 'participant-existing',
                  ready: true
                }
              ],
              readyStatus: {
                'participant-existing': true
              },
              settings: {
                maxPlayers: 4,
                ruleVariants: ['captains_pick'],
                timerRules: 'standard'
              },
              stateVersion: 2
            }
          },
          result: 'assigned'
        }),
        {
          status: 200
        }
      )
    );

    const result = await joinPublicLobby({
      idempotencyKey: 'join-public-1',
      sessionContext: {
        playerType: 'registered_user',
        sessionId: 'session-1'
      }
    });

    expect(fetchMock).toHaveBeenCalledWith('/api/lobbies/public/join', {
      body: JSON.stringify({
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 10,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      }),
      headers: {
        'Idempotency-Key': 'join-public-1',
        'content-type': 'application/json',
        'x-session-id': 'session-1'
      },
      method: 'POST'
    });
    expect(result).toEqual({
      assignment: {
        assignmentId: 'assignment-1',
        connectToken: 'connect-1',
        idempotencyWindowSeconds: 30,
        lobbyId: 'PUBLIC-1',
        participantId: 'participant-1',
        stateSnapshot: {
          capturedAt: '2026-03-15T18:00:00.000Z',
          lobbyId: 'PUBLIC-1',
          participants: [
            {
              displayName: 'Existing Skater',
              participantId: 'participant-existing',
              ready: true
            }
          ],
          readyStatus: {
            'participant-existing': true
          },
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          },
          stateVersion: 2
        }
      },
      kind: 'assigned'
    });
  });

  it('creates a public lobby for a guest player and accepts 201 responses', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          assignment: {
            assignmentId: 'assignment-create-1',
            connectToken: 'connect-create-1',
            idempotencyWindowSeconds: 30,
            lobbyId: 'PUBLIC-CREATE-1',
            participantId: 'participant-create-1',
            stateSnapshot: {
              capturedAt: '2026-03-15T18:00:00.000Z',
              lobbyId: 'PUBLIC-CREATE-1',
              participants: [
                {
                  displayName: 'Guest-Skate',
                  participantId: 'participant-create-1',
                  ready: false
                }
              ],
              readyStatus: {
                'participant-create-1': false
              },
              settings: {
                maxPlayers: 4,
                ruleVariants: ['captains_pick'],
                timerRules: 'standard'
              },
              stateVersion: 1
            }
          },
          result: 'assigned'
        }),
        {
          status: 201
        }
      )
    );
    const customPreferences: PublicLobbyMatchmakingPreferences = {
      region: 'us-east',
      settings: {
        maxPlayers: 4,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    };

    const result = await createPublicLobby({
      idempotencyKey: 'create-public-1',
      preferences: customPreferences,
      sessionContext: {
        guestSessionId: 'guest-1',
        playerType: 'guest_user'
      }
    });

    expect(fetchMock).toHaveBeenCalledWith('/api/lobbies/public', {
      body: JSON.stringify({
        preferences: customPreferences
      }),
      headers: {
        'Idempotency-Key': 'create-public-1',
        'content-type': 'application/json',
        'x-guest-session-id': 'guest-1',
        'x-player-role': 'guest_user'
      },
      method: 'POST'
    });
    expect(result).toEqual({
      assignment: {
        assignmentId: 'assignment-create-1',
        connectToken: 'connect-create-1',
        idempotencyWindowSeconds: 30,
        lobbyId: 'PUBLIC-CREATE-1',
        participantId: 'participant-create-1',
        stateSnapshot: {
          capturedAt: '2026-03-15T18:00:00.000Z',
          lobbyId: 'PUBLIC-CREATE-1',
          participants: [
            {
              displayName: 'Guest-Skate',
              participantId: 'participant-create-1',
              ready: false
            }
          ],
          readyStatus: {
            'participant-create-1': false
          },
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          },
          stateVersion: 1
        }
      },
      kind: 'assigned'
    });
  });

  it('fetches the latest public-lobby snapshot for the assigned participant and returns null for known polling failures', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            stateSnapshot: {
              capturedAt: '2026-03-15T18:00:05.000Z',
              lobbyId: 'PUBLIC-1',
              participants: [
                {
                  displayName: 'Existing Skater',
                  participantId: 'participant-existing',
                  ready: true
                },
                {
                  displayName: 'New Skater',
                  participantId: 'participant-new',
                  ready: false
                }
              ],
              readyStatus: {
                'participant-existing': true,
                'participant-new': false
              },
              settings: {
                maxPlayers: 4,
                ruleVariants: ['captains_pick'],
                timerRules: 'standard'
              },
              stateVersion: 3
            }
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'LOBBY_NOT_FOUND',
            message: 'The requested public lobby could not be found.'
          }),
          {
            status: 404
          }
        )
      );

    await expect(
      getPublicLobbyState({
        lobbyId: 'PUBLIC-1',
        participantId: 'participant-existing',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      capturedAt: '2026-03-15T18:00:05.000Z',
      lobbyId: 'PUBLIC-1',
      participants: [
        {
          displayName: 'Existing Skater',
          participantId: 'participant-existing',
          ready: true
        },
        {
          displayName: 'New Skater',
          participantId: 'participant-new',
          ready: false
        }
      ],
      readyStatus: {
        'participant-existing': true,
        'participant-new': false
      },
      settings: {
        maxPlayers: 4,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      },
      stateVersion: 3
    });

    expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/lobbies/public/PUBLIC-1/state?participantId=participant-existing', {
      headers: {
        'x-session-id': 'session-1'
      },
      method: 'GET'
    });

    await expect(
      getPublicLobbyState({
        lobbyId: 'PUBLIC-1',
        participantId: 'participant-existing',
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      })
    ).resolves.toBeNull();
  });

  it('returns null without polling fetch when no session context is available and throws on unexpected polling responses', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'teapot' }), {
          status: 418
        })
      );

    await expect(
      getPublicLobbyState({
        lobbyId: 'PUBLIC-1',
        participantId: 'participant-1',
        sessionContext: null
      })
    ).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();

    await expect(
      getPublicLobbyState({
        lobbyId: 'PUBLIC-1',
        participantId: 'participant-1',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).rejects.toThrow(/unexpected public lobby state response/i);
  });

  it('leaves an assigned public lobby and forwards keepalive when requested', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(null, {
        status: 204
      })
    );

    await expect(
      leavePublicLobby({
        keepalive: true,
        lobbyId: 'PUBLIC-1',
        participantId: 'participant-1',
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      })
    ).resolves.toEqual({
      kind: 'success'
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/lobbies/public/PUBLIC-1/participants/participant-1',
      {
        headers: {
          'x-guest-session-id': 'guest-1',
          'x-player-role': 'guest_user'
        },
        keepalive: true,
        method: 'DELETE'
      }
    );
  });

  it('returns a local auth error for leave, maps leave errors, and throws on unexpected leave responses', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'LOBBY_NOT_FOUND',
            message: 'The requested public lobby could not be found.'
          }),
          {
            status: 404
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'teapot' }), {
          status: 418
        })
      );

    await expect(
      leavePublicLobby({
        lobbyId: 'PUBLIC-1',
        participantId: 'participant-1',
        sessionContext: null
      })
    ).resolves.toEqual({
      errorCode: 'UNAUTHORIZED',
      kind: 'error',
      message: 'Start a guest session or log in before joining public matchmaking.'
    });
    expect(fetchMock).not.toHaveBeenCalled();

    await expect(
      leavePublicLobby({
        lobbyId: 'PUBLIC-1',
        participantId: 'participant-1',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      continuationHint: undefined,
      errorCode: 'LOBBY_NOT_FOUND',
      fieldErrors: undefined,
      kind: 'error',
      message: 'The requested public lobby could not be found.',
      retryAfterSeconds: undefined,
      retryable: undefined
    });

    await expect(
      leavePublicLobby({
        lobbyId: 'PUBLIC-1',
        participantId: 'participant-1',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).rejects.toThrow(/unexpected public lobby leave response/i);
  });

  it('maps guest no-lobby outcomes and retry-style success branches', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            message: 'No compatible public lobby is available right now.',
            options: ['continue_search', 'create_new_lobby', 'return_main_menu'],
            result: 'no_lobby'
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            message: 'The selected public lobby filled before your slot was confirmed.',
            result: 'retrying',
            retryAfterSeconds: 5
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            message: 'The selected public lobby already started and late join is disabled.',
            result: 'late_join_denied'
          }),
          {
            status: 200
          }
        )
      );

    await expect(
      joinPublicLobby({
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      })
    ).resolves.toEqual({
      kind: 'no_lobby',
      message: 'No compatible public lobby is available right now.',
      options: ['continue_search', 'create_new_lobby', 'return_main_menu']
    });

    await expect(
      joinPublicLobby({
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      })
    ).resolves.toEqual({
      kind: 'retrying',
      message: 'The selected public lobby filled before your slot was confirmed.',
      retryAfterSeconds: 5
    });

    await expect(
      joinPublicLobby({
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      })
    ).resolves.toEqual({
      kind: 'late_join_denied',
      message: 'The selected public lobby already started and late join is disabled.'
    });
  });

  it('uses fallback copy when success payloads omit optional matchmaking messages', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            result: 'no_lobby'
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            result: 'retrying'
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            result: 'late_join_denied'
          }),
          {
            status: 200
          }
        )
      );

    await expect(
      joinPublicLobby({
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      })
    ).resolves.toEqual({
      kind: 'no_lobby',
      message: 'No compatible public lobby is available right now.',
      options: []
    });

    await expect(
      joinPublicLobby({
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      })
    ).resolves.toEqual({
      kind: 'retrying',
      message: 'Retry matchmaking in a moment.',
      retryAfterSeconds: 0
    });

    await expect(
      joinPublicLobby({
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      })
    ).resolves.toEqual({
      kind: 'late_join_denied',
      message: 'Late join is not available for this lobby.'
    });
  });

  it('maps auth and retryable error responses and throws on unexpected statuses or payloads', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'UNAUTHORIZED',
            message: 'Please log in again.'
          }),
          {
            status: 401
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'SERVICE_UNAVAILABLE',
            message: 'Try again shortly.',
            retryAfterSeconds: 5,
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
            result: 'mystery'
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'teapot' }), {
          status: 418
        })
      );

    await expect(
      joinPublicLobby({
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      continuationHint: 'continue_as_guest',
      errorCode: 'UNAUTHORIZED',
      fieldErrors: undefined,
      kind: 'error',
      message: 'Please log in again.',
      retryAfterSeconds: undefined,
      retryable: undefined
    });

    await expect(
      joinPublicLobby({
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      })
    ).resolves.toEqual({
      continuationHint: undefined,
      errorCode: 'SERVICE_UNAVAILABLE',
      fieldErrors: undefined,
      kind: 'error',
      message: 'Try again shortly.',
      retryAfterSeconds: 5,
      retryable: true
    });

    await expect(
      joinPublicLobby({
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).rejects.toThrow(/unexpected public lobby join response/i);

    await expect(
      joinPublicLobby({
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).rejects.toThrow(/unexpected public lobby join response/i);
  });
});

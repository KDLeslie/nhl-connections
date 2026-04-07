/* Purpose: Cover UC-05 join-flow unit branches for validation, deduplication, placement, auth, and realtime helpers. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  JOIN_REJECTION_REASONS,
  JoinFlowError,
  createJoinFlowError,
  toJoinRejectedResponse
} from '../../src/api/errors/joinErrors.js';
import { createJoinMatchController } from '../../src/api/controllers/joinMatchController.js';
import { ApiError } from '../../src/api/error-handler.js';
import { getJoinMatchEnv } from '../../src/config/env.js';
import { createSessionAuthMiddleware } from '../../src/middleware/sessionAuth.js';
import { createJoinRequest } from '../../src/models/JoinRequest.js';
import { isSnapshotStale } from '../../src/models/SessionStateSnapshot.js';
import { createJoinFlowLogger } from '../../src/observability/logger.js';
import { createMatchChannel } from '../../src/realtime/matchChannel.js';
import { createJoinDeduplicationService } from '../../src/services/joinDeduplicationService.js';
import { createJoinPlacementService } from '../../src/services/joinPlacementService.js';
import { createJoinValidationService } from '../../src/services/joinValidationService.js';

test('join error helpers create known errors and normalize unknown failures', () => {
  const invalidCode = createJoinFlowError(JOIN_REJECTION_REASONS.INVALID_CODE);
  assert.equal(invalidCode.status, 400);
  assert.equal(invalidCode.reason, 'invalid_code');

  const rejected = toJoinRejectedResponse(new Error('unknown'));
  assert.equal(rejected.status, 400);
  assert.equal(rejected.body.reason, 'connection_failed');
  assert.equal(rejected.body.status, 'rejected');

  assert.throws(
    () => createJoinFlowError('missing_reason'),
    /Unknown join rejection reason/
  );
});

test('join match env loader reads defaults and honors explicit env overrides', () => {
  const previousEnv = {
    JOIN_MATCH_DEPENDENCY_TIMEOUT_MS: process.env.JOIN_MATCH_DEPENDENCY_TIMEOUT_MS,
    JOIN_MATCH_REALTIME_ENDPOINT: process.env.JOIN_MATCH_REALTIME_ENDPOINT,
    JOIN_MATCH_STATE_STALE_LIMIT_MS: process.env.JOIN_MATCH_STATE_STALE_LIMIT_MS,
    JOIN_MATCH_TIMEOUT_SECONDS: process.env.JOIN_MATCH_TIMEOUT_SECONDS
  };

  delete process.env.JOIN_MATCH_DEPENDENCY_TIMEOUT_MS;
  delete process.env.JOIN_MATCH_REALTIME_ENDPOINT;
  delete process.env.JOIN_MATCH_STATE_STALE_LIMIT_MS;
  delete process.env.JOIN_MATCH_TIMEOUT_SECONDS;
  const defaults = getJoinMatchEnv();
  assert.equal(defaults.randomMatchTimeoutSeconds, 60);
  assert.equal(defaults.realtimeEndpoint, '/realtime/matches');

  process.env.JOIN_MATCH_DEPENDENCY_TIMEOUT_MS = '4500';
  process.env.JOIN_MATCH_TIMEOUT_SECONDS = '75';
  process.env.JOIN_MATCH_REALTIME_ENDPOINT = '/ws/custom';
  process.env.JOIN_MATCH_STATE_STALE_LIMIT_MS = '5000';
  const custom = getJoinMatchEnv();
  assert.equal(custom.dependencyUnavailableTimeoutMilliseconds, 4500);
  assert.equal(custom.randomMatchTimeoutSeconds, 75);
  assert.equal(custom.realtimeEndpoint, '/ws/custom');
  assert.equal(custom.stateSnapshotMaxStalenessMilliseconds, 5000);

  process.env.JOIN_MATCH_DEPENDENCY_TIMEOUT_MS = previousEnv.JOIN_MATCH_DEPENDENCY_TIMEOUT_MS;
  process.env.JOIN_MATCH_REALTIME_ENDPOINT = previousEnv.JOIN_MATCH_REALTIME_ENDPOINT;
  process.env.JOIN_MATCH_STATE_STALE_LIMIT_MS = previousEnv.JOIN_MATCH_STATE_STALE_LIMIT_MS;
  process.env.JOIN_MATCH_TIMEOUT_SECONDS = previousEnv.JOIN_MATCH_TIMEOUT_SECONDS;
});

test('session auth middleware resolves registered and guest sessions and rejects invalid access', async () => {
  const authenticatedSessionModel = {
    findById(sessionId) {
      if (sessionId === 'registered') {
        return {
          accountId: 'account-1',
          role: 'registered_user',
          status: 'active'
        };
      }
      if (sessionId === 'admin') {
        return {
          accountId: 'admin-account',
          role: 'admin',
          status: 'active'
        };
      }
      if (sessionId === 'guest-role') {
        return {
          accountId: 'guest-role-account',
          role: 'guest_user',
          status: 'active'
        };
      }
      return null;
    }
  };
  const guestSessionModel = {
    findById(guestSessionId) {
      if (guestSessionId === 'guest-1') {
        return {
          playerState: {
            displayAlias: 'Guest Hero'
          },
          role: 'guest_user',
          status: 'active'
        };
      }
      return null;
    }
  };
  const auth = createSessionAuthMiddleware({
    authenticatedSessionModel,
    guestSessionModel,
    playerAccountModel: {
      findById(accountId) {
        if (accountId === 'account-1') {
          return {
            username: 'registered_player'
          };
        }

        if (accountId === 'account-presence-fallback') {
          return {
            username: 'presence_fallback_player'
          };
        }

        return null;
      }
    }
  });
  const middleware = auth.requireSession();

  await new Promise((resolve, reject) => {
    const request = {
      headers: {
        'x-session-id': 'registered'
      }
    };
    middleware(request, {}, (error) => {
      if (error) {
        reject(error);
        return;
      }

      assert.equal(request.joinPlayer.displayName, 'registered_player');
      assert.equal(request.joinPlayer.playerIdentity, 'account:account-1');
      resolve();
    });
  });

  await new Promise((resolve, reject) => {
    const request = {
      headers: {
        'x-session-id': 'admin'
      }
    };
    middleware(request, {}, (error) => {
      if (error) {
        reject(error);
        return;
      }

      assert.equal(request.joinPlayer.playerIdentity, 'account:admin-account');
      resolve();
    });
  });

  await new Promise((resolve, reject) => {
    const request = {
      headers: {
        'x-guest-session-id': 'guest-1',
        'x-player-role': 'guest_user'
      }
    };
    middleware(request, {}, (error) => {
      if (error) {
        reject(error);
        return;
      }

      assert.equal(request.joinPlayer.playerIdentity, 'guest:guest-1');
      resolve();
    });
  });

  await new Promise((resolve) => {
    middleware({
      headers: {
        'x-session-id': 'missing'
      }
    }, {}, (error) => {
      assert.equal(error instanceof JoinFlowError, true);
      assert.equal(error.reason, 'connection_failed');
      resolve();
    });
  });

  await new Promise((resolve) => {
    middleware({
      headers: {
        'x-session-id': 'guest-role'
      }
    }, {}, (error) => {
      assert.equal(error instanceof JoinFlowError, true);
      assert.equal(error.message, 'This role is not allowed to join live matches.');
      resolve();
    });
  });
});

test('session auth middleware covers guest fallback alias, invalid guest headers, and fully missing auth headers', async () => {
  const auth = createSessionAuthMiddleware({
    authenticatedSessionModel: {
      findById() {
        return null;
      }
    },
    guestSessionModel: {
      findById(guestSessionId) {
        if (guestSessionId === 'guest-abcdef') {
          return {
            playerState: {},
            role: 'guest_user',
            status: 'active'
          };
        }

        return null;
      }
    }
  });
  const middleware = auth.requireSession();

  await new Promise((resolve, reject) => {
    const request = {
      headers: {
        'x-guest-session-id': 'guest-abcdef',
        'x-player-role': 'guest_user'
      }
    };
    middleware(request, {}, (error) => {
      if (error) {
        reject(error);
        return;
      }

      assert.equal(request.joinPlayer.displayName, 'Guest-abcdef');
      resolve();
    });
  });

  await new Promise((resolve) => {
    middleware({
      headers: {
        'x-player-role': 'guest_user'
      }
    }, {}, (error) => {
      assert.equal(error instanceof JoinFlowError, true);
      assert.equal(error.message, 'Start a guest session before joining a match.');
      resolve();
    });
  });

  await new Promise((resolve) => {
    middleware({ headers: {} }, {}, (error) => {
      assert.equal(error instanceof JoinFlowError, true);
      assert.equal(error.message, 'Sign in or start a guest session before joining a match.');
      resolve();
    });
  });
});

test('session auth middleware falls back to the original registered session when presence refresh returns null', async () => {
  const auth = createSessionAuthMiddleware({
    authenticatedSessionModel: {
      findById(sessionId) {
        return {
          accountId: 'account-presence-fallback',
          role: 'registered_user',
          sessionId,
          status: 'active'
        };
      }
    },
    guestSessionModel: {
      findById() {
        return null;
      }
    },
    playerAccountModel: {
      findById(accountId) {
        if (accountId === 'account-presence-fallback') {
          return {
            username: 'presence_fallback_player'
          };
        }

        return null;
      }
    },
    sessionPresenceService: {
      touchSession() {
        return null;
      }
    }
  });
  const middleware = auth.requireSession();

  await new Promise((resolve, reject) => {
    const request = {
      headers: {
        'x-session-id': 'registered-presence-fallback'
      }
    };
    middleware(request, {}, (error) => {
      if (error) {
        reject(error);
        return;
      }

      assert.equal(request.joinPlayer.displayName, 'presence_fallback_player');
      assert.equal(request.joinPlayer.playerIdentity, 'account:account-presence-fallback');
      assert.equal(request.joinPlayer.sessionId, 'registered-presence-fallback');
      resolve();
    });
  });
});

test('session auth middleware uses the default player-account model when none is provided', async () => {
  const auth = createSessionAuthMiddleware({
    authenticatedSessionModel: {
      findById(sessionId) {
        return {
          accountId: 'account-default-model',
          role: 'registered_user',
          sessionId,
          status: 'active'
        };
      }
    },
    guestSessionModel: {
      findById() {
        return null;
      }
    }
  });
  const middleware = auth.requireSession();

  await new Promise((resolve, reject) => {
    const request = {
      headers: {
        'x-session-id': 'registered-default-model'
      }
    };
    middleware(request, {}, (error) => {
      if (error) {
        reject(error);
        return;
      }

      assert.equal(request.joinPlayer.accountId, 'account-default-model');
      assert.equal(request.joinPlayer.displayName, 'Registered player');
      resolve();
    });
  });
});

test('join validation service normalizes valid requests and rejects invalid payloads', () => {
  const service = createJoinValidationService();

  assert.deepEqual(
    service.validateJoinRequest({
      clientSessionId: 'client-1',
      matchType: 'RANDOM'
    }),
    createJoinRequest({
      clientSessionId: 'client-1',
      lobbyCode: null,
      matchType: 'random'
    })
  );

  assert.deepEqual(
    service.validateJoinRequest({
      lobbyCode: 'ab12cd34',
      matchType: 'private'
    }),
    createJoinRequest({
      clientSessionId: null,
      lobbyCode: 'AB12CD34',
      matchType: 'private'
    })
  );

  assert.deepEqual(
    service.validateJoinRequest({
      clientSessionId: '   ',
      matchType: ' random '
    }),
    createJoinRequest({
      clientSessionId: null,
      lobbyCode: null,
      matchType: 'random'
    })
  );

  assert.throws(
    () => service.validateJoinRequest({ matchType: 'private', lobbyCode: 'bad' }),
    (error) => error.reason === 'invalid_code'
  );
  assert.throws(
    () => service.validateJoinRequest({ matchType: 'unexpected' }),
    (error) => error.reason === 'connection_failed'
  );
});

test('join deduplication service reuses matching requests and rejects conflicting payloads', async () => {
  const service = createJoinDeduplicationService();
  const joinRequest = createJoinRequest({
    clientSessionId: 'client-join-1',
    lobbyCode: null,
    matchType: 'random'
  });
  let executions = 0;

  const firstResult = await service.resolveOrStore({
    execute() {
      executions += 1;
      return {
        marker: 'first'
      };
    },
    joinRequest,
    playerIdentity: 'guest:one'
  });
  const replayResult = await service.resolveOrStore({
    execute() {
      executions += 1;
      return {
        marker: 'second'
      };
    },
    joinRequest,
    playerIdentity: 'guest:one'
  });
  assert.deepEqual(firstResult, replayResult);
  assert.equal(executions, 1);

  await assert.rejects(
    service.resolveOrStore({
      execute() {
        return {
          marker: 'third'
        };
      },
      joinRequest: createJoinRequest({
        clientSessionId: 'client-join-1',
        lobbyCode: 'ABCD1234',
        matchType: 'private'
      }),
      playerIdentity: 'guest:one'
    }),
    (error) => error.reason === 'duplicate_request'
  );

  const uncached = await service.resolveOrStore({
    execute() {
      return {
        marker: 'uncached'
      };
    },
    joinRequest: createJoinRequest({
      clientSessionId: null,
      lobbyCode: null,
      matchType: 'random'
    }),
    playerIdentity: 'guest:one'
  });
  assert.equal(uncached.marker, 'uncached');
});

test('join placement service covers private placement success, mapped private errors, and stale snapshots', () => {
  const nowValues = [
    new Date('2026-03-16T12:00:00.000Z'),
    new Date('2026-03-16T12:00:05.000Z')
  ];
  const staleClock = {
    now() {
      return nowValues.shift() ?? new Date('2026-03-16T12:00:05.000Z');
    }
  };
  const stableClock = {
    now() {
      return new Date('2026-03-16T12:00:00.000Z');
    }
  };
  const joinEnv = {
    randomMatchTimeoutSeconds: 60,
    realtimeEndpoint: '/realtime/matches',
    stateSnapshotMaxStalenessMilliseconds: 2000
  };
  const player = {
    accountId: 'account-1',
    displayName: 'registered_player',
    role: 'registered_user',
    sessionType: 'registered'
  };

  const privateSuccess = createJoinPlacementService({
    clock: stableClock,
    joinAttemptService: {
      joinPublicLobby() {
        throw new Error('not expected');
      }
    },
    joinEnv,
    lobbyRepository: {
      getLobby() {
        return null;
      }
    },
    privateLobbyJoinService: {
      joinLobby() {
        return {
          lobby: {
            lobbyId: 'PRIVATE-1',
            matchStartedAt: null,
            participants: [
              {
                participantId: 'host',
                removedAt: null
              },
              {
                participantId: 'guest',
                removedAt: null
              }
            ],
            settings: {
              turnTimerSeconds: 45
            },
            status: 'active'
          },
          participantId: 'guest'
        };
      }
    }
  });
  const privateResult = privateSuccess.placePlayer({
    joinRequest: createJoinRequest({
      lobbyCode: 'ABCD1234',
      matchType: 'private'
    }),
    player
  });
  assert.equal(privateResult.matchStatus, 'paused');
  assert.equal(privateResult.playerSlotId, 'guest');

  const privateRuntimeAware = createJoinPlacementService({
    clock: stableClock,
    joinAttemptService: {
      joinPublicLobby() {
        return null;
      }
    },
    joinEnv,
    lobbyRepository: {
      getLobby() {
        return null;
      }
    },
    matchRuntimeService: {
      getMatch(matchId) {
        assert.equal(matchId, 'PRIVATE-RUNTIME');
        return {
          currentPlayerId: 'player-runtime-seed',
          settingsSnapshot: {
            maxPlayers: 8,
            powerupSlotsPerPlayer: 7,
            turnTimerSeconds: 12
          },
          turnId: 'turn-3'
        };
      }
    },
    privateLobbyJoinService: {
      joinLobby() {
        return {
          lobby: {
            lobbyId: 'PRIVATE-RUNTIME',
            matchStartedAt: '2026-03-16T11:59:59.000Z',
            participants: [
              {
                participantId: 'host',
                removedAt: null
              },
              {
                participantId: 'guest',
                removedAt: null
              }
            ],
            settings: {
              turnTimerSeconds: 45
            },
            status: 'active'
          },
          participantId: 'guest'
        };
      }
    }
  });
  const privateRuntimeAwareResult = privateRuntimeAware.placePlayer({
    joinRequest: createJoinRequest({
      lobbyCode: 'ABCD1234',
      matchType: 'private'
    }),
    player
  });
  assert.equal(privateRuntimeAwareResult.currentPlayerId, 'player-runtime-seed');
  assert.equal(privateRuntimeAwareResult.turnId, 'turn-3');
  assert.equal(privateRuntimeAwareResult.sessionStateSnapshot.ruleset.turnTimerSeconds, 12);
  assert.equal(privateRuntimeAwareResult.sessionStateSnapshot.ruleset.maxPlayers, 8);
  assert.equal(privateRuntimeAwareResult.sessionStateSnapshot.ruleset.powerupSlotsPerPlayer, 7);

  const privateRuntimeTimerFallback = createJoinPlacementService({
    clock: stableClock,
    joinAttemptService: {
      joinPublicLobby() {
        return null;
      }
    },
    joinEnv,
    lobbyRepository: {
      getLobby() {
        return null;
      }
    },
    matchRuntimeService: {
      getMatch(matchId) {
        assert.equal(matchId, 'PRIVATE-RUNTIME-TIMER');
        return {
          currentPlayerId: 'player-runtime-fallback',
          settingsSnapshot: null,
          turnId: 'turn-9',
          turnTimerSeconds: 18
        };
      }
    },
    privateLobbyJoinService: {
      joinLobby() {
        return {
          lobby: {
            lobbyId: 'PRIVATE-RUNTIME-TIMER',
            matchStartedAt: '2026-03-16T11:59:59.000Z',
            participants: [
              {
                participantId: 'host',
                removedAt: null
              },
              {
                participantId: 'guest',
                removedAt: null
              }
            ],
            settings: {},
            status: 'active'
          },
          participantId: 'guest'
        };
      }
    }
  });
  const runtimeTimerFallbackResult = privateRuntimeTimerFallback.placePlayer({
    joinRequest: createJoinRequest({
      lobbyCode: 'ABCD1234',
      matchType: 'private'
    }),
    player
  });
  assert.equal(runtimeTimerFallbackResult.sessionStateSnapshot.timerSettings.turnTimerSeconds, 18);

  const privateNoParticipants = createJoinPlacementService({
    clock: stableClock,
    joinAttemptService: {
      joinPublicLobby() {
        return null;
      }
    },
    joinEnv,
    lobbyRepository: {
      getLobby() {
        return null;
      }
    },
    privateLobbyJoinService: {
      joinLobby() {
        return {
          lobby: {
            lobbyId: 'PRIVATE-EMPTY',
            matchStartedAt: null,
            settings: {
              turnTimerSeconds: 45
            },
            status: 'pending'
          },
          participantId: 'guest'
        };
      }
    }
  });
  const privateNoParticipantsResult = privateNoParticipants.placePlayer({
    joinRequest: createJoinRequest({
      lobbyCode: 'ABCD1234',
      matchType: 'private'
    }),
    player
  });
  assert.deepEqual(privateNoParticipantsResult.sessionStateSnapshot.participantIds, []);

  const privateInvalidCode = createJoinPlacementService({
    clock: stableClock,
    joinAttemptService: {
      joinPublicLobby() {
        return null;
      }
    },
    joinEnv,
    lobbyRepository: {
      getLobby() {
        return null;
      }
    },
    privateLobbyJoinService: {
      joinLobby() {
        throw new ApiError({
          errorCode: 'INVALID_INVITE_CODE',
          message: 'bad code',
          status: 400
        });
      }
    }
  });
  assert.throws(
    () =>
      privateInvalidCode.placePlayer({
        joinRequest: createJoinRequest({
          lobbyCode: 'ABCD1234',
          matchType: 'private'
        }),
        player
      }),
    (error) => error.reason === 'invalid_code'
  );

  const privateFull = createJoinPlacementService({
    clock: stableClock,
    joinAttemptService: {
      joinPublicLobby() {
        return null;
      }
    },
    joinEnv,
    lobbyRepository: {
      getLobby() {
        return null;
      }
    },
    privateLobbyJoinService: {
      joinLobby() {
        throw new ApiError({
          errorCode: 'LOBBY_FULL',
          message: 'full',
          status: 409
        });
      }
    }
  });
  assert.throws(
    () =>
      privateFull.placePlayer({
        joinRequest: createJoinRequest({
          lobbyCode: 'ABCD1234',
          matchType: 'private'
        }),
        player
      }),
    (error) => error.reason === 'lobby_full'
  );

  const privateLateJoin = createJoinPlacementService({
    clock: staleClock,
    joinAttemptService: {
      joinPublicLobby() {
        return null;
      }
    },
    joinEnv,
    lobbyRepository: {
      getLobby() {
        return null;
      }
    },
    privateLobbyJoinService: {
      joinLobby() {
        return {
          lobby: {
            lobbyId: 'PRIVATE-LATE',
            matchStartedAt: null,
            participants: [
              {
                participantId: 'host',
                removedAt: null
              },
              {
                participantId: 'guest',
                removedAt: null
              }
            ],
            settings: {
              turnTimerSeconds: 30
            },
            status: 'pending'
          },
          participantId: 'guest'
        };
      }
    }
  });
  assert.throws(
    () =>
      privateLateJoin.placePlayer({
        joinRequest: createJoinRequest({
          lobbyCode: 'ABCD1234',
          matchType: 'private'
        }),
        player
      }),
    (error) => error.reason === 'connection_failed'
  );

  const privateUnknownApiFailure = createJoinPlacementService({
    clock: stableClock,
    joinAttemptService: {
      joinPublicLobby() {
        return null;
      }
    },
    joinEnv,
    lobbyRepository: {
      getLobby() {
        return null;
      }
    },
    privateLobbyJoinService: {
      joinLobby() {
        throw new ApiError({
          errorCode: 'DEPENDENCY_TIMEOUT',
          message: 'dependency offline',
          status: 503
        });
      }
    }
  });
  assert.throws(
    () =>
      privateUnknownApiFailure.placePlayer({
        joinRequest: createJoinRequest({
          lobbyCode: 'ABCD1234',
          matchType: 'private'
        }),
        player
      }),
    (error) =>
      error.reason === 'connection_failed' &&
      error.message === 'dependency offline'
  );
});

test('join placement service falls back to a visibility-only private ruleset when lobby settings are absent', () => {
  const service = createJoinPlacementService({
    clock: {
      now() {
        return new Date('2026-03-16T12:15:00.000Z');
      }
    },
    joinAttemptService: {
      joinPublicLobby() {
        throw new Error('not expected');
      }
    },
    joinEnv: {
      randomMatchTimeoutSeconds: 60,
      realtimeEndpoint: '/realtime/matches',
      stateSnapshotMaxStalenessMilliseconds: 2000
    },
    lobbyRepository: {
      getLobby() {
        return null;
      }
    },
    privateLobbyJoinService: {
      joinLobby() {
        return {
          lobby: {
            lobbyId: 'PRIVATE-NO-SETTINGS',
            matchStartedAt: null,
            participants: [
              {
                participantId: 'host',
                removedAt: null
              },
              {
                participantId: 'guest',
                removedAt: null
              }
            ],
            status: 'active'
          },
          participantId: 'guest'
        };
      }
    }
  });

  const response = service.placePlayer({
    joinRequest: createJoinRequest({
      lobbyCode: 'ABCD1234',
      matchType: 'private'
    }),
    player: {
      accountId: 'account-private',
      displayName: 'Private Player',
      role: 'registered_user',
      sessionType: 'registered'
    }
  });

  assert.deepEqual(response.sessionStateSnapshot.ruleset, {
    visibility: 'private'
  });
  assert.equal(response.sessionStateSnapshot.timerSettings.turnTimerSeconds, null);
});

test('join placement service covers random success and random rejection mappings', () => {
  const joinEnv = {
    randomMatchTimeoutSeconds: 60,
    realtimeEndpoint: '/realtime/matches',
    stateSnapshotMaxStalenessMilliseconds: 2000
  };
  const player = {
    displayName: 'Guest',
    guestSessionId: 'guest-1',
    role: 'guest_user',
    sessionType: 'guest'
  };

  const randomSuccess = createJoinPlacementService({
    clock: {
      now() {
        return new Date('2026-03-16T12:00:03.000Z');
      }
    },
    joinAttemptService: {
      joinPublicLobby() {
        return {
          assignment: {
            lobbyId: 'PUBLIC-1',
            participantId: 'participant-1',
            stateSnapshot: {
              capturedAt: '2026-03-16T12:00:02.500Z',
              participants: [
                {
                  participantId: 'participant-1'
                }
              ],
              settings: {
                timerRules: 'standard'
              }
            }
          },
          kind: 'assigned'
        };
      }
    },
    joinEnv,
    lobbyRepository: {
      getLobby() {
        return {
          status: 'open'
        };
      }
    },
    privateLobbyJoinService: {
      joinLobby() {
        return null;
      }
    }
  });
  const randomResult = randomSuccess.placePlayer({
    joinRequest: createJoinRequest({
      clientSessionId: 'client-1',
      matchType: 'random'
    }),
    player
  });
  assert.equal(randomResult.matchStatus, 'forming');
  assert.equal(randomResult.playerSlotId, 'participant-1');

  const randomFallbackSnapshot = createJoinPlacementService({
    clock: {
      now() {
        return new Date('2026-03-16T12:00:03.000Z');
      }
    },
    joinAttemptService: {
      joinPublicLobby() {
        return {
          assignment: {
            lobbyId: 'PUBLIC-FALLBACK',
            participantId: 'participant-1',
            stateSnapshot: {}
          },
          kind: 'assigned'
        };
      }
    },
    joinEnv,
    lobbyRepository: {
      getLobby() {
        return null;
      }
    },
    privateLobbyJoinService: {
      joinLobby() {
        return null;
      }
    }
  });
  const randomFallbackResult = randomFallbackSnapshot.placePlayer({
    joinRequest: createJoinRequest({
      matchType: 'random'
    }),
    player
  });
  assert.equal(randomFallbackResult.matchStatus, 'forming');
  assert.deepEqual(randomFallbackResult.sessionStateSnapshot.participantIds, []);
  assert.deepEqual(randomFallbackResult.sessionStateSnapshot.ruleset, {
    visibility: 'public'
  });
  assert.equal(randomFallbackResult.sessionStateSnapshot.timerSettings.timerRules, null);

  const lateDenied = createJoinPlacementService({
    clock: {
      now() {
        return new Date('2026-03-16T12:00:00.000Z');
      }
    },
    joinAttemptService: {
      joinPublicLobby() {
        return {
          kind: 'late_join_denied',
          message: 'late denied'
        };
      }
    },
    joinEnv,
    lobbyRepository: {
      getLobby() {
        return null;
      }
    },
    privateLobbyJoinService: {
      joinLobby() {
        return null;
      }
    }
  });
  assert.throws(
    () =>
      lateDenied.placePlayer({
        joinRequest: createJoinRequest({
          matchType: 'random'
        }),
        player
      }),
    (error) => error.reason === 'late_join_disallowed'
  );

  const retrying = createJoinPlacementService({
    clock: {
      now() {
        return new Date('2026-03-16T12:00:00.000Z');
      }
    },
    joinAttemptService: {
      joinPublicLobby() {
        return {
          kind: 'retrying',
          message: 'retry'
        };
      }
    },
    joinEnv,
    lobbyRepository: {
      getLobby() {
        return null;
      }
    },
    privateLobbyJoinService: {
      joinLobby() {
        return null;
      }
    }
  });
  assert.throws(
    () =>
      retrying.placePlayer({
        joinRequest: createJoinRequest({
          matchType: 'random'
        }),
        player
      }),
    (error) => error.reason === 'lobby_full'
  );

  const noLobby = createJoinPlacementService({
    clock: {
      now() {
        return new Date('2026-03-16T12:00:00.000Z');
      }
    },
    joinAttemptService: {
      joinPublicLobby() {
        return {
          kind: 'no_lobby',
          message: 'none'
        };
      }
    },
    joinEnv,
    lobbyRepository: {
      getLobby() {
        return null;
      }
    },
    privateLobbyJoinService: {
      joinLobby() {
        return null;
      }
    }
  });
  assert.throws(
    () =>
      noLobby.placePlayer({
        joinRequest: createJoinRequest({
          matchType: 'random'
        }),
        player
      }),
    (error) => error.reason === 'timeout'
  );

  const mappedApiError = createJoinPlacementService({
    clock: {
      now() {
        return new Date('2026-03-16T12:00:00.000Z');
      }
    },
    joinAttemptService: {
      joinPublicLobby() {
        throw new ApiError({
          errorCode: 'DUPLICATE_REQUEST',
          message: 'duplicate',
          status: 409
        });
      }
    },
    joinEnv,
    lobbyRepository: {
      getLobby() {
        return null;
      }
    },
    privateLobbyJoinService: {
      joinLobby() {
        return null;
      }
    }
  });
  assert.throws(
    () =>
      mappedApiError.placePlayer({
        joinRequest: createJoinRequest({
          matchType: 'random'
        }),
        player
      }),
    (error) => error.reason === 'duplicate_request'
  );

  const staleRandomSnapshot = createJoinPlacementService({
    clock: {
      now() {
        return new Date('2026-03-16T12:00:05.000Z');
      }
    },
    joinAttemptService: {
      joinPublicLobby() {
        return {
          assignment: {
            lobbyId: 'PUBLIC-STALE',
            participantId: 'participant-stale',
            stateSnapshot: {
              capturedAt: '2026-03-16T11:59:59.000Z',
              participants: [],
              settings: {}
            }
          },
          kind: 'assigned'
        };
      }
    },
    joinEnv,
    lobbyRepository: {
      getLobby() {
        return {
          status: 'in_progress'
        };
      }
    },
    privateLobbyJoinService: {
      joinLobby() {
        return null;
      }
    }
  });
  assert.throws(
    () =>
      staleRandomSnapshot.placePlayer({
        joinRequest: createJoinRequest({
          matchType: 'random'
        }),
        player
      }),
    (error) => error.reason === 'connection_failed'
  );

  const randomNonApiError = createJoinPlacementService({
    clock: {
      now() {
        return new Date('2026-03-16T12:00:00.000Z');
      }
    },
    joinAttemptService: {
      joinPublicLobby() {
        throw new Error('transport unavailable');
      }
    },
    joinEnv,
    lobbyRepository: {
      getLobby() {
        return null;
      }
    },
    privateLobbyJoinService: {
      joinLobby() {
        return null;
      }
    }
  });
  assert.throws(
    () =>
      randomNonApiError.placePlayer({
        joinRequest: createJoinRequest({
          matchType: 'random'
        }),
        player
      }),
    (error) => error.reason === 'connection_failed'
  );
});

test('join placement service covers active/paused status mappings and random lobby-full api errors', () => {
  const joinEnv = {
    randomMatchTimeoutSeconds: 60,
    realtimeEndpoint: '/realtime/matches',
    stateSnapshotMaxStalenessMilliseconds: 2000
  };
  const player = {
    displayName: 'Guest',
    guestSessionId: 'guest-1',
    role: 'guest_user',
    sessionType: 'guest'
  };

  const privateActive = createJoinPlacementService({
    clock: {
      now() {
        return new Date('2026-03-16T12:00:00.000Z');
      }
    },
    joinAttemptService: {
      joinPublicLobby() {
        return null;
      }
    },
    joinEnv,
    lobbyRepository: {
      getLobby() {
        return null;
      }
    },
    privateLobbyJoinService: {
      joinLobby() {
        return {
          lobby: {
            lobbyId: 'PRIVATE-ACTIVE',
            matchStartedAt: '2026-03-16T11:59:59.000Z',
            participants: [
              {
                participantId: 'host',
                removedAt: null
              },
              {
                participantId: 'guest',
                removedAt: null
              }
            ],
            settings: {},
            status: 'pending'
          },
          participantId: 'guest'
        };
      }
    }
  });
  assert.equal(privateActive.placePlayer({
    joinRequest: createJoinRequest({
      lobbyCode: 'ABCD1234',
      matchType: 'private'
    }),
    player
  }).matchStatus, 'active');

  const randomClosed = createJoinPlacementService({
    clock: {
      now() {
        return new Date('2026-03-16T12:00:00.000Z');
      }
    },
    joinAttemptService: {
      joinPublicLobby() {
        return {
          assignment: {
            lobbyId: 'PUBLIC-CLOSED',
            participantId: 'participant-1',
            stateSnapshot: {
              capturedAt: '2026-03-16T11:59:59.500Z',
              participants: [
                {
                  participantId: 'participant-1'
                }
              ],
              settings: {}
            }
          },
          kind: 'assigned'
        };
      }
    },
    joinEnv,
    lobbyRepository: {
      getLobby() {
        return {
          status: 'closed'
        };
      }
    },
    privateLobbyJoinService: {
      joinLobby() {
        return null;
      }
    }
  });
  assert.equal(randomClosed.placePlayer({
    joinRequest: createJoinRequest({
      matchType: 'random'
    }),
    player
  }).matchStatus, 'paused');

  const randomFullError = createJoinPlacementService({
    clock: {
      now() {
        return new Date('2026-03-16T12:00:00.000Z');
      }
    },
    joinAttemptService: {
      joinPublicLobby() {
        throw new ApiError({
          errorCode: 'LOBBY_FULL',
          message: 'full',
          status: 409
        });
      }
    },
    joinEnv,
    lobbyRepository: {
      getLobby() {
        return null;
      }
    },
    privateLobbyJoinService: {
      joinLobby() {
        return null;
      }
    }
  });
  assert.throws(
    () =>
      randomFullError.placePlayer({
        joinRequest: createJoinRequest({
          matchType: 'random'
        }),
        player
      }),
    (error) => error.reason === 'lobby_full'
  );
});

test('join placement service uses the default clock when one is not provided', () => {
  const service = createJoinPlacementService({
    joinAttemptService: {
      joinPublicLobby() {
        throw new Error('not expected for private test');
      }
    },
    joinEnv: {
      randomMatchTimeoutSeconds: 60,
      realtimeEndpoint: '/realtime/matches',
      stateSnapshotMaxStalenessMilliseconds: 60_000
    },
    lobbyRepository: {
      getLobby() {
        return null;
      }
    },
    privateLobbyJoinService: {
      joinLobby() {
        return {
          lobby: {
            lobbyId: 'PRIVATE-DEFAULT-CLOCK',
            matchStartedAt: null,
            participants: [
              {
                participantId: 'host',
                removedAt: null
              },
              {
                participantId: 'guest',
                removedAt: null
              }
            ],
            settings: {},
            status: 'pending'
          },
          participantId: 'guest'
        };
      }
    }
  });

  const result = service.placePlayer({
    joinRequest: createJoinRequest({
      lobbyCode: 'ABCD1234',
      matchType: 'private'
    }),
    player: {
      displayName: 'Guest',
      guestSessionId: 'guest-1',
      role: 'guest_user',
      sessionType: 'guest'
    }
  });

  assert.equal(result.matchStatus, 'forming');
  assert.equal(result.playerSlotId, 'guest');
});

test('join match controller validates undefined request bodies as empty payload objects', async () => {
  const publishedEvents = [];
  const loggedEvents = [];
  const controller = createJoinMatchController({
    clock: {
      now() {
        return new Date('2026-03-16T12:00:00.000Z');
      }
    },
    joinDeduplicationService: {
      async resolveOrStore() {
        throw new Error('unexpected dedup call');
      }
    },
    joinPlacementService: {
      placePlayer() {
        return null;
      }
    },
    joinValidationService: {
      validateJoinRequest(payload) {
        assert.deepEqual(payload, {});
        throw createJoinFlowError(JOIN_REJECTION_REASONS.CONNECTION_FAILED, {
          message: 'body missing'
        });
      }
    },
    joinFlowLogger: {
      record(event) {
        loggedEvents.push(event);
      }
    },
    matchChannel: {
      publish(event) {
        publishedEvents.push(event);
      }
    }
  });
  const response = {
    body: null,
    statusCode: null,
    json(body) {
      this.body = body;
      return this;
    },
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    }
  };

  await controller.join({
    joinPlayer: {
      playerIdentity: 'guest:guest-1'
    }
  }, response);

  assert.equal(response.statusCode, 400);
  assert.equal(response.body.reason, 'connection_failed');
  assert.equal(publishedEvents[0].eventType, 'match.join.rejected');
  assert.equal(loggedEvents[0].eventType, 'join.rejected');
});

test('join match controller uses the default clock when one is not provided', async () => {
  const publishedEvents = [];
  const loggedEvents = [];
  const controller = createJoinMatchController({
    joinDeduplicationService: {
      async resolveOrStore({ execute }) {
        return execute();
      }
    },
    joinPlacementService: {
      placePlayer() {
        return {
          matchSession: {
            matchId: 'PUBLIC-DEFAULT-CLOCK'
          },
          matchStatus: 'forming',
          playerSlotId: 'participant-1',
          realtimeEndpoint: '/realtime/matches',
          sessionStateSnapshot: {
            chainProgress: [],
            matchId: 'PUBLIC-DEFAULT-CLOCK',
            matchStatus: 'forming',
            participantIds: ['participant-1'],
            ruleset: { visibility: 'public' },
            serverTimestamp: new Date().toISOString(),
            timerSettings: {}
          },
          sessionType: 'guest'
        };
      }
    },
    joinValidationService: {
      validateJoinRequest() {
        return createJoinRequest({ matchType: 'random' });
      }
    },
    joinFlowLogger: {
      record(event) {
        loggedEvents.push(event);
      }
    },
    matchChannel: {
      publish(event) {
        publishedEvents.push(event);
      }
    }
  });
  const response = {
    body: null,
    statusCode: null,
    json(body) {
      this.body = body;
      return this;
    },
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    }
  };

  await controller.join({
    body: {
      matchType: 'random'
    },
    joinPlayer: {
      playerIdentity: 'guest:guest-1',
      sessionType: 'guest'
    }
  }, response);

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.currentPlayerId, null);
  assert.equal(response.body.status, 'accepted');
  assert.equal(response.body.turnId, 'turn-1');
  assert.equal(loggedEvents[0].eventType, 'join.accepted');
  assert.equal(publishedEvents.length, 2);
});

test('join flow logger and match channel support record/list/reset and event subscriptions', () => {
  const logger = createJoinFlowLogger();
  logger.record({
    eventType: 'join.accepted',
    metadata: {
      playerSlotId: 'slot-1'
    },
    occurredAt: '2026-03-16T12:00:00.000Z',
    playerIdentity: 'guest:one'
  });
  assert.equal(logger.listEvents().length, 1);
  logger.record({
    eventType: 'join.rejected',
    occurredAt: '2026-03-16T12:00:01.000Z',
    playerIdentity: 'guest:one'
  });
  assert.deepEqual(logger.listEvents()[1].metadata, {});
  logger.reset();
  assert.deepEqual(logger.listEvents(), []);

  const channel = createMatchChannel();
  const observed = [];
  const unsubscribe = channel.subscribe('guest:one', (event) => {
    observed.push(event);
  });
  channel.publish({
    eventType: 'match.join.accepted',
    payload: {
      matchId: 'PUBLIC-1'
    },
    streamId: 'guest:one'
  });
  assert.equal(channel.listPublishedEvents('guest:one').length, 1);
  assert.equal(observed.length, 1);
  unsubscribe();
  channel.clear();
  assert.equal(channel.listPublishedEvents('guest:one').length, 0);
});

test('snapshot staleness helper reports stale and fresh values', () => {
  assert.equal(
    isSnapshotStale(
      {
        serverTimestamp: '2026-03-16T12:00:00.000Z'
      },
      {
        now: new Date('2026-03-16T12:00:01.000Z'),
        staleAfterMilliseconds: 2000
      }
    ),
    false
  );
  assert.equal(
    isSnapshotStale(
      {
        serverTimestamp: '2026-03-16T12:00:00.000Z'
      },
      {
        now: new Date('2026-03-16T12:00:05.000Z'),
        staleAfterMilliseconds: 2000
      }
    ),
    true
  );
});

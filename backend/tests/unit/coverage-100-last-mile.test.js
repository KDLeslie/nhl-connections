/* Purpose: Close the remaining backend coverage gaps identified in test-coverage.txt without production changes. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createPrivateLobbyRematchHandler } from '../../src/api/lobbies/privateLobbyRematch.js';
import { createChatHistoryService } from '../../src/lobby/chat/chatHistoryService.js';
import { createGuestSummarySnapshot } from '../../src/models/profileSummaryModel.js';
import { createLobbyErrorCatalog } from '../../src/services/lobbyErrorCatalog.js';
import { createLobbyRepository } from '../../src/services/lobbyRepository.js';
import { createMatchOutcomeProfileSyncService } from '../../src/services/matchOutcomeProfileSyncService.js';
import { createPrivateLobbyLifecycleService } from '../../src/services/privateLobbyLifecycleService.js';
import { createPrivateLobbyRematchService } from '../../src/services/privateLobbyRematchService.js';
import { createPrivateLobbyStartService } from '../../src/services/privateLobbyStartService.js';
import { createProfileSummaryService } from '../../src/services/profileSummaryService.js';
import { createTimeoutResolutionService } from '../../src/services/timeout/timeoutResolutionService.js';
import { createTimerService } from '../../src/services/timer/timerService.js';
import { createTurnTimerService } from '../../src/services/turnTimerService.js';

function createPrivateLobbyRecord({
  hostRemovedAt = null,
  includeGuestChallenger = false,
  challengerAccountId = 'account-challenger',
  challengerPlayerId = 'account:account-challenger',
  challengerRole = 'invited',
  connectedAt = '2026-03-24T19:00:00.000Z',
  matchStartedAt = '2026-03-24T19:01:00.000Z'
} = {}) {
  return {
    connectedAt,
    createdAt: '2026-03-24T18:45:00.000Z',
    graceWindowExpiresAt: null,
    graceWindowStartedAt: null,
    hostAccountId: 'account-host',
    hostParticipantId: 'participant-host',
    inviteCode: 'INV-PRIVATE',
    inviteCredentials: [],
    inviteExpiresAt: '2026-03-25T18:45:00.000Z',
    inviteLink: '/lobbies/join/INV-PRIVATE',
    lobbyId: 'LOBBY-PRIVATE',
    matchStartedAt,
    participants: [
      {
        accountId: 'account-host',
        canInvite: true,
        joinedAt: '2026-03-24T18:45:00.000Z',
        participantId: 'participant-host',
        playerId: 'account:account-host',
        playerLabel: 'Host',
        removedAt: hostRemovedAt,
        role: 'host'
      },
      includeGuestChallenger
        ? {
            accountId: null,
            canInvite: false,
            joinedAt: '2026-03-24T18:46:00.000Z',
            participantId: 'participant-guest',
            playerId: 'guest:guest-challenger',
            playerLabel: 'Guest Challenger',
            removedAt: null,
            role: challengerRole
          }
        : {
            accountId: challengerAccountId,
            canInvite: false,
            joinedAt: '2026-03-24T18:46:00.000Z',
            participantId: 'participant-challenger',
            playerId: challengerPlayerId,
            playerLabel: 'Challenger',
            removedAt: null,
            role: challengerRole
          }
    ],
    settings: {
      matchTimerMinutes: 15,
      maxPlayers: 4,
      ruleVariants: [],
      turnTimerSeconds: 45
    },
    status: 'active',
    visibility: 'private'
  };
}

function createMockResponse() {
  return {
    body: null,
    statusCode: null,
    json(payload) {
      this.body = payload;
      return this;
    },
    status(code) {
      this.statusCode = code;
      return this;
    }
  };
}

test('private lobby rematch handler returns mapped payload and forwards service errors', () => {
  const response = createMockResponse();
  const handler = createPrivateLobbyRematchHandler({
    privateLobbyRematchService: {
      requestRematch() {
        return {
          lobby: createPrivateLobbyRecord(),
          ownerTransferred: true
        };
      }
    }
  });
  let forwardedError = null;

  handler(
    {
      params: {
        lobbyId: 'LOBBY-PRIVATE'
      },
      privateLobbyPlayer: {
        accountId: 'account-challenger',
        role: 'registered_user'
      }
    },
    response,
    (error) => {
      forwardedError = error ?? null;
    }
  );

  assert.equal(forwardedError, null);
  assert.equal(response.statusCode, 200);
  assert.equal(response.body.ownerTransferred, true);
  assert.equal(response.body.lobbyId, 'LOBBY-PRIVATE');
  assert.equal(Array.isArray(response.body.participants), true);

  const expectedFailure = new Error('rematch failed');
  const failingHandler = createPrivateLobbyRematchHandler({
    privateLobbyRematchService: {
      requestRematch() {
        throw expectedFailure;
      }
    }
  });
  failingHandler(
    {
      params: {
        lobbyId: 'LOBBY-PRIVATE'
      },
      privateLobbyPlayer: {
        accountId: 'account-challenger',
        role: 'registered_user'
      }
    },
    createMockResponse(),
    (error) => {
      forwardedError = error ?? null;
    }
  );
  assert.equal(forwardedError, expectedFailure);
});

test('chat history service leaves ended streams ended when activate is requested', () => {
  const historyService = createChatHistoryService({
    clock: {
      now() {
        return new Date('2026-03-24T20:00:00.000Z');
      }
    }
  });

  historyService.clearLobby({
    lobbyId: 'LOBBY-CHAT'
  });

  const activationResult = historyService.activateLobby({
    activatedAt: '2026-03-24T20:01:00.000Z',
    lobbyId: 'LOBBY-CHAT'
  });
  assert.equal(activationResult.status, 'ended');
});

test('guest summary snapshot normalizes non-array recent games', () => {
  const snapshot = createGuestSummarySnapshot({
    recentGames: 'not-an-array',
    snapshotCapturedAt: '2026-03-24T20:00:00.000Z'
  });

  assert.deepEqual(snapshot.recentGames, []);
});

test('profile summary service uses default guest session model fallback', () => {
  const service = createProfileSummaryService({
    clock: {
      now() {
        return new Date('2026-03-24T20:00:00.000Z');
      }
    },
    profileDataAccessService: {
      loadFullHistory() {
        return {
          accountId: 'unused',
          games: [],
          retrievedAt: '2026-03-24T20:00:00.000Z'
        };
      },
      loadRegisteredProfile() {
        return {
          status: 'failed'
        };
      }
    }
  });

  const result = service.getSummary({
    guestSessionId: 'missing-guest-session',
    playerType: 'guest_user'
  });
  assert.equal(result.status, 'complete');
  assert.equal(result.summary.playerType, 'guest_user');
  assert.equal(result.summary.eloRating, 1000);
  assert.equal(result.summary.wins, 0);
  assert.equal(result.summary.losses, 0);
  assert.deepEqual(result.summary.recentGames, []);
});

test('turn timer service clears only matching scopes and preserves other matches', () => {
  const turnTimerService = createTurnTimerService({
    clock: {
      now() {
        return new Date('2026-03-24T20:00:00.000Z');
      }
    }
  });

  turnTimerService.setTurnTimer({
    matchId: 'match-a',
    startedAt: '2026-03-24T19:59:00.000Z',
    turnId: 'turn-1'
  });
  turnTimerService.setTurnTimer({
    matchId: 'match-b',
    startedAt: '2026-03-24T19:59:00.000Z',
    turnId: 'turn-1'
  });

  const removedCount = turnTimerService.clearTurnTimersForMatch({
    matchId: 'match-a'
  });
  assert.equal(removedCount, 1);
  assert.equal(turnTimerService.listTimers().length, 1);
  assert.equal(turnTimerService.listTimers()[0].matchId, 'match-b');
});

test('timer service clear falls back when turn timer clear API is unavailable', () => {
  const timerService = createTimerService({
    turnTimerService: {
      ensureTurnTimer() {
        return null;
      },
      getTurnTimer() {
        return null;
      },
      isSubmissionBeforeExpiry() {
        return false;
      },
      listTimers() {
        return [];
      },
      setTurnTimer() {
        return null;
      }
    }
  });

  assert.equal(
    timerService.clearTimersForMatch({
      matchId: 'match-unknown'
    }),
    0
  );
});

test('timeout resolution clearForMatch removes latest and scoped timeout entries', () => {
  const fixedNow = '2026-03-24T20:00:00.000Z';
  const clock = {
    now() {
      return new Date(fixedNow);
    }
  };
  const turnTimerService = createTurnTimerService({
    clock,
    defaultTurnDurationMilliseconds: 1_000
  });
  const timerService = createTimerService({
    turnTimerService
  });
  let currentTurnId = 'turn-1';
  const timeoutResolutionService = createTimeoutResolutionService({
    clock,
    matchRuntimeService: {
      applyTimeoutLoss({ matchId, participantId }) {
        return {
          match: {
            matchId,
            participants: [
              {
                participantId,
                role: 'registered_user'
              }
            ]
          },
          outcome: 'eliminated',
          winnerParticipantId: null
        };
      },
      getMatch(matchId) {
        return {
          activeTurnParticipantId: 'participant-timeout',
          matchId,
          participants: [
            {
              participantId: 'participant-timeout',
              role: 'registered_user'
            }
          ],
          turnId: currentTurnId
        };
      }
    },
    timerService
  });

  timerService.setTimer({
    durationMilliseconds: 1_000,
    matchId: 'match-a',
    startedAt: '2026-03-24T19:00:00.000Z',
    turnId: 'turn-1'
  });
  timerService.setTimer({
    durationMilliseconds: 1_000,
    matchId: 'match-a',
    startedAt: '2026-03-24T19:10:00.000Z',
    turnId: 'turn-2'
  });
  timerService.setTimer({
    durationMilliseconds: 1_000,
    matchId: 'match-b',
    startedAt: '2026-03-24T19:20:00.000Z',
    turnId: 'turn-1'
  });

  currentTurnId = 'turn-1';
  const matchATurnOne = timeoutResolutionService.resolveTimeout({
    matchId: 'match-a',
    turnId: 'turn-1'
  });
  currentTurnId = 'turn-2';
  const matchATurnTwo = timeoutResolutionService.resolveTimeout({
    matchId: 'match-a',
    turnId: 'turn-2'
  });
  currentTurnId = 'turn-1';
  const matchBTurnOne = timeoutResolutionService.resolveTimeout({
    matchId: 'match-b',
    turnId: 'turn-1'
  });

  const removedCount = timeoutResolutionService.clearForMatch({
    matchId: 'match-a'
  });

  assert.equal(removedCount, 2);
  assert.equal(timeoutResolutionService.getForMatch({ matchId: 'match-a' }), null);
  assert.equal(
    timeoutResolutionService.getForMatchTurn({
      matchId: 'match-a',
      turnId: 'turn-1'
    }),
    null
  );
  assert.equal(
    timeoutResolutionService.getByIdempotencyKey(matchATurnOne.idempotencyKey),
    null
  );
  assert.equal(
    timeoutResolutionService.getByIdempotencyKey(matchATurnTwo.idempotencyKey),
    null
  );
  assert.notEqual(
    timeoutResolutionService.getByIdempotencyKey(matchBTurnOne.idempotencyKey),
    null
  );
});

test('private lobby rematch service covers not-found, forbidden, guest ownership transfer block, and null host account transfer', () => {
  const errorCatalog = createLobbyErrorCatalog();
  const lobbyRepository = createLobbyRepository();
  lobbyRepository.seedLobby(createPrivateLobbyRecord());

  const rematchService = createPrivateLobbyRematchService({
    errorCatalog,
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyRepository,
    matchRuntimeService: {
      getMatch() {
        return {
          status: 'completed'
        };
      }
    }
  });

  assert.throws(
    () => {
      rematchService.requestRematch({
        lobbyId: 'MISSING-LOBBY',
        player: {
          accountId: 'account-any',
          role: 'registered_user'
        }
      });
    },
    (error) => error?.errorCode === 'LOBBY_NOT_FOUND'
  );

  assert.throws(
    () => {
      rematchService.requestRematch({
        lobbyId: 'LOBBY-PRIVATE',
        player: {
          accountId: 'account-not-participant',
          role: 'registered_user'
        }
      });
    },
    (error) => error?.errorCode === 'LOBBY_FORBIDDEN'
  );

  const guestRepository = createLobbyRepository();
  guestRepository.seedLobby(
    createPrivateLobbyRecord({
      hostRemovedAt: '2026-03-24T20:00:00.000Z',
      includeGuestChallenger: true
    })
  );
  const guestBlockedService = createPrivateLobbyRematchService({
    errorCatalog,
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyRepository: guestRepository,
    matchRuntimeService: {
      getMatch() {
        return {
          status: 'completed'
        };
      }
    }
  });

  assert.throws(
    () => {
      guestBlockedService.requestRematch({
        lobbyId: 'LOBBY-PRIVATE',
        player: {
          displayName: 'Guest Challenger',
          guestSessionId: 'guest-challenger',
          role: 'guest_user'
        }
      });
    },
    (error) => error?.errorCode === 'LOBBY_START_FORBIDDEN'
  );

  const fallbackIdentityRepository = createLobbyRepository();
  fallbackIdentityRepository.seedLobby(
    createPrivateLobbyRecord({
      challengerAccountId: null,
      challengerPlayerId: 'account:account-fallback',
      hostRemovedAt: '2026-03-24T20:05:00.000Z'
    })
  );
  const fallbackIdentityService = createPrivateLobbyRematchService({
    errorCatalog,
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyRepository: fallbackIdentityRepository,
    matchRuntimeService: {
      getMatch() {
        return {
          status: 'completed'
        };
      }
    }
  });

  const fallbackIdentityResult = fallbackIdentityService.requestRematch({
    lobbyId: 'LOBBY-PRIVATE',
    player: {
      accountId: 'account-fallback',
      role: 'registered_user'
    }
  });
  assert.equal(fallbackIdentityResult.ownerTransferred, true);
  assert.equal(fallbackIdentityResult.lobby.hostAccountId, null);
});

test('private lobby lifecycle service allows host leave only after completed match runtime', () => {
  const clock = {
    now() {
      return new Date('2026-03-24T21:00:00.000Z');
    }
  };
  const lobbyRepository = createLobbyRepository();
  lobbyRepository.seedLobby(
    createPrivateLobbyRecord({
      matchStartedAt: '2026-03-24T20:30:00.000Z'
    })
  );

  const lifecycleService = createPrivateLobbyLifecycleService({
    clock,
    errorCatalog: createLobbyErrorCatalog(),
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyEventsPublisher: {
      publish() {}
    },
    lobbyRepository,
    matchRuntimeService: {
      getMatch() {
        return {
          status: 'completed'
        };
      }
    }
  });

  lifecycleService.leaveLobby({
    lobbyId: 'LOBBY-PRIVATE',
    participantId: 'participant-host',
    player: {
      accountId: 'account-host',
      role: 'registered_user'
    }
  });

  const updatedHost = lobbyRepository
    .getLobby('LOBBY-PRIVATE')
    .participants.find((participant) => participant.participantId === 'participant-host');
  assert.equal(updatedHost?.removedAt, '2026-03-24T21:00:00.000Z');
});

test('private lobby start service clears stale timers when an already-started lobby runtime is completed', () => {
  const lobbyRepository = createLobbyRepository();
  lobbyRepository.seedLobby(
    createPrivateLobbyRecord({
      connectedAt: '2026-03-24T20:00:00.000Z',
      matchStartedAt: '2026-03-24T20:10:00.000Z'
    })
  );
  const clearCalls = [];
  let createMatchCalls = 0;
  const startService = createPrivateLobbyStartService({
    clock: {
      now() {
        return new Date('2026-03-24T21:30:00.000Z');
      }
    },
    errorCatalog: createLobbyErrorCatalog(),
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyEventsPublisher: {
      publish() {}
    },
    lobbyRepository,
    matchPowerupActivationService: {
      clearMatch({ matchId }) {
        clearCalls.push(`powerups:${matchId}`);
      }
    },
    matchRuntimeService: {
      createMatch(payload) {
        createMatchCalls += 1;
        return {
          ...payload,
          status: 'active'
        };
      },
      getMatch() {
        return {
          matchId: 'LOBBY-PRIVATE',
          status: 'completed',
          turnId: 'turn-9'
        };
      }
    },
    timerService: {
      clearTimersForMatch({ matchId }) {
        clearCalls.push(`timer:${matchId}`);
        return 1;
      }
    },
    timeoutResolutionService: {
      clearForMatch({ matchId }) {
        clearCalls.push(`timeout:${matchId}`);
        return 1;
      }
    }
  });

  const returnedLobby = startService.startMatch({
    lobbyId: 'LOBBY-PRIVATE',
    sessionAccountId: 'account-host'
  });

  assert.equal(returnedLobby.matchStartedAt, '2026-03-24T20:10:00.000Z');
  assert.equal(createMatchCalls, 1);
  assert.deepEqual(clearCalls, [
    'timer:LOBBY-PRIVATE',
    'timeout:LOBBY-PRIVATE',
    'powerups:LOBBY-PRIVATE'
  ]);
});

test('private lobby start service finalizes prematch setup using account fallback identities and skips identity-less participants', () => {
  const lobbyRepository = createLobbyRepository();
  lobbyRepository.seedLobby({
    connectedAt: '2026-03-24T20:00:00.000Z',
    createdAt: '2026-03-24T18:45:00.000Z',
    graceWindowExpiresAt: null,
    graceWindowStartedAt: null,
    hostAccountId: 'account-host',
    hostParticipantId: 'participant-host',
    inviteCode: 'INV-START-PREMATCH',
    inviteCredentials: [],
    inviteExpiresAt: '2026-03-25T18:45:00.000Z',
    inviteLink: '/lobbies/join/INV-START-PREMATCH',
    lobbyId: 'LOBBY-START-PREMATCH',
    matchStartedAt: null,
    participants: [
      {
        accountId: 'account-host',
        canInvite: true,
        joinedAt: '2026-03-24T18:45:00.000Z',
        participantId: 'participant-host',
        playerId: null,
        playerLabel: 'Host',
        removedAt: null,
        role: 'host'
      },
      {
        accountId: null,
        canInvite: false,
        joinedAt: '2026-03-24T18:46:00.000Z',
        participantId: 'participant-guest',
        playerId: 'guest:guest-player',
        playerLabel: 'Guest',
        removedAt: null,
        role: 'invited'
      },
      {
        accountId: null,
        canInvite: false,
        joinedAt: '2026-03-24T18:47:00.000Z',
        participantId: 'participant-no-identity',
        playerId: '',
        playerLabel: 'No Identity',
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
  });

  const prematchCalls = [];
  const startService = createPrivateLobbyStartService({
    clock: {
      now() {
        return new Date('2026-03-24T21:45:00.000Z');
      }
    },
    errorCatalog: createLobbyErrorCatalog(),
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyEventsPublisher: {
      publish() {}
    },
    lobbyRepository,
    matchRuntimeService: {
      createMatch(payload) {
        return {
          ...payload,
          status: 'active'
        };
      },
      getMatch() {
        return null;
      }
    },
    prematchPowerupLoadoutService: {
      ensureSetupSession(payload) {
        prematchCalls.push({
          kind: 'ensure',
          payload
        });
      },
      setSetupWindowState(payload) {
        prematchCalls.push({
          kind: 'window',
          payload
        });
      },
      recordMatchStartLoadoutAssignment(payload) {
        prematchCalls.push({
          kind: 'record',
          payload
        });
      }
    }
  });

  const startedLobby = startService.startMatch({
    lobbyId: 'LOBBY-START-PREMATCH',
    sessionAccountId: 'account-host'
  });
  assert.equal(typeof startedLobby.matchStartedAt, 'string');

  const ensuredParticipantIds = prematchCalls
    .filter((entry) => entry.kind === 'ensure')
    .map((entry) => entry.payload.participantId)
    .sort();
  assert.deepEqual(ensuredParticipantIds, ['account:account-host', 'guest:guest-player']);
});

test('match outcome profile sync service covers empty active lists and guest fallback updates', () => {
  const guestSessions = new Map([
    [
      'guest-alone',
      {
        guestSessionId: 'guest-alone'
      }
    ]
  ]);
  const guestSessionModel = {
    findById(guestSessionId) {
      return guestSessions.get(guestSessionId) ?? null;
    },
    update(guestSessionId, updater) {
      const nextSession = updater(guestSessions.get(guestSessionId) ?? null);
      guestSessions.set(guestSessionId, nextSession);
      return nextSession;
    }
  };
  const service = createMatchOutcomeProfileSyncService({
    clock: {
      now() {
        return new Date('2026-03-24T20:00:00.000Z');
      }
    },
    guestSessionModel,
    lobbyRepository: {
      getLobby() {
        return null;
      }
    },
    playerCompetitiveProfileModel: {
      create() {
        return null;
      },
      findByAccountId() {
        return null;
      },
      updateByAccountId() {}
    },
    playerMatchHistoryModel: {
      create() {}
    }
  });

  const emptyResult = service.applyCompletedMatchOutcome({
    match: {
      matchId: 'match-empty',
      participants: [
        {
          participantId: 'spectator-1',
          role: 'spectator'
        }
      ]
    },
    winnerParticipantId: null
  });
  assert.equal(emptyResult.updatedParticipantCount, 0);

  const guestFallbackResult = service.applyCompletedMatchOutcome({
    match: {
      matchId: 'match-guest-fallback',
      participants: [
        {
          guestSessionId: 'guest-alone',
          participantId: 'participant-alone',
          role: 'guest_user'
        }
      ]
    },
    resolvedAt: '   '
  });
  assert.equal(guestFallbackResult.updatedParticipantCount, 1);
  assert.deepEqual(guestSessions.get('guest-alone'), {
    guestSessionId: 'guest-alone'
  });
});

test('match outcome profile sync service covers label mapping, default ratings, and guest win/loss profile updates', () => {
  const guestSessions = new Map([
    [
      'guest-left',
      {
        guestSessionId: 'guest-left',
        playerState: {
          sessionCompetitiveProfile: {
            eloRating: 1100,
            losses: 2,
            recentGames: null,
            wins: 4
          }
        }
      }
    ]
  ]);
  const guestSessionModel = {
    findById(guestSessionId) {
      return guestSessions.get(guestSessionId) ?? null;
    },
    update(guestSessionId, updater) {
      const nextSession = updater(guestSessions.get(guestSessionId) ?? null);
      guestSessions.set(guestSessionId, nextSession);
      return nextSession;
    }
  };
  const service = createMatchOutcomeProfileSyncService({
    clock: {
      now() {
        return new Date('2026-03-24T20:00:00.000Z');
      }
    },
    guestSessionModel,
    lobbyRepository: {
      getLobby() {
        return {
          participants: [
            {
              participantId: 'participant-left',
              playerLabel: 'Known Left Label'
            }
          ]
        };
      }
    },
    playerCompetitiveProfileModel: {
      create() {
        return null;
      },
      findByAccountId() {
        return null;
      },
      updateByAccountId() {}
    },
    playerMatchHistoryModel: {
      create() {}
    }
  });

  const winResult = service.applyCompletedMatchOutcome({
    match: {
      matchId: 'match-rating-default-fallback',
      participants: [
        {
          guestSessionId: 'guest-left',
          participantId: 'participant-left',
          role: 'guest_user'
        },
        {
          participantId: undefined,
          role: 'guest_user'
        }
      ]
    },
    resolvedAt: '2026-03-24T20:00:00.000Z',
    winnerParticipantId: 'participant-left'
  });
  assert.equal(winResult.updatedParticipantCount, 1);
  assert.equal(
    guestSessions.get('guest-left')?.playerState?.sessionCompetitiveProfile?.wins,
    5
  );
  assert.equal(
    guestSessions.get('guest-left')?.playerState?.sessionCompetitiveProfile?.losses,
    2
  );
  assert.equal(
    guestSessions.get('guest-left')?.playerState?.sessionCompetitiveProfile?.recentGames?.[0]
      ?.opponentLabel,
    'Unknown Opponent'
  );

  const unratedResult = service.applyCompletedMatchOutcome({
    match: {
      matchId: 'match-two-unrated',
      participants: [
        {
          participantId: 'participant-a',
          role: 'guest_user'
        },
        {
          participantId: 'participant-b',
          role: 'guest_user'
        }
      ]
    },
    winnerParticipantId: null
  });
  assert.equal(unratedResult.updatedParticipantCount, 0);
});

test('match outcome profile sync service covers profile-create fallback and stale dynamic participant identifiers', () => {
  let dynamicParticipantIdReads = 0;
  const dynamicParticipant = {
    accountId: 'account-dynamic',
    role: 'registered_user',
    get participantId() {
      dynamicParticipantIdReads += 1;
      return dynamicParticipantIdReads <= 2
        ? 'participant-dynamic'
        : 'participant-dynamic-renamed';
    }
  };

  const findCallsByAccount = new Map();
  const dynamicProfile = {
    accountId: 'account-dynamic',
    eloRating: 1110,
    matchHistoryEnabled: true
  };
  const newProfile = {
    accountId: 'account-new',
    eloRating: 980,
    matchHistoryEnabled: true
  };
  const competitiveProfileUpdates = [];
  const recordedHistoryRows = [];

  const service = createMatchOutcomeProfileSyncService({
    clock: {
      now() {
        return new Date('2026-03-24T20:00:00.000Z');
      }
    },
    guestSessionModel: {
      findById() {
        return null;
      },
      update() {
        return null;
      }
    },
    lobbyRepository: {
      getLobby() {
        return {
          participants: [
            {
              participantId: 'participant-dynamic',
              playerLabel: 'Dynamic Player'
            },
            {
              participantId: 'participant-new',
              playerLabel: 'New Player'
            }
          ]
        };
      }
    },
    playerCompetitiveProfileModel: {
      create() {
        throw new Error('profile create failed');
      },
      findByAccountId(accountId) {
        const nextCount = (findCallsByAccount.get(accountId) ?? 0) + 1;
        findCallsByAccount.set(accountId, nextCount);
        if (accountId === 'account-dynamic') {
          if (nextCount === 1) {
            return dynamicProfile;
          }

          return null;
        }

        if (accountId === 'account-new') {
          if (nextCount === 1) {
            return null;
          }

          return newProfile;
        }

        return null;
      },
      updateByAccountId(updatePayload) {
        competitiveProfileUpdates.push(updatePayload);
      }
    },
    playerMatchHistoryModel: {
      create(matchHistoryRow) {
        recordedHistoryRows.push(matchHistoryRow);
      }
    }
  });

  const result = service.applyCompletedMatchOutcome({
    match: {
      matchMode: 'ranked',
      matchId: 'match-dynamic-id',
      participants: [
        dynamicParticipant,
        {
          accountId: 'account-new',
          participantId: 'participant-new',
          role: 'registered_user'
        }
      ]
    },
    winnerParticipantId: 'participant-new'
  });

  assert.equal(result.updatedParticipantCount, 1);
  assert.deepEqual(competitiveProfileUpdates, [
    {
      accountId: 'account-new',
      eloRating: 997,
      matchHistoryEnabled: true
    }
  ]);
  assert.equal(recordedHistoryRows.length, 1);
  assert.equal(recordedHistoryRows[0].accountId, 'account-new');
});

test('match outcome profile sync service covers non-array participant inputs and fallback rating/integer branches', () => {
  const guestSessions = new Map([
    [
      'guest-branch-fallback',
      {
        guestSessionId: 'guest-branch-fallback',
        playerState: {
          sessionCompetitiveProfile: {
            eloRating: 1190,
            losses: -2,
            recentGames: [],
            wins: 'not-an-integer'
          }
        }
      }
    ]
  ]);
  const guestSessionModel = {
    findById(guestSessionId) {
      return guestSessions.get(guestSessionId) ?? null;
    },
    update(guestSessionId, updater) {
      const nextSession = updater(guestSessions.get(guestSessionId) ?? null);
      guestSessions.set(guestSessionId, nextSession);
      return nextSession;
    }
  };
  const service = createMatchOutcomeProfileSyncService({
    clock: {
      now() {
        return new Date('2026-03-24T22:00:00.000Z');
      }
    },
    guestSessionModel,
    lobbyRepository: {
      getLobby() {
        return {
          participants: null
        };
      }
    },
    playerCompetitiveProfileModel: {
      create() {
        return null;
      },
      findByAccountId() {
        return null;
      },
      updateByAccountId() {}
    },
    playerMatchHistoryModel: {
      create() {}
    }
  });

  const noParticipantsResult = service.applyCompletedMatchOutcome({
    match: {
      matchId: 'match-non-array-participants',
      participants: null
    },
    winnerParticipantId: null
  });
  assert.equal(noParticipantsResult.updatedParticipantCount, 0);

  const fallbackRatingResult = service.applyCompletedMatchOutcome({
    match: {
      matchId: 'match-multi-default-rating',
      participants: [
        {
          guestSessionId: 'guest-branch-fallback',
          participantId: 'participant-1',
          role: 'guest_user'
        },
        {
          participantId: 'participant-2',
          role: 'guest_user'
        },
        {
          participantId: 'participant-3',
          role: 'guest_user'
        }
      ]
    },
    winnerParticipantId: 'participant-1'
  });

  assert.equal(fallbackRatingResult.updatedParticipantCount, 1);
  assert.equal(
    guestSessions.get('guest-branch-fallback')?.playerState?.sessionCompetitiveProfile?.wins,
    1
  );
  assert.equal(
    guestSessions.get('guest-branch-fallback')?.playerState?.sessionCompetitiveProfile?.losses,
    0
  );
});

test('match outcome profile sync service keeps ratings unchanged for non-ranked matches', () => {
  const competitiveProfileUpdates = [];
  const guestSessions = new Map([
    [
      'guest-non-ranked',
      {
        guestSessionId: 'guest-non-ranked',
        playerState: {
          sessionCompetitiveProfile: {
            eloRating: 1285,
            losses: 1,
            recentGames: [],
            wins: 2
          }
        }
      }
    ]
  ]);
  const service = createMatchOutcomeProfileSyncService({
    clock: {
      now() {
        return new Date('2026-03-25T10:00:00.000Z');
      }
    },
    guestSessionModel: {
      findById(guestSessionId) {
        return guestSessions.get(guestSessionId) ?? null;
      },
      update(guestSessionId, updater) {
        const nextSession = updater(guestSessions.get(guestSessionId) ?? null);
        guestSessions.set(guestSessionId, nextSession);
        return nextSession;
      }
    },
    lobbyRepository: {
      getLobby() {
        return null;
      }
    },
    playerCompetitiveProfileModel: {
      create() {
        return null;
      },
      findByAccountId(accountId) {
        if (accountId === 'account-ranked') {
          return {
            accountId,
            eloRating: 1200,
            matchHistoryEnabled: false
          };
        }
        return null;
      },
      updateByAccountId(updatePayload) {
        competitiveProfileUpdates.push(updatePayload);
      }
    },
    playerMatchHistoryModel: {
      create() {}
    }
  });

  const result = service.applyCompletedMatchOutcome({
    match: {
      matchId: 'match-non-ranked',
      matchMode: 'non_ranked',
      participants: [
        {
          accountId: 'account-ranked',
          participantId: 'participant-registered',
          role: 'registered_user'
        },
        {
          guestSessionId: 'guest-non-ranked',
          participantId: 'participant-guest',
          role: 'guest_user'
        }
      ]
    },
    winnerParticipantId: 'participant-registered'
  });

  assert.equal(result.updatedParticipantCount, 2);
  assert.deepEqual(competitiveProfileUpdates, [
    {
      accountId: 'account-ranked',
      eloRating: 1200,
      matchHistoryEnabled: false
    }
  ]);
  assert.equal(
    guestSessions.get('guest-non-ranked')?.playerState?.sessionCompetitiveProfile?.eloRating,
    1285
  );
});

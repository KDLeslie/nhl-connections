/* Purpose: Cover UC-18 public-lobby models, middleware, services, and branch-heavy edge cases. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createLobbyRateLimitMiddleware } from '../../src/api/middleware/lobbyRateLimit.js';
import { createPublicLobbyAuthGuard } from '../../src/api/middleware/publicLobbyAuth.js';
import {
  buildPublicLobbyPreferencesFingerprint,
  createJoinAttemptRecord,
  createLobbyAssignment,
  createLobbyStateSnapshot,
  createMatchmakingRequest,
  createPublicLobbyParticipant,
  createPublicLobbyRecord,
  normalizeMatchmakingPreferences,
  normalizePublicLobbySettings
} from '../../src/models/publicLobby.js';
import {
  createPublicLobbyError,
  PUBLIC_LOBBY_ERROR_CODES
} from '../../src/models/publicLobbyErrors.js';
import { ROLES } from '../../src/security/roles.js';
import { createJoinAttemptService } from '../../src/services/joinAttemptService.js';
import { createLobbyIdService } from '../../src/services/lobbyIdService.js';
import { createLobbyRepository } from '../../src/services/lobbyRepository.js';
import { createMatchmakingService } from '../../src/services/matchmakingService.js';
import { createPublicLobbyCreateService } from '../../src/services/publicLobbyCreateService.js';
import { createPublicLobbyLeaveService } from '../../src/services/publicLobbyLeaveService.js';
import { createPublicLobbyStateService } from '../../src/services/publicLobbyStateService.js';
import {
  createPublicLobbyEventsPublisher,
  createPublicLobbyStreamId
} from '../../src/services/realtime/publicLobbyEvents.js';
import { createFakeClock } from '../helpers/test-app.js';

function createPreferences(region = 'ca-central') {
  return {
    region,
    settings: {
      maxPlayers: 4,
      ruleVariants: ['captains_pick'],
      timerRules: 'standard'
    }
  };
}

function assertPublicLobbyError(assertion, errorCode, status) {
  assert.equal(assertion instanceof Error, true);
  assert.equal(assertion.errorCode, errorCode);
  assert.equal(assertion.status, status);
}

test('public-lobby models normalize preferences, construct snapshots, and reject invalid input branches', () => {
  const normalizedSettings = normalizePublicLobbySettings({
    maxPlayers: 4,
    ruleVariants: ['captains_pick', 'captains_pick', 'team_shuffle'],
    timerRules: 'rapid'
  });
  const normalizedPreferences = normalizeMatchmakingPreferences({
    region: ' ca-central ',
    settings: normalizedSettings
  });
  const fallbackPreferences = normalizeMatchmakingPreferences();
  const fingerprint = buildPublicLobbyPreferencesFingerprint(normalizedPreferences);
  const participant = createPublicLobbyParticipant({
    displayName: 'Skater One',
    joinedAt: '2026-03-15T18:00:00.000Z',
    participantId: 'participant-1',
    ready: true
  });
  const lobby = createPublicLobbyRecord({
    createdAt: '2026-03-15T18:00:00.000Z',
    lobbyId: 'PUBLIC-1',
    participants: [participant],
    region: normalizedPreferences.region,
    settings: normalizedPreferences.settings
  });
  const lobbyWithExplicitReadyStatus = createPublicLobbyRecord({
    createdAt: '2026-03-15T18:00:00.000Z',
    lobbyId: 'PUBLIC-READY',
    participants: [participant],
    readyStatus: {
      [participant.participantId]: false
    },
    region: normalizedPreferences.region,
    settings: normalizedPreferences.settings
  });
  const snapshot = createLobbyStateSnapshot(lobby, {
    capturedAt: '2026-03-15T18:00:01.000Z'
  });
  const fallbackReadySnapshot = createLobbyStateSnapshot({
    ...lobby,
    readyStatus: undefined
  });
  const request = createMatchmakingRequest({
    createdAt: '2026-03-15T18:00:00.000Z',
    playerId: 'account:player-1',
    region: normalizedPreferences.region,
    requestId: 'request-1',
    role: 'registered_user',
    settings: normalizedPreferences.settings
  });
  const assignment = createLobbyAssignment({
    assignmentId: 'assignment-1',
    assignedAt: '2026-03-15T18:00:01.000Z',
    connectToken: 'connect-1',
    expiresAt: '2026-03-15T18:00:31.000Z',
    lobbyId: 'PUBLIC-1',
    participantId: participant.participantId,
    playerId: 'account:player-1',
    requestId: request.requestId
  });
  const joinAttempt = createJoinAttemptRecord({
    attemptKey: fingerprint,
    createdAt: '2026-03-15T18:00:01.000Z',
    lastAssignmentId: assignment.assignmentId,
    lastOutcome: 'assigned',
    playerId: 'account:player-1',
    response: {
      assignment: {
        assignmentId: assignment.assignmentId
      },
      result: 'assigned'
    }
  });

  assert.deepEqual(normalizedSettings, {
    maxPlayers: 4,
    ruleVariants: ['captains_pick', 'team_shuffle'],
    timerRules: 'rapid'
  });
  assert.deepEqual(normalizedPreferences, {
    region: 'ca-central',
    settings: normalizedSettings
  });
  assert.equal(fallbackPreferences.region, 'ca-central');
  assert.equal(typeof fingerprint, 'string');
  assert.equal(snapshot.participants.length, 1);
  assert.equal(snapshot.participants[0].ready, true);
  assert.equal(snapshot.readyStatus['participant-1'], true);
  assert.equal(
    lobbyWithExplicitReadyStatus.readyStatus['participant-1'],
    false
  );
  assert.equal(fallbackReadySnapshot.participants[0].ready, true);
  assert.deepEqual(fallbackReadySnapshot.readyStatus, {});
  assert.equal(request.status, 'pending');
  assert.equal(assignment.status, 'assigned');
  assert.equal(joinAttempt.lastAssignmentId, 'assignment-1');
  assert.equal(lobby.visibility, 'public');

  assert.throws(
    () => {
      normalizePublicLobbySettings({
        maxPlayers: 5
      });
    },
    (error) => {
      assertPublicLobbyError(error, PUBLIC_LOBBY_ERROR_CODES.INVALID_PREFERENCES, 400);
      return true;
    }
  );
  assert.throws(
    () => {
      normalizePublicLobbySettings({
        maxPlayers: 4,
        ruleVariants: ['unsupported_variant']
      });
    },
    (error) => {
      assertPublicLobbyError(error, PUBLIC_LOBBY_ERROR_CODES.INVALID_PREFERENCES, 400);
      return true;
    }
  );
  assert.throws(
    () => {
      normalizePublicLobbySettings({
        maxPlayers: 4,
        ruleVariants: 'captains_pick'
      });
    },
    (error) => {
      assertPublicLobbyError(error, PUBLIC_LOBBY_ERROR_CODES.INVALID_PREFERENCES, 400);
      return true;
    }
  );
  assert.throws(
    () => {
      normalizePublicLobbySettings({
        maxPlayers: 4,
        ruleVariants: ['captains_pick'],
        timerRules: 'arcade'
      });
    },
    (error) => {
      assertPublicLobbyError(error, PUBLIC_LOBBY_ERROR_CODES.INVALID_PREFERENCES, 400);
      return true;
    }
  );
  assert.throws(
    () => {
      normalizeMatchmakingPreferences({
        region: '   ',
        settings: {
          maxPlayers: 4
        }
      });
    },
    (error) => {
      assertPublicLobbyError(error, PUBLIC_LOBBY_ERROR_CODES.INVALID_PREFERENCES, 400);
      return true;
    }
  );
  assert.throws(
    () => {
      createPublicLobbyError('UNKNOWN_PUBLIC_LOBBY_ERROR');
    },
    /Unknown public lobby error code/
  );
});

test('public-lobby state service returns current snapshots and rejects missing or stale participant lookups', () => {
  const clock = createFakeClock('2026-03-15T18:00:00.000Z');
  const lobbyRepository = createLobbyRepository();
  const publicLobbyStateService = createPublicLobbyStateService({
    clock,
    lobbyRepository
  });
  const activeParticipant = createPublicLobbyParticipant({
    displayName: 'Host Skater',
    joinedAt: '2026-03-15T18:00:00.000Z',
    participantId: 'participant-host',
    playerId: 'account:host'
  });
  const removedParticipant = createPublicLobbyParticipant({
    displayName: 'Removed Skater',
    joinedAt: '2026-03-15T18:00:00.000Z',
    participantId: 'participant-removed',
    playerId: 'account:removed',
    removedAt: '2026-03-15T18:05:00.000Z'
  });

  lobbyRepository.seedLobby(createPublicLobbyRecord({
    createdAt: '2026-03-15T18:00:00.000Z',
    lobbyId: 'PUBLIC-STATE',
    participants: [activeParticipant, removedParticipant],
    settings: {
      maxPlayers: 4,
      ruleVariants: ['captains_pick'],
      timerRules: 'standard'
    }
  }));

  const stateResult = publicLobbyStateService.getLobbyState({
    lobbyId: 'PUBLIC-STATE',
    participantId: ' participant-host ',
    player: {
      accountId: 'host',
      displayName: 'Host Skater',
      role: ROLES.REGISTERED_USER,
      sessionId: 'session-host'
    }
  });
  assert.equal(stateResult.stateSnapshot.participants.length, 1);
  assert.equal(stateResult.stateSnapshot.participants[0].participantId, 'participant-host');

  const defaultClockStateService = createPublicLobbyStateService({
    lobbyRepository
  });
  const defaultClockResult = defaultClockStateService.getLobbyState({
    lobbyId: 'PUBLIC-STATE',
    participantId: 'participant-host',
    player: {
      accountId: 'host',
      displayName: 'Host Skater',
      role: ROLES.REGISTERED_USER,
      sessionId: 'session-host'
    }
  });
  assert.equal(defaultClockResult.stateSnapshot.lobbyId, 'PUBLIC-STATE');

  assert.throws(
    () => {
      publicLobbyStateService.getLobbyState({
        lobbyId: 'PUBLIC-STATE',
        participantId: 'participant-removed',
        player: {
          accountId: 'removed',
          displayName: 'Removed Skater',
          role: ROLES.REGISTERED_USER,
          sessionId: 'session-removed'
        }
      });
    },
    (error) => {
      assertPublicLobbyError(error, PUBLIC_LOBBY_ERROR_CODES.LOBBY_NOT_FOUND, 404);
      return true;
    }
  );

  assert.throws(
    () => {
      publicLobbyStateService.getLobbyState({
        lobbyId: 'PUBLIC-MISSING',
        participantId: 'participant-host',
        player: {
          accountId: 'host',
          displayName: 'Host Skater',
          role: ROLES.REGISTERED_USER,
          sessionId: 'session-host'
        }
      });
    },
    (error) => {
      assertPublicLobbyError(error, PUBLIC_LOBBY_ERROR_CODES.LOBBY_NOT_FOUND, 404);
      return true;
    }
  );

  assert.throws(
    () => {
      publicLobbyStateService.getLobbyState({
        lobbyId: 'PUBLIC-STATE',
        participantId: '   ',
        player: {
          accountId: 'host',
          displayName: 'Host Skater',
          role: ROLES.REGISTERED_USER,
          sessionId: 'session-host'
        }
      });
    },
    (error) => {
      assertPublicLobbyError(error, PUBLIC_LOBBY_ERROR_CODES.INVALID_PREFERENCES, 400);
      return true;
    }
  );
});

test('public-lobby leave service removes the player, reopens capacity, and clears stale join outcomes', () => {
  const clock = createFakeClock('2026-03-15T18:00:00.000Z');
  const lobbyRepository = createLobbyRepository();
  const publicLobbyEventsPublisher = createPublicLobbyEventsPublisher();
  const matchmakingService = createMatchmakingService({
    lobbyRepository
  });
  const joinAttemptService = createJoinAttemptService({
    clock,
    lobbyRepository,
    matchmakingService,
    publicLobbyEventsPublisher
  });
  const publicLobbyLeaveService = createPublicLobbyLeaveService({
    clock,
    joinAttemptService,
    lobbyRepository,
    publicLobbyEventsPublisher
  });
  const player = {
    accountId: 'account-1',
    displayName: 'Skater One',
    role: ROLES.REGISTERED_USER,
    sessionId: 'session-1'
  };

  lobbyRepository.seedLobby(createPublicLobbyRecord({
    createdAt: '2026-03-15T18:00:00.000Z',
    lobbyId: 'PUBLIC-LEAVE',
    participants: [
      createPublicLobbyParticipant({
        displayName: 'Existing Skater',
        joinedAt: '2026-03-15T18:00:00.000Z',
        participantId: 'participant-existing',
        playerId: 'account:existing'
      })
    ],
    settings: {
      maxPlayers: 4,
      ruleVariants: ['captains_pick'],
      timerRules: 'standard'
    }
  }));

  const joinResult = joinAttemptService.joinPublicLobby({
    idempotencyKey: 'join-public-leave-1',
    player,
    preferences: createPreferences()
  });
  assert.equal(joinResult.result, 'assigned');
  assert.equal(joinAttemptService.listAssignments().length, 1);

  publicLobbyLeaveService.leavePublicLobby({
    lobbyId: 'PUBLIC-LEAVE',
    participantId: joinResult.assignment.participantId,
    player
  });

  const updatedLobby = lobbyRepository.getLobby('PUBLIC-LEAVE');
  assert.equal(updatedLobby.currentPlayers, 1);
  assert.equal(updatedLobby.stateVersion, 3);
  assert.equal(updatedLobby.status, 'open');
  assert.equal(
    updatedLobby.participants.find(
      (participant) => participant.participantId === joinResult.assignment.participantId
    )?.removedAt !== null,
    true
  );
  assert.equal(joinAttemptService.listAssignments().length, 0);

  const rejoinResult = joinAttemptService.joinPublicLobby({
    idempotencyKey: 'join-public-leave-1',
    player,
    preferences: createPreferences()
  });
  assert.equal(rejoinResult.result, 'assigned');
  assert.notEqual(
    rejoinResult.assignment.assignmentId,
    joinResult.assignment.assignmentId
  );

  assert.throws(
    () => {
      publicLobbyLeaveService.leavePublicLobby({
        lobbyId: 'PUBLIC-LEAVE',
        participantId: 'participant-existing',
        player
      });
    },
    (error) => {
      assertPublicLobbyError(error, PUBLIC_LOBBY_ERROR_CODES.LOBBY_NOT_FOUND, 404);
      return true;
    }
  );

  assert.throws(
    () => {
      publicLobbyLeaveService.leavePublicLobby({
        lobbyId: 'PUBLIC-MISSING',
        participantId: 'participant-ghost',
        player
      });
    },
    (error) => {
      assertPublicLobbyError(error, PUBLIC_LOBBY_ERROR_CODES.LOBBY_NOT_FOUND, 404);
      return true;
    }
  );

  lobbyRepository.seedLobby({
    createdAt: '2026-03-15T18:10:00.000Z',
    inviteCredentials: [],
    lobbyId: 'PRIVATE-LEAVE',
    participants: [],
    readyStatus: {},
    status: 'open',
    updatedAt: '2026-03-15T18:10:00.000Z',
    visibility: 'private'
  });
  assert.throws(
    () => {
      publicLobbyLeaveService.leavePublicLobby({
        lobbyId: 'PRIVATE-LEAVE',
        participantId: 'participant-ghost',
        player
      });
    },
    (error) => {
      assertPublicLobbyError(error, PUBLIC_LOBBY_ERROR_CODES.LOBBY_NOT_FOUND, 404);
      return true;
    }
  );

  const defaultClockLeaveService = createPublicLobbyLeaveService({
    joinAttemptService,
    lobbyRepository,
    publicLobbyEventsPublisher
  });
  const guestPlayer = {
    displayName: 'Guest Skater',
    guestSessionId: 'guest-1',
    role: ROLES.GUEST_USER
  };
  lobbyRepository.seedLobby(createPublicLobbyRecord({
    createdAt: '2026-03-15T18:12:00.000Z',
    lobbyId: 'PUBLIC-IN-PROGRESS',
    participants: [
      createPublicLobbyParticipant({
        displayName: 'Guest Skater',
        joinedAt: '2026-03-15T18:12:00.000Z',
        participantId: 'participant-guest',
        playerId: 'guest:guest-1'
      })
    ],
    settings: {
      maxPlayers: 4,
      ruleVariants: ['captains_pick'],
      timerRules: 'standard'
    },
    status: 'in_progress'
  }));

  defaultClockLeaveService.leavePublicLobby({
    lobbyId: 'PUBLIC-IN-PROGRESS',
    participantId: 'participant-guest',
    player: guestPlayer
  });

  assert.equal(
    lobbyRepository.getLobby('PUBLIC-IN-PROGRESS').status,
    'in_progress'
  );
});

test('public-lobby auth guard accepts registered or guest sessions and rate limits guest retries separately', () => {
  const sessions = new Map([
    [
      'session-player',
      {
        accountId: 'account-1',
        role: ROLES.REGISTERED_USER,
        sessionId: 'session-player',
        status: 'active'
      }
    ],
    [
      'session-admin',
      {
        accountId: 'account-admin',
        role: ROLES.ADMIN,
        sessionId: 'session-admin',
        status: 'active'
      }
    ],
    [
      'session-revoked',
      {
        accountId: 'account-2',
        role: ROLES.REGISTERED_USER,
        sessionId: 'session-revoked',
        status: 'revoked'
      }
    ]
  ]);
  const guestSessions = new Map([
    [
      'guest-1',
      {
        guestSessionId: 'guest-1',
        playerState: {
          displayAlias: 'Guest-Skate'
        },
        role: ROLES.GUEST_USER,
        status: 'active'
      }
    ],
    [
      'guest-2',
      {
        guestSessionId: 'guest-2',
        role: ROLES.GUEST_USER,
        status: 'active'
      }
    ]
  ]);
  const guard = createPublicLobbyAuthGuard({
    authenticatedSessionModel: {
      findById(sessionId) {
        return sessions.get(sessionId) ?? null;
      }
    },
    guestSessionModel: {
      findById(guestSessionId) {
        return guestSessions.get(guestSessionId) ?? null;
      }
    }
  });
  let nextError = null;

  guard.requireJoinAccess()(
    {
      headers: {}
    },
    {},
    (error) => {
      nextError = error ?? null;
    }
  );
  assertPublicLobbyError(nextError, PUBLIC_LOBBY_ERROR_CODES.UNAUTHORIZED, 401);

  guard.requireJoinAccess()(
    {
      headers: {
        'x-session-id': 'session-revoked'
      }
    },
    {},
    (error) => {
      nextError = error ?? null;
    }
  );
  assertPublicLobbyError(nextError, PUBLIC_LOBBY_ERROR_CODES.UNAUTHORIZED, 401);

  guard.requireJoinAccess()(
    {
      headers: {
        'x-session-id': 'session-admin'
      }
    },
    {},
    (error) => {
      nextError = error ?? null;
    }
  );
  assertPublicLobbyError(nextError, PUBLIC_LOBBY_ERROR_CODES.FORBIDDEN, 403);

  const registeredRequest = {
    headers: {
      'x-session-id': 'session-player'
    }
  };
  guard.requireJoinAccess()(registeredRequest, {}, (error) => {
    nextError = error ?? null;
  });
  assert.equal(nextError, null);
  assert.equal(registeredRequest.publicLobbyPlayer.accountId, 'account-1');

  const guestRequest = {
    headers: {
      'x-guest-session-id': 'guest-1',
      'x-player-role': 'guest_user'
    }
  };
  guard.requireJoinAccess()(guestRequest, {}, (error) => {
    nextError = error ?? null;
  });
  assert.equal(nextError, null);
  assert.equal(guestRequest.publicLobbyPlayer.displayName, 'Guest-Skate');

  const guestFallbackRequest = {
    headers: {
      'x-guest-session-id': 'guest-2',
      'x-player-role': 'guest_user'
    }
  };
  guard.requireJoinAccess()(guestFallbackRequest, {}, (error) => {
    nextError = error ?? null;
  });
  assert.equal(nextError, null);
  assert.equal(guestFallbackRequest.publicLobbyPlayer.displayName, 'Guest-uest-2');

  guard.requireJoinAccess()(
    {
      headers: {
        'x-player-role': 'guest_user'
      }
    },
    {},
    (error) => {
      nextError = error ?? null;
    }
  );
  assertPublicLobbyError(nextError, PUBLIC_LOBBY_ERROR_CODES.UNAUTHORIZED, 401);

  const clock = createFakeClock('2026-03-15T18:00:00.000Z');
  const rateLimit = createLobbyRateLimitMiddleware({
    clock: {
      now: () => clock.now()
    },
    limit: 1,
    windowMilliseconds: 60_000
  });
  rateLimit.limitBySession()(guestRequest, {}, (error) => {
    nextError = error ?? null;
  });
  assert.equal(nextError, null);
  rateLimit.limitBySession()(guestRequest, {}, (error) => {
    nextError = error ?? null;
  });
  assert.equal(nextError.status, 429);
  assert.equal(typeof nextError.retryAfterSeconds, 'number');
});

test('public-lobby events publisher and matchmaking service cover listener, compatibility, retry, and denial branches', () => {
  const clock = createFakeClock('2026-03-15T18:00:00.000Z');
  const publisher = createPublicLobbyEventsPublisher();
  const receivedEvents = [];
  const streamId = createPublicLobbyStreamId({
    accountId: 'account-1',
    role: ROLES.REGISTERED_USER
  });
  const unsubscribe = publisher.subscribe(streamId, (event) => {
    receivedEvents.push(event);
  });

  publisher.publish({
    eventType: 'public_lobby.assigned',
    payload: {
      assignmentId: 'assignment-1'
    },
    streamId
  });
  assert.equal(receivedEvents.length, 1);
  assert.equal(publisher.listPublishedEvents(streamId).length, 1);
  unsubscribe();
  publisher.clear();
  assert.equal(publisher.listPublishedEvents(streamId).length, 0);

  const repository = createLobbyRepository();
  repository.seedLobby(
    createPublicLobbyRecord({
      createdAt: clock.now().toISOString(),
      lobbyId: 'PUBLIC-OPEN',
      region: 'ca-central',
      settings: {
        maxPlayers: 4,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    })
  );
  repository.seedLobby(
    createPublicLobbyRecord({
      createdAt: clock.now().toISOString(),
      lobbyId: 'PUBLIC-SECOND',
      participants: [
        createPublicLobbyParticipant({
          displayName: 'Second Lobby Skater',
          joinedAt: clock.now().toISOString(),
          participantId: 'participant-second',
          ready: false
        })
      ],
      region: 'ca-central',
      settings: {
        maxPlayers: 4,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    })
  );
  repository.seedLobby(
    createPublicLobbyRecord({
      createdAt: new Date(clock.now().getTime() + 1_000).toISOString(),
      lobbyId: 'PUBLIC-THIRD',
      region: 'ca-central',
      settings: {
        maxPlayers: 4,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    })
  );
  repository.seedLobby(
    createPublicLobbyRecord({
      createdAt: new Date(clock.now().getTime() + 2_000).toISOString(),
      lobbyId: 'PUBLIC-MISMATCH',
      region: 'us-east',
      settings: {
        maxPlayers: 4,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    })
  );
  repository.seedLobby(
    createPublicLobbyRecord({
      createdAt: new Date(clock.now().getTime() + 2_000).toISOString(),
      currentPlayers: 4,
      lobbyId: 'PUBLIC-FULL',
      region: 'ca-central',
      settings: {
        maxPlayers: 4,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    })
  );

  const availableService = createMatchmakingService({
    clock: {
      now: () => clock.now()
    },
    lobbyRepository: repository
  });
  const compatibleLobbies = availableService.listCompatibleLobbies(
    normalizeMatchmakingPreferences(createPreferences())
  );
  assert.equal(compatibleLobbies.length, 3);
  assert.equal(compatibleLobbies[0].lobbyId, 'PUBLIC-OPEN');
  assert.equal(compatibleLobbies[1].lobbyId, 'PUBLIC-SECOND');
  assert.equal(compatibleLobbies[2].lobbyId, 'PUBLIC-THIRD');
  assert.equal(
    availableService.isCompatible(
      {
        createdAt: clock.now().toISOString(),
        currentPlayers: 1,
        lobbyId: 'PUBLIC-FALLBACK',
        maxPlayers: 4,
        participants: [
          createPublicLobbyParticipant({
            displayName: 'Fallback Skater',
            joinedAt: clock.now().toISOString(),
            participantId: 'participant-fallback',
            ready: false
          })
        ],
        region: 'ca-central',
        settings: {
          maxPlayers: 4,
          ruleVariants: ['captains_pick'],
          timerRules: 'standard'
        },
        status: 'open',
        visibility: 'public'
      },
      normalizeMatchmakingPreferences(createPreferences())
    ),
    true
  );
  assert.equal(
    availableService.isCompatible(
      {
        createdAt: clock.now().toISOString(),
        currentPlayers: 1,
        lobbyId: 'PUBLIC-CLOSED',
        maxPlayers: 4,
        participants: [],
        region: 'ca-central',
        settings: {
          maxPlayers: 4,
          ruleVariants: ['captains_pick'],
          timerRules: 'standard'
        },
        status: 'closed',
        visibility: 'public'
      },
      normalizeMatchmakingPreferences(createPreferences())
    ),
    false
  );
  assert.equal(
    availableService.confirmLobbySelection('PUBLIC-OPEN').kind,
    'ready'
  );
  assert.equal(
    availableService.confirmLobbySelection('PUBLIC-FULL').kind,
    'retrying'
  );
  assert.equal(
    availableService.confirmLobbySelection('PUBLIC-MISSING').kind,
    'no_lobby'
  );

  const unavailableService = createMatchmakingService({
    clock: {
      now: () => clock.now()
    },
    lobbyRepository: repository,
    testControls: {
      publicLobbyMatchmakingFailuresRemaining: 1
    }
  });
  assert.throws(
    () => {
      unavailableService.findCompatibleLobby({
        preferences: normalizeMatchmakingPreferences(createPreferences())
      });
    },
    (error) => {
      assertPublicLobbyError(error, PUBLIC_LOBBY_ERROR_CODES.SERVICE_UNAVAILABLE, 503);
      return true;
    }
  );

  const retryingService = createMatchmakingService({
    clock: {
      now: () => clock.now()
    },
    lobbyRepository: repository,
    testControls: {
      publicLobbyRaceToFullFailuresRemaining: 1
    }
  });
  assert.equal(
    retryingService.confirmLobbySelection('PUBLIC-OPEN').kind,
    'retrying'
  );

  const deniedService = createMatchmakingService({
    clock: {
      now: () => clock.now()
    },
    lobbyRepository: repository,
    testControls: {
      publicLobbyLateJoinDenialsRemaining: 1
    }
  });
  assert.equal(
    deniedService.confirmLobbySelection('PUBLIC-OPEN').kind,
    'late_join_denied'
  );
});

test('join-attempt service deduplicates successful joins, rejects mismatched idempotency keys, and cleans up failures', () => {
  const clock = createFakeClock('2026-03-15T18:00:00.000Z');
  const repository = createLobbyRepository();
  const publisher = createPublicLobbyEventsPublisher();
  const player = {
    accountId: 'account-joiner',
    displayName: 'account-joiner',
    role: ROLES.REGISTERED_USER
  };
  repository.seedLobby(
    createPublicLobbyRecord({
      createdAt: clock.now().toISOString(),
      lobbyId: 'PUBLIC-ASSIGN',
      participants: [
        createPublicLobbyParticipant({
          displayName: 'Existing Skater',
          joinedAt: clock.now().toISOString(),
          participantId: 'participant-existing',
          ready: true
        })
      ],
      region: 'ca-central',
      settings: {
        maxPlayers: 4,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    })
  );
  const matchmakingService = createMatchmakingService({
    clock: {
      now: () => clock.now()
    },
    lobbyRepository: repository
  });
  const joinAttemptService = createJoinAttemptService({
    clock: {
      now: () => clock.now()
    },
    lobbyRepository: repository,
    matchmakingService,
    publicLobbyEventsPublisher: publisher
  });

  const assigned = joinAttemptService.joinPublicLobby({
    idempotencyKey: 'join-key-1',
    player,
    preferences: createPreferences()
  });
  const replayed = joinAttemptService.joinPublicLobby({
    idempotencyKey: 'join-key-1',
    player,
    preferences: createPreferences()
  });
  const fingerprintReplay = joinAttemptService.joinPublicLobby({
    player,
    preferences: createPreferences()
  });

  assert.equal(assigned.result, 'assigned');
  assert.deepEqual(replayed, assigned);
  assert.deepEqual(fingerprintReplay, assigned);
  assert.equal(joinAttemptService.listAssignments().length, 1);
  assert.equal(joinAttemptService.findAssignment(assigned.assignment.assignmentId).status, 'connected');
  assert.equal(joinAttemptService.listMatchmakingRequests().length, 1);

  assert.throws(
    () => {
      joinAttemptService.joinPublicLobby({
        idempotencyKey: 'join-key-1',
        player,
        preferences: createPreferences('us-east')
      });
    },
    (error) => {
      assertPublicLobbyError(error, PUBLIC_LOBBY_ERROR_CODES.DUPLICATE_REQUEST, 409);
      return true;
    }
  );

  const failureRepository = createLobbyRepository();
  failureRepository.seedLobby(
    createPublicLobbyRecord({
      createdAt: clock.now().toISOString(),
      lobbyId: 'PUBLIC-FAILURE',
      region: 'ca-central',
      settings: {
        maxPlayers: 4,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    })
  );
  const failureService = createJoinAttemptService({
    clock: {
      now: () => clock.now()
    },
    lobbyRepository: failureRepository,
    matchmakingService: createMatchmakingService({
      clock: {
        now: () => clock.now()
      },
      lobbyRepository: failureRepository
    }),
    publicLobbyEventsPublisher: publisher,
    testControls: {
      publicLobbyRealtimeFailuresRemaining: 1
    }
  });
  let failedError = null;
  try {
    failureService.joinPublicLobby({
      idempotencyKey: 'retry-after-failure',
      player,
      preferences: createPreferences()
    });
  } catch (error) {
    failedError = error;
  }
  assertPublicLobbyError(
    failedError,
    PUBLIC_LOBBY_ERROR_CODES.REALTIME_CONNECT_FAILED,
    503
  );
  assert.equal(
    failureService.findAssignment(failedError.details.assignmentId).status,
    'failed'
  );
  assert.equal(failureService.findAssignment('missing-assignment'), null);
  const failedLobby = failureRepository.getLobby('PUBLIC-FAILURE');
  assert.equal(failedLobby.currentPlayers, 0);
  assert.equal(failedLobby.participants.length, 0);
  assert.deepEqual(failedLobby.readyStatus, {});

  const retryAfterFailure = failureService.joinPublicLobby({
    idempotencyKey: 'retry-after-failure',
    player,
    preferences: createPreferences()
  });
  assert.equal(retryAfterFailure.result, 'assigned');
  assert.equal(failureService.listAssignments().length, 2);

  const fillingRepository = createLobbyRepository();
  fillingRepository.seedLobby(
    createPublicLobbyRecord({
      createdAt: clock.now().toISOString(),
      lobbyId: 'PUBLIC-FILLING',
      participants: [
        createPublicLobbyParticipant({
          displayName: 'Existing Skater',
          joinedAt: clock.now().toISOString(),
          participantId: 'participant-existing',
          ready: false
        })
      ],
      region: 'ca-central',
      settings: {
        maxPlayers: 2,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    })
  );
  const fillingService = createJoinAttemptService({
    clock: {
      now: () => clock.now()
    },
    lobbyRepository: fillingRepository,
    matchmakingService: createMatchmakingService({
      lobbyRepository: fillingRepository
    }),
    publicLobbyEventsPublisher: publisher
  });
  const fillingResponse = fillingService.joinPublicLobby({
    player,
    preferences: {
      region: 'ca-central',
      settings: {
        maxPlayers: 2,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    }
  });
  assert.equal(fillingResponse.result, 'assigned');
  assert.equal(
    fillingRepository.getLobby('PUBLIC-FILLING').status,
    'in_progress'
  );

  const noLobbySelectionService = createJoinAttemptService({
    clock: {
      now: () => clock.now()
    },
    lobbyRepository: {
      getLobby() {
        return null;
      },
      updateLobby() {
        return null;
      }
    },
    matchmakingService: {
      confirmLobbySelection() {
        return {
          kind: 'no_lobby'
        };
      },
      findCompatibleLobby() {
        return {
          lobbyId: 'PUBLIC-MISSING'
        };
      }
    },
    publicLobbyEventsPublisher: publisher
  });
  assert.equal(
    noLobbySelectionService.joinPublicLobby({
      player,
      preferences: createPreferences()
    }).result,
    'no_lobby'
  );

  const missingUpdateRepository = {
    getLobby() {
      return createPublicLobbyRecord({
        createdAt: clock.now().toISOString(),
        lobbyId: 'PUBLIC-UNASSIGNED',
        region: 'ca-central',
        settings: {
          maxPlayers: 4,
          ruleVariants: ['captains_pick'],
          timerRules: 'standard'
        }
      });
    },
    updateLobby() {
      return null;
    }
  };
  const missingUpdateService = createJoinAttemptService({
    clock: {
      now: () => clock.now()
    },
    lobbyRepository: missingUpdateRepository,
    matchmakingService: {
      confirmLobbySelection() {
        return {
          kind: 'ready',
          lobby: missingUpdateRepository.getLobby()
        };
      },
      findCompatibleLobby() {
        return {
          lobbyId: 'PUBLIC-UNASSIGNED'
        };
      }
    },
    publicLobbyEventsPublisher: publisher
  });
  assert.equal(
    missingUpdateService.joinPublicLobby({
      player,
      preferences: createPreferences()
    }).result,
    'no_lobby'
  );

});

test('join-attempt service falls back to the default clock when no override is supplied', () => {
  const publisher = createPublicLobbyEventsPublisher();
  const joinAttemptService = createJoinAttemptService({
    lobbyRepository: createLobbyRepository(),
    matchmakingService: {
      confirmLobbySelection() {
        return {
          kind: 'no_lobby'
        };
      },
      findCompatibleLobby() {
        return null;
      }
    },
    publicLobbyEventsPublisher: publisher
  });

  const response = joinAttemptService.joinPublicLobby({
    player: {
      displayName: 'Guest-Fallback',
      guestSessionId: 'guest-fallback',
      role: ROLES.GUEST_USER
    },
    preferences: createPreferences()
  });

  assert.equal(response.result, 'no_lobby');
  assert.equal(joinAttemptService.listMatchmakingRequests().length, 1);
});

test('public-lobby create service creates joinable lobbies, replays fresh idempotent requests, and rejects mismatches', () => {
  const clock = createFakeClock('2026-03-15T18:00:00.000Z');
  const publisher = createPublicLobbyEventsPublisher();
  const repository = createLobbyRepository();
  const lobbyIds = ['PUBLIC-CREATE-1', 'PUBLIC-CREATE-2', 'PUBLIC-CREATE-3'];
  const createService = createPublicLobbyCreateService({
    clock: {
      now: () => clock.now()
    },
    lobbyIdService: createLobbyIdService({
      generateValue: () => lobbyIds.shift() ?? 'PUBLIC-FALLBACK'
    }),
    lobbyRepository: repository,
    publicLobbyEventsPublisher: publisher
  });

  const guestCreated = createService.createPublicLobby({
    idempotencyKey: 'create-key-1',
    player: {
      displayName: 'Guest-Skate',
      guestSessionId: 'guest-1',
      role: ROLES.GUEST_USER
    },
    preferences: createPreferences()
  });

  assert.equal(guestCreated.result, 'assigned');
  assert.equal(guestCreated.assignment.lobbyId, 'PUBLIC-CREATE-1');
  assert.equal(guestCreated.assignment.stateSnapshot.participants.length, 1);
  assert.equal(repository.countLobbies(), 1);
  assert.equal(
    publisher.listPublishedEvents(createPublicLobbyStreamId({
      guestSessionId: 'guest-1',
      role: ROLES.GUEST_USER
    })).length,
    2
  );

  const replayed = createService.createPublicLobby({
    idempotencyKey: 'create-key-1',
    player: {
      displayName: 'Guest-Skate',
      guestSessionId: 'guest-1',
      role: ROLES.GUEST_USER
    },
    preferences: createPreferences()
  });
  assert.deepEqual(replayed, guestCreated);
  assert.equal(repository.countLobbies(), 1);

  assert.throws(
    () => {
      createService.createPublicLobby({
        idempotencyKey: 'create-key-1',
        player: {
          displayName: 'Guest-Skate',
          guestSessionId: 'guest-1',
          role: ROLES.GUEST_USER
        },
        preferences: createPreferences('us-east')
      });
    },
    (error) => {
      assertPublicLobbyError(error, PUBLIC_LOBBY_ERROR_CODES.DUPLICATE_REQUEST, 409);
      return true;
    }
  );

  clock.advanceByMilliseconds(31_000);
  const registeredCreated = createService.createPublicLobby({
    idempotencyKey: 'create-key-1',
    player: {
      accountId: 'account-1',
      displayName: 'account-1',
      role: ROLES.REGISTERED_USER
    },
    preferences: createPreferences()
  });
  assert.equal(registeredCreated.result, 'assigned');
  assert.equal(registeredCreated.assignment.lobbyId, 'PUBLIC-CREATE-2');
  assert.equal(repository.countLobbies(), 2);

  const staleKeyGuestCreated = createService.createPublicLobby({
    idempotencyKey: 'create-key-1',
    player: {
      displayName: 'Guest-Skate',
      guestSessionId: 'guest-1',
      role: ROLES.GUEST_USER
    },
    preferences: createPreferences()
  });
  assert.equal(staleKeyGuestCreated.assignment.lobbyId, 'PUBLIC-CREATE-3');
  assert.equal(repository.countLobbies(), 3);
});

test('public-lobby create service reports service-unavailable errors when lobby creation cannot complete', () => {
  const clock = createFakeClock('2026-03-15T18:00:00.000Z');
  const publisher = createPublicLobbyEventsPublisher();
  const player = {
    accountId: 'account-1',
    displayName: 'account-1',
    role: ROLES.REGISTERED_USER
  };

  const collisionService = createPublicLobbyCreateService({
    clock: {
      now: () => clock.now()
    },
    lobbyIdService: {
      generateUniqueLobbyId() {
        throw new Error('LOBBY_ID_COLLISION');
      }
    },
    lobbyRepository: createLobbyRepository(),
    publicLobbyEventsPublisher: publisher
  });

  assert.throws(
    () => {
      collisionService.createPublicLobby({
        player,
        preferences: createPreferences()
      });
    },
    (error) => {
      assertPublicLobbyError(error, PUBLIC_LOBBY_ERROR_CODES.SERVICE_UNAVAILABLE, 503);
      return true;
    }
  );

  const failedCreateService = createPublicLobbyCreateService({
    clock: {
      now: () => clock.now()
    },
    lobbyIdService: {
      generateUniqueLobbyId() {
        return 'PUBLIC-FAIL';
      }
    },
    lobbyRepository: {
      createLobby() {
        return null;
      },
      exists() {
        return false;
      }
    },
    publicLobbyEventsPublisher: publisher
  });

  assert.throws(
    () => {
      failedCreateService.createPublicLobby({
        player,
        preferences: createPreferences()
      });
    },
    (error) => {
      assertPublicLobbyError(error, PUBLIC_LOBBY_ERROR_CODES.SERVICE_UNAVAILABLE, 503);
      return true;
    }
  );
});

test('public-lobby create service falls back to the default clock when no override is supplied', () => {
  const publisher = createPublicLobbyEventsPublisher();
  const createService = createPublicLobbyCreateService({
    lobbyIdService: {
      generateUniqueLobbyId() {
        return 'PUBLIC-DEFAULT-CLOCK';
      }
    },
    lobbyRepository: createLobbyRepository(),
    publicLobbyEventsPublisher: publisher
  });

  const response = createService.createPublicLobby({
    player: {
      accountId: 'account-default-clock',
      displayName: 'account-default-clock',
      role: ROLES.REGISTERED_USER
    },
    preferences: createPreferences()
  });

  assert.equal(response.result, 'assigned');
  assert.equal(response.assignment.lobbyId, 'PUBLIC-DEFAULT-CLOCK');
});

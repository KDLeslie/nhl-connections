/* Purpose: Cover the remaining UC-17 private-lobby handler, guard, and service edge paths for 100% backend coverage. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createPrivateLobbyCloseHandler } from '../../src/api/lobbies/privateLobbyClose.js';
import { createPrivateLobbyJoinHandler } from '../../src/api/lobbies/privateLobbyJoin.js';
import { createPrivateLobbyAccessGuard } from '../../src/api/middleware/privateLobbyAccess.js';
import { GUEST_SESSION_STATUS } from '../../src/models/guest/guestSessionModel.js';
import { ROLES } from '../../src/security/roles.js';
import { createLobbyErrorCatalog } from '../../src/services/lobbyErrorCatalog.js';
import { createLobbyParticipantService } from '../../src/services/lobbyParticipantService.js';
import { createLobbyRepository } from '../../src/services/lobbyRepository.js';
import { createPrivateLobbyJoinService } from '../../src/services/privateLobbyJoinService.js';
import { createPrivateLobbyLifecycleService } from '../../src/services/privateLobbyLifecycleService.js';
import { createPrivateLobbyStateService } from '../../src/services/privateLobbyStateService.js';
import { INVITE_CREDENTIAL_STATUS, LOBBY_STATUS } from '../../src/types/lobby.js';
import { createFakeClock } from '../helpers/test-app.js';

function createPrivateLobbyRecord(overrides = {}) {
  return {
    allowLateJoin: false,
    createdAt: '2026-03-15T18:00:00.000Z',
    hostAccountId: 'account-host',
    hostParticipantId: 'participant-host',
    inviteCode: 'INVITE123',
    inviteCredentials: [
      {
        expiresAt: '2026-03-16T18:00:00.000Z',
        inviteCode: 'INVITE123',
        inviteLink: 'https://example.test/lobbies/join/INVITE123',
        lobbyId: 'LOBBY123',
        regeneratedAt: null,
        regeneratedByParticipantId: null,
        status: INVITE_CREDENTIAL_STATUS.ACTIVE
      }
    ],
    inviteExpiresAt: '2026-03-16T18:00:00.000Z',
    inviteLink: 'https://example.test/lobbies/join/INVITE123',
    lobbyId: 'LOBBY123',
    matchStartedAt: null,
    participants: [
      {
        accountId: 'account-host',
        joinedAt: '2026-03-15T18:00:00.000Z',
        participantId: 'participant-host',
        playerId: 'account:account-host',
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
    status: 'active',
    visibility: 'private',
    ...overrides
  };
}

test('private-lobby access guard covers registered, guest, fallback, and unauthorized branches', () => {
  const sessions = new Map([
    [
      'session-player',
      {
        accountId: 'account-player',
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
        accountId: 'account-revoked',
        role: ROLES.REGISTERED_USER,
        sessionId: 'session-revoked',
        status: 'revoked'
      }
    ]
  ]);
  const guestSessions = new Map([
    [
      'guest-alias-123',
      {
        guestSessionId: 'guest-alias-123',
        playerState: {
          displayAlias: 'Guest-Alias'
        },
        role: ROLES.GUEST_USER,
        status: GUEST_SESSION_STATUS.ACTIVE
      }
    ],
    [
      'guestabcdef',
      {
        guestSessionId: 'guestabcdef',
        role: ROLES.GUEST_USER,
        status: GUEST_SESSION_STATUS.ACTIVE
      }
    ]
  ]);
  const guard = createPrivateLobbyAccessGuard({
    authenticatedSessionModel: {
      findById(sessionId) {
        return sessions.get(sessionId) ?? null;
      }
    },
    guestSessionModel: {
      findById(guestSessionId) {
        return guestSessions.get(guestSessionId) ?? null;
      }
    },
    playerAccountModel: {
      findById(accountId) {
        if (accountId === 'account-player') {
          return {
            username: 'registered_player'
          };
        }

        return null;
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
  assert.equal(nextError.errorCode, 'UNAUTHORIZED');
  assert.equal(nextError.status, 401);

  guard.requireJoinAccess()(
    {
      headers: {
        'x-session-id': ' session-revoked '
      }
    },
    {},
    (error) => {
      nextError = error ?? null;
    }
  );
  assert.equal(nextError.errorCode, 'UNAUTHORIZED');
  assert.equal(nextError.status, 401);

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
  assert.equal(nextError.errorCode, 'FORBIDDEN');
  assert.equal(nextError.status, 403);


test('private-lobby access guard uses the default player-account model when none is provided', () => {
  const sessions = new Map([
    [
      'session-player-default',
      {
        accountId: 'account-player-default',
        role: ROLES.REGISTERED_USER,
        sessionId: 'session-player-default',
        status: 'active'
      }
    ]
  ]);
  const guard = createPrivateLobbyAccessGuard({
    authenticatedSessionModel: {
      findById(sessionId) {
        return sessions.get(sessionId) ?? null;
      }
    },
    guestSessionModel: {
      findById() {
        return null;
      }
    }
  });

  const request = {
    headers: {
      'x-session-id': 'session-player-default'
    }
  };

  let nextError = null;
  guard.requireJoinAccess()(request, {}, (error) => {
    nextError = error ?? null;
  });

  assert.equal(nextError, null);
  assert.equal(request.privateLobbyPlayer.accountId, 'account-player-default');
  assert.equal(request.privateLobbyPlayer.displayName, 'Registered player');
});
  const registeredRequest = {
    headers: {
      'x-session-id': ' session-player '
    }
  };
  guard.requireJoinAccess()(registeredRequest, {}, (error) => {
    nextError = error ?? null;
  });
  assert.equal(nextError, null);
  assert.deepEqual(registeredRequest.privateLobbyPlayer, {
    accountId: 'account-player',
    displayName: 'registered_player',
    playerId: 'account:account-player',
    role: ROLES.REGISTERED_USER,
    sessionId: 'session-player'
  });

  const guestRequest = {
    headers: {
      'x-guest-session-id': 'guest-alias-123',
      'x-player-role': 'guest_user'
    }
  };
  guard.requireJoinAccess()(guestRequest, {}, (error) => {
    nextError = error ?? null;
  });
  assert.equal(nextError, null);
  assert.equal(guestRequest.privateLobbyPlayer.displayName, 'Guest-Alias');

  const guestFallbackRequest = {
    headers: {
      'x-guest-session-id': 'guestabcdef',
      'x-player-role': 'guest_user'
    }
  };
  guard.requireJoinAccess()(guestFallbackRequest, {}, (error) => {
    nextError = error ?? null;
  });
  assert.equal(nextError, null);
  assert.equal(guestFallbackRequest.privateLobbyPlayer.displayName, 'Guest-abcdef');

  guard.requireJoinAccess()(
    {
      headers: {
        'x-guest-session-id': 'guest-alias-123'
      }
    },
    {},
    (error) => {
      nextError = error ?? null;
    }
  );
  assert.equal(nextError.errorCode, 'UNAUTHORIZED');
  assert.equal(nextError.status, 401);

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
  assert.equal(nextError.errorCode, 'UNAUTHORIZED');
  assert.equal(nextError.status, 401);
});

test('private-lobby close and join handlers forward service failures to next', () => {
  const closeFailure = new Error('close failure');
  const closeHandler = createPrivateLobbyCloseHandler({
    privateLobbyLifecycleService: {
      closeLobby() {
        throw closeFailure;
      }
    }
  });
  let nextError = null;

  closeHandler(
    {
      authenticatedSession: {
        accountId: 'account-host'
      },
      params: {
        lobbyId: 'LOBBY123'
      }
    },
    {},
    (error) => {
      nextError = error ?? null;
    }
  );
  assert.equal(nextError, closeFailure);

  const joinFailure = new Error('join failure');
  const joinHandler = createPrivateLobbyJoinHandler({
    privateLobbyJoinService: {
      joinLobby() {
        throw joinFailure;
      }
    }
  });

  joinHandler(
    {
      body: {
        inviteCode: 'INVITE123'
      },
      privateLobbyPlayer: {
        accountId: 'account-player',
        displayName: 'Player',
        playerId: 'account:account-player',
        role: 'registered_user'
      }
    },
    {},
    (error) => {
      nextError = error ?? null;
    }
  );
  assert.equal(nextError, joinFailure);
});

test('private-lobby participant service removes invited participants and publishes the removal event', () => {
  const clock = createFakeClock('2026-03-15T18:05:00.000Z');
  const errorCatalog = createLobbyErrorCatalog();
  const lobbyRepository = createLobbyRepository();
  const publishedEvents = [];
  lobbyRepository.seedLobby(
    createPrivateLobbyRecord({
      status: 'pending',
      participants: [
        ...createPrivateLobbyRecord().participants,
        {
          accountId: 'account-friend',
          joinedAt: '2026-03-15T18:01:00.000Z',
          participantId: 'participant-friend',
          playerId: 'account:account-friend',
          playerLabel: 'Friend',
          removedAt: null,
          role: 'invited'
        }
      ]
    })
  );
  const participantService = createLobbyParticipantService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    lobbyEventsPublisher: {
      publish(event) {
        publishedEvents.push(event);
      }
    },
    lobbyRepository
  });

  const updatedLobby = participantService.removeParticipant({
    lobbyId: 'LOBBY123',
    participantId: 'participant-friend',
    sessionAccountId: 'account-host'
  });

  assert.equal(
    updatedLobby.participants.find((participant) => participant.participantId === 'participant-friend')
      ?.removedAt,
    '2026-03-15T18:05:00.000Z'
  );
  assert.deepEqual(publishedEvents, [
    {
      eventType: 'lobby.participant_removed',
      lobbyId: 'LOBBY123',
      payload: {
        lobbyId: 'LOBBY123',
        participantId: 'participant-friend',
        removedAt: '2026-03-15T18:05:00.000Z'
      }
    }
  ]);
});

test('private-lobby join service covers invite validation, repeat joins, late joins, full lobbies, and guest joins', () => {
  const errorCatalog = createLobbyErrorCatalog();
  const clock = createFakeClock('2026-03-15T18:00:00.000Z');

  const invalidInviteService = createPrivateLobbyJoinService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    inviteCodeService: {
      isExpired() {
        return false;
      }
    },
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyRepository: {
      findInviteCredential() {
        return null;
      },
      getLobby() {
        return null;
      }
    }
  });
  assert.throws(
    () => {
      invalidInviteService.joinLobby({
        inviteCode: 123,
        player: {
          accountId: 'account-player',
          displayName: 'Player',
          role: 'registered_user'
        }
      });
    },
    {
      errorCode: 'INVALID_INVITE_CODE'
    }
  );
  assert.throws(
    () => {
      invalidInviteService.joinLobby({
        inviteCode: '   ',
        player: {
          accountId: 'account-player',
          displayName: 'Player',
          role: 'registered_user'
        }
      });
    },
    {
      errorCode: 'INVALID_INVITE_CODE'
    }
  );

  const missingInviteService = createPrivateLobbyJoinService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    inviteCodeService: {
      isExpired() {
        return false;
      }
    },
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyRepository: {
      findInviteCredential() {
        return null;
      },
      getLobby() {
        return null;
      }
    }
  });
  assert.throws(
    () => {
      missingInviteService.joinLobby({
        inviteCode: 'INVITE404',
        player: {
          accountId: 'account-player',
          displayName: 'Player',
          role: 'registered_user'
        }
      });
    },
    {
      errorCode: 'INVITE_NOT_FOUND'
    }
  );

  const missingLobbyService = createPrivateLobbyJoinService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    inviteCodeService: {
      isExpired() {
        return false;
      }
    },
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyRepository: {
      findInviteCredential() {
        return {
          inviteCode: 'INVITE123',
          lobbyId: 'MISSING',
          status: INVITE_CREDENTIAL_STATUS.ACTIVE
        };
      },
      getLobby() {
        return null;
      }
    }
  });
  assert.throws(
    () => {
      missingLobbyService.joinLobby({
        inviteCode: 'INVITE123',
        player: {
          accountId: 'account-player',
          displayName: 'Player',
          role: 'registered_user'
        }
      });
    },
    {
      errorCode: 'LOBBY_NOT_FOUND'
    }
  );

  const invalidatedRepository = createLobbyRepository();
  invalidatedRepository.seedLobby(
    createPrivateLobbyRecord({
      inviteCredentials: [
        {
          expiresAt: '2026-03-16T18:00:00.000Z',
          inviteCode: 'INVITE123',
          inviteLink: 'https://example.test/lobbies/join/INVITE123',
          lobbyId: 'LOBBY123',
          regeneratedAt: '2026-03-15T18:01:00.000Z',
          regeneratedByParticipantId: 'participant-host',
          status: INVITE_CREDENTIAL_STATUS.INVALIDATED
        }
      ]
    })
  );
  const invalidatedInviteService = createPrivateLobbyJoinService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    inviteCodeService: {
      isExpired() {
        return false;
      }
    },
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyRepository: invalidatedRepository
  });
  assert.throws(
    () => {
      invalidatedInviteService.joinLobby({
        inviteCode: 'INVITE123',
        player: {
          guestSessionId: 'guest-join',
          displayName: 'Guest Join',
          role: 'guest_user'
        }
      });
    },
    {
      errorCode: 'INVITE_EXPIRED',
      message: 'This invite code is no longer valid. Ask the host for the latest invite link.'
    }
  );

  const expiredInviteRepository = createLobbyRepository();
  expiredInviteRepository.seedLobby(createPrivateLobbyRecord());
  const expiredInviteService = createPrivateLobbyJoinService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    inviteCodeService: {
      isExpired() {
        return true;
      }
    },
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyRepository: expiredInviteRepository
  });
  assert.throws(
    () => {
      expiredInviteService.joinLobby({
        inviteCode: 'INVITE123',
        player: {
          guestSessionId: 'guest-expired',
          displayName: 'Guest Expired',
          role: 'guest_user'
        }
      });
    },
    {
      errorCode: 'INVITE_EXPIRED'
    }
  );

  const repeatJoinRepository = createLobbyRepository();
  repeatJoinRepository.seedLobby(
    createPrivateLobbyRecord({
      participants: [
        ...createPrivateLobbyRecord().participants,
        {
          accountId: 'account-repeat',
          joinedAt: '2026-03-15T18:01:00.000Z',
          participantId: 'participant-repeat',
          playerId: null,
          playerLabel: 'Repeat Player',
          removedAt: null,
          role: 'invited'
        }
      ]
    })
  );
  const repeatJoinService = createPrivateLobbyJoinService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    inviteCodeService: {
      isExpired() {
        return false;
      }
    },
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyRepository: repeatJoinRepository
  });
  assert.deepEqual(
    repeatJoinService.joinLobby({
      inviteCode: 'invite123',
      player: {
        accountId: 'account-repeat',
        displayName: 'Repeat Player',
        role: 'registered_user'
      }
    }),
    {
      lobby: repeatJoinRepository.getLobby('LOBBY123'),
      participantId: 'participant-repeat'
    }
  );

  const lateJoinRepository = createLobbyRepository();
  lateJoinRepository.seedLobby(
    createPrivateLobbyRecord({
      matchStartedAt: '2026-03-15T18:02:00.000Z'
    })
  );
  const lateJoinService = createPrivateLobbyJoinService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    inviteCodeService: {
      isExpired() {
        return false;
      }
    },
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyRepository: lateJoinRepository
  });
  assert.throws(
    () => {
      lateJoinService.joinLobby({
        inviteCode: 'INVITE123',
        player: {
          guestSessionId: 'guest-late',
          displayName: 'Guest Late',
          role: 'guest_user'
        }
      });
    },
    {
      errorCode: 'LATE_JOIN_DENIED'
    }
  );

  const fullLobbyRepository = createLobbyRepository();
  fullLobbyRepository.seedLobby(
    createPrivateLobbyRecord({
      settings: {
        maxPlayers: 1,
        powerupSlotsPerPlayer: 2,
      turnTimerSeconds: 45
      }
    })
  );
  const fullLobbyService = createPrivateLobbyJoinService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    inviteCodeService: {
      isExpired() {
        return false;
      }
    },
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyRepository: fullLobbyRepository
  });
  assert.throws(
    () => {
      fullLobbyService.joinLobby({
        inviteCode: 'INVITE123',
        player: {
          guestSessionId: 'guest-full',
          displayName: 'Guest Full',
          role: 'guest_user'
        }
      });
    },
    {
      errorCode: 'LOBBY_FULL'
    }
  );

  const guestJoinRepository = createLobbyRepository();
  guestJoinRepository.seedLobby(createPrivateLobbyRecord());
  const guestJoinService = createPrivateLobbyJoinService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    inviteCodeService: {
      isExpired() {
        return false;
      }
    },
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyRepository: guestJoinRepository
  });
  const guestJoinResult = guestJoinService.joinLobby({
    inviteCode: ' invite123 ',
    player: {
      displayName: 'Guest Join',
      guestSessionId: 'guest-join-123',
      role: 'guest_user'
    }
  });

  assert.match(guestJoinResult.participantId, /^participant-LOBBY123-/);
  assert.equal(
    guestJoinResult.lobby.participants.find(
      (participant) => participant.participantId === guestJoinResult.participantId
    )?.playerId,
    'guest:guest-join-123'
  );

  const registeredJoinRepository = createLobbyRepository();
  registeredJoinRepository.seedLobby(createPrivateLobbyRecord());
  const registeredJoinService = createPrivateLobbyJoinService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    inviteCodeService: {
      isExpired() {
        return false;
      }
    },
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyRepository: registeredJoinRepository
  });
  const registeredJoinResult = registeredJoinService.joinLobby({
    inviteCode: 'INVITE123',
    player: {
      accountId: 'account-joiner',
      displayName: 'Registered Joiner',
      role: 'registered_user'
    }
  });
  assert.equal(
    registeredJoinResult.lobby.participants.find(
      (participant) => participant.participantId === registeredJoinResult.participantId
    )?.accountId,
    'account-joiner'
  );

  const defaultClockRepository = createLobbyRepository();
  defaultClockRepository.seedLobby(createPrivateLobbyRecord());
  const defaultClockJoinService = createPrivateLobbyJoinService({
    errorCatalog,
    inviteCodeService: {
      isExpired() {
        return false;
      }
    },
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyRepository: defaultClockRepository
  });
  const defaultClockJoinResult = defaultClockJoinService.joinLobby({
    inviteCode: 'INVITE123',
    player: {
      displayName: 'Guest Default Clock',
      guestSessionId: 'guest-default-clock',
      role: 'guest_user'
    }
  });
  assert.match(
    defaultClockJoinResult.lobby.participants.find(
      (participant) => participant.participantId === defaultClockJoinResult.participantId
    )?.joinedAt ?? '',
    /^\d{4}-\d{2}-\d{2}T/
  );
});

test('private-lobby lifecycle service covers close, host removal, participant self-leave, and forbidden leave branches', () => {
  const errorCatalog = createLobbyErrorCatalog();
  const clock = createFakeClock('2026-03-15T18:10:00.000Z');
  const lobbyRepository = createLobbyRepository();
  const publishedEvents = [];
  lobbyRepository.seedLobby(
    createPrivateLobbyRecord({
      participants: [
        ...createPrivateLobbyRecord().participants,
        {
          accountId: 'account-friend',
          joinedAt: '2026-03-15T18:01:00.000Z',
          participantId: 'participant-friend',
          playerId: 'account:account-friend',
          playerLabel: 'Friend',
          removedAt: null,
          role: 'invited'
        },
        {
          accountId: null,
          joinedAt: '2026-03-15T18:02:00.000Z',
          participantId: 'participant-guest',
          playerId: 'guest:guest-self',
          playerLabel: 'Guest Self',
          removedAt: null,
          role: 'invited'
        }
      ]
    })
  );
  const lifecycleService = createPrivateLobbyLifecycleService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyEventsPublisher: {
      publish(event) {
        publishedEvents.push(event);
      }
    },
    lobbyRepository
  });

  assert.throws(
    () => {
      lifecycleService.closeLobby({
        lobbyId: 'MISSING',
        sessionAccountId: 'account-host'
      });
    },
    {
      errorCode: 'LOBBY_NOT_FOUND'
    }
  );
  assert.throws(
    () => {
      lifecycleService.closeLobby({
        lobbyId: 'LOBBY123',
        sessionAccountId: 'account-other'
      });
    },
    {
      errorCode: 'LOBBY_CLOSE_FORBIDDEN'
    }
  );

  lifecycleService.leaveLobby({
    lobbyId: 'LOBBY123',
    participantId: 'participant-friend',
    player: {
      accountId: 'account-host',
      role: 'registered_user'
    }
  });
  assert.equal(
    lobbyRepository.getLobby('LOBBY123').participants.find(
      (participant) => participant.participantId === 'participant-friend'
    )?.removedAt,
    '2026-03-15T18:10:00.000Z'
  );

  clock.advanceByMilliseconds(1000);
  lifecycleService.leaveLobby({
    lobbyId: 'LOBBY123',
    participantId: 'participant-guest',
    player: {
      guestSessionId: 'guest-self',
      role: 'guest_user'
    }
  });
  assert.equal(
    lobbyRepository.getLobby('LOBBY123').participants.find(
      (participant) => participant.participantId === 'participant-guest'
    )?.removedAt,
    '2026-03-15T18:10:01.000Z'
  );

  assert.throws(
    () => {
      lifecycleService.leaveLobby({
        lobbyId: 'LOBBY123',
        participantId: 'participant-host',
        player: {
          accountId: 'account-host',
          role: 'registered_user'
        }
      });
    },
    {
      errorCode: 'PARTICIPANT_REMOVAL_FORBIDDEN',
      message: 'Use the host stop-hosting action instead of leaving the lobby as host.'
    }
  );

  assert.throws(
    () => {
      lifecycleService.leaveLobby({
        lobbyId: 'LOBBY123',
        participantId: 'participant-friend',
        player: {
          accountId: 'account-other',
          role: 'registered_user'
        }
      });
    },
    {
      errorCode: 'PARTICIPANT_NOT_FOUND'
    }
  );

  const forbiddenRepository = createLobbyRepository();
  forbiddenRepository.seedLobby(
    createPrivateLobbyRecord({
      participants: [
        ...createPrivateLobbyRecord().participants,
        {
          accountId: 'account-forbidden',
          joinedAt: '2026-03-15T18:03:00.000Z',
          participantId: 'participant-forbidden',
          playerId: 'account:account-forbidden',
          playerLabel: 'Forbidden Friend',
          removedAt: null,
          role: 'invited'
        }
      ]
    })
  );
  const forbiddenService = createPrivateLobbyLifecycleService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyEventsPublisher: {
      publish() {}
    },
    lobbyRepository: forbiddenRepository
  });
  assert.throws(
    () => {
      forbiddenService.leaveLobby({
        lobbyId: 'LOBBY123',
        participantId: 'participant-forbidden',
        player: {
          accountId: 'account-other',
          role: 'registered_user'
        }
      });
    },
    {
      errorCode: 'LOBBY_FORBIDDEN'
    }
  );

  clock.advanceByMilliseconds(1000);
  lifecycleService.closeLobby({
    lobbyId: 'LOBBY123',
    sessionAccountId: 'account-host'
  });
  assert.equal(lobbyRepository.getLobby('LOBBY123').status, LOBBY_STATUS.EXPIRED);
  assert.deepEqual(publishedEvents, [
    {
      eventType: 'lobby.participant_removed',
      lobbyId: 'LOBBY123',
      payload: {
        lobbyId: 'LOBBY123',
        participantId: 'participant-friend',
        removedAt: '2026-03-15T18:10:00.000Z'
      }
    },
    {
      eventType: 'lobby.participant_removed',
      lobbyId: 'LOBBY123',
      payload: {
        lobbyId: 'LOBBY123',
        participantId: 'participant-guest',
        removedAt: '2026-03-15T18:10:01.000Z'
      }
    },
    {
      eventType: 'lobby.closed',
      lobbyId: 'LOBBY123',
      payload: {
        closedAt: '2026-03-15T18:10:02.000Z',
        lobbyId: 'LOBBY123'
      }
    }
  ]);
});

test('private-lobby state service validates participant ids, authorization, and account fallback matches', () => {
  const errorCatalog = createLobbyErrorCatalog();
  const lobbyRepository = createLobbyRepository();
  lobbyRepository.seedLobby(
    createPrivateLobbyRecord({
      participants: [
        {
          accountId: 'account-host',
          joinedAt: '2026-03-15T18:00:00.000Z',
          participantId: 'participant-host',
          playerId: null,
          playerLabel: 'Host',
          removedAt: null,
          role: 'host'
        },
        {
          accountId: null,
          joinedAt: '2026-03-15T18:01:00.000Z',
          participantId: 'participant-guest',
          playerId: 'guest:guest-view',
          playerLabel: 'Guest View',
          removedAt: null,
          role: 'invited'
        }
      ]
    })
  );
  const stateService = createPrivateLobbyStateService({
    errorCatalog,
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyRepository
  });

  assert.throws(
    () => {
      stateService.getLobbyState({
        lobbyId: 'LOBBY123',
        participantId: undefined,
        player: {
          accountId: 'account-host',
          role: 'registered_user'
        }
      });
    },
    {
      errorCode: 'INVALID_PARTICIPANT_ID'
    }
  );
  assert.throws(
    () => {
      stateService.getLobbyState({
        lobbyId: 'LOBBY123',
        participantId: '   ',
        player: {
          accountId: 'account-host',
          role: 'registered_user'
        }
      });
    },
    {
      errorCode: 'INVALID_PARTICIPANT_ID'
    }
  );
  assert.throws(
    () => {
      stateService.getLobbyState({
        lobbyId: 'MISSING',
        participantId: 'participant-host',
        player: {
          accountId: 'account-host',
          role: 'registered_user'
        }
      });
    },
    {
      errorCode: 'LOBBY_NOT_FOUND'
    }
  );
  assert.throws(
    () => {
      stateService.getLobbyState({
        lobbyId: 'LOBBY123',
        participantId: 'participant-host',
        player: {
          accountId: 'account-other',
          role: 'registered_user'
        }
      });
    },
    {
      errorCode: 'LOBBY_NOT_FOUND'
    }
  );

  const lobbyState = stateService.getLobbyState({
    lobbyId: 'LOBBY123',
    participantId: ' participant-host ',
    player: {
      accountId: 'account-host',
      role: 'registered_user'
    }
  });
  assert.equal(lobbyState.lobbyId, 'LOBBY123');

  const guestLobbyState = stateService.getLobbyState({
    lobbyId: 'LOBBY123',
    participantId: 'participant-guest',
    player: {
      guestSessionId: 'guest-view',
      role: 'guest_user'
    }
  });
  assert.equal(guestLobbyState.lobbyId, 'LOBBY123');
});

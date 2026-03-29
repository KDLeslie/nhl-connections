/* Purpose: Cover private-lobby powerup loadout service and handler edge branches for full UC-17/UC-12 coverage closure. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createPrivateLobbyPowerupLoadoutHandler } from '../../src/api/lobbies/privateLobbyPowerupLoadout.js';
import { LOBBY_LIMITS } from '../../src/config/lobby.js';
import { createLobbyErrorCatalog } from '../../src/services/lobbyErrorCatalog.js';
import { createLobbyRepository } from '../../src/services/lobbyRepository.js';
import { createPrivateLobbyPowerupLoadoutService } from '../../src/services/privateLobbyPowerupLoadoutService.js';

function seedPrivateLobby(repository, { lobbyId, matchStartedAt = null, participants, settings }) {
  repository.seedLobby({
    allowLateJoin: false,
    connectedAt: '2026-03-26T19:00:00.000Z',
    createdAt: '2026-03-26T18:40:00.000Z',
    graceWindowExpiresAt: null,
    graceWindowStartedAt: null,
    hostAccountId: 'account-host',
    hostParticipantId: 'participant-host',
    inviteCode: `${lobbyId}-INVITE`,
    inviteCredentials: [],
    inviteExpiresAt: '2026-03-27T18:40:00.000Z',
    inviteLink: `/lobbies/join/${lobbyId}-INVITE`,
    lobbyId,
    matchStartedAt,
    participants,
    settings,
    status: 'active',
    visibility: 'private'
  });
}

test('private lobby powerup loadout service covers get/save success and validation errors', () => {
  const lobbyRepository = createLobbyRepository();
  seedPrivateLobby(lobbyRepository, {
    lobbyId: 'LOBBY-POWERUP',
    participants: [
      {
        accountId: 'account-host',
        joinedAt: '2026-03-26T18:40:00.000Z',
        participantId: 'participant-host',
        playerId: 'account:account-host',
        playerLabel: 'Host',
        removedAt: null,
        role: 'host'
      },
      {
        accountId: null,
        joinedAt: '2026-03-26T18:42:00.000Z',
        participantId: 'participant-guest',
        playerId: 'guest:guest-joiner',
        playerLabel: 'Guest',
        removedAt: null,
        role: 'invited'
      }
    ],
    settings: {
      maxPlayers: 4,
      powerupSlotsPerPlayer: 3,
      turnTimerSeconds: 45
    }
  });
  const service = createPrivateLobbyPowerupLoadoutService({
    errorCatalog: createLobbyErrorCatalog(),
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyRepository
  });

  const hostLoadout = service.getLoadout({
    lobbyId: 'LOBBY-POWERUP',
    player: {
      accountId: 'account-host',
      role: 'registered_user'
    }
  });
  assert.equal(hostLoadout.selectionLimit, 3);
  assert.equal(hostLoadout.setupWindowState, 'open');
  assert.equal(hostLoadout.powerupOptions.length > 0, true);
  assert.deepEqual(hostLoadout.selectedPowerupIds, []);

  const saved = service.saveLoadout({
    lobbyId: 'LOBBY-POWERUP',
    player: {
      guestSessionId: 'guest-joiner',
      role: 'guest_user'
    },
    selectedPowerupIds: [' skip ', 'skip', '', 'add_time']
  });
  assert.equal(saved.saveStatus, 'confirmed');
  assert.deepEqual(saved.selectedPowerupIds, ['skip', 'skip', 'add_time']);

  const guestLoadout = service.getLoadout({
    lobbyId: 'LOBBY-POWERUP',
    player: {
      guestSessionId: 'guest-joiner',
      role: 'guest_user'
    }
  });
  assert.deepEqual(guestLoadout.selectedPowerupIds, ['skip', 'skip', 'add_time']);

  assert.throws(
    () => {
      service.saveLoadout({
        lobbyId: 'LOBBY-POWERUP',
        player: {
          accountId: 'account-host',
          role: 'registered_user'
        },
        selectedPowerupIds: 'skip'
      });
    },
    (error) => error?.errorCode === 'INVALID_SETTINGS'
  );

  assert.throws(
    () => {
      service.saveLoadout({
        lobbyId: 'LOBBY-POWERUP',
        player: {
          accountId: 'account-host',
          role: 'registered_user'
        },
        selectedPowerupIds: ['skip', 'add_time', 'block', 'list_teams']
      });
    },
    (error) => error?.errorCode === 'INVALID_SETTINGS'
  );

  assert.throws(
    () => {
      service.saveLoadout({
        lobbyId: 'LOBBY-POWERUP',
        player: {
          accountId: 'account-host',
          role: 'registered_user'
        },
        selectedPowerupIds: ['skip', 'unsupported', 'unsupported']
      });
    },
    (error) => error?.errorCode === 'INVALID_SETTINGS'
  );
});

test('private lobby powerup loadout service covers not-found, account fallback identity matching, locked state, and default selection limits', () => {
  const lobbyRepository = createLobbyRepository();
  const errorCatalog = createLobbyErrorCatalog();
  const service = createPrivateLobbyPowerupLoadoutService({
    errorCatalog,
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyRepository
  });

  assert.throws(
    () => {
      service.getLoadout({
        lobbyId: 'MISSING-LOBBY',
        player: {
          accountId: 'account-any',
          role: 'registered_user'
        }
      });
    },
    (error) => error?.errorCode === 'LOBBY_NOT_FOUND'
  );

  seedPrivateLobby(lobbyRepository, {
    lobbyId: 'LOBBY-FALLBACK-IDENTITY',
    participants: [
      {
        accountId: 'account-fallback',
        joinedAt: '2026-03-26T18:40:00.000Z',
        participantId: 'participant-fallback',
        playerId: null,
        playerLabel: 'Fallback',
        removedAt: null,
        role: 'host'
      }
    ],
    settings: {
      maxPlayers: 4,
      powerupSlotsPerPlayer: 999,
      turnTimerSeconds: 45
    }
  });

  const fallbackIdentityLoadout = service.getLoadout({
    lobbyId: 'LOBBY-FALLBACK-IDENTITY',
    player: {
      accountId: 'account-fallback',
      role: 'registered_user'
    }
  });
  assert.equal(
    fallbackIdentityLoadout.selectionLimit,
    LOBBY_LIMITS.powerupSlotsPerPlayer.default
  );

  assert.throws(
    () => {
      service.getLoadout({
        lobbyId: 'LOBBY-FALLBACK-IDENTITY',
        player: {
          accountId: 'account-not-participant',
          role: 'registered_user'
        }
      });
    },
    (error) => error?.errorCode === 'LOBBY_NOT_FOUND'
  );

  seedPrivateLobby(lobbyRepository, {
    lobbyId: 'LOBBY-LOCKED-LOADOUT',
    matchStartedAt: '2026-03-26T19:10:00.000Z',
    participants: [
      {
        accountId: 'account-host',
        joinedAt: '2026-03-26T18:40:00.000Z',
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
    }
  });

  const lockedLoadout = service.getLoadout({
    lobbyId: 'LOBBY-LOCKED-LOADOUT',
    player: {
      accountId: 'account-host',
      role: 'registered_user'
    }
  });
  assert.equal(lockedLoadout.setupWindowState, 'locked');

  assert.throws(
    () => {
      service.saveLoadout({
        lobbyId: 'LOBBY-LOCKED-LOADOUT',
        player: {
          accountId: 'account-host',
          role: 'registered_user'
        },
        selectedPowerupIds: ['skip']
      });
    },
    (error) => error?.errorCode === 'LOBBY_NOT_READY'
  );
});

test('private lobby powerup loadout handler forwards service errors for get and put operations', () => {
  const expectedGetError = new Error('get failed');
  const expectedPutError = new Error('put failed');
  const handler = createPrivateLobbyPowerupLoadoutHandler({
    privateLobbyPowerupLoadoutService: {
      getLoadout() {
        throw expectedGetError;
      },
      saveLoadout() {
        throw expectedPutError;
      }
    }
  });
  let forwardedGetError = null;
  let forwardedPutError = null;

  handler.get(
    {
      params: {
        lobbyId: 'LOBBY-HANDLER'
      },
      privateLobbyPlayer: {
        accountId: 'account-1',
        role: 'registered_user'
      }
    },
    {
      json() {
        return this;
      },
      status() {
        return this;
      }
    },
    (error) => {
      forwardedGetError = error;
    }
  );

  handler.put(
    {
      body: {
        selectedPowerupIds: ['skip']
      },
      params: {
        lobbyId: 'LOBBY-HANDLER'
      },
      privateLobbyPlayer: {
        accountId: 'account-1',
        role: 'registered_user'
      }
    },
    {
      json() {
        return this;
      },
      status() {
        return this;
      }
    },
    (error) => {
      forwardedPutError = error;
    }
  );

  assert.equal(forwardedGetError, expectedGetError);
  assert.equal(forwardedPutError, expectedPutError);
});

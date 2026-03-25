/* Purpose: Verify private-lobby rematch reset and host-transfer behavior after completed matches. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createLobbyErrorCatalog } from '../../src/services/lobbyErrorCatalog.js';
import { createLobbyRepository } from '../../src/services/lobbyRepository.js';
import { createPrivateLobbyRematchService } from '../../src/services/privateLobbyRematchService.js';

function seedPrivateLobby(repository, { hostRemovedAt = null } = {}) {
  repository.seedLobby({
    connectedAt: '2026-03-24T19:00:00.000Z',
    createdAt: '2026-03-24T18:45:00.000Z',
    graceWindowExpiresAt: null,
    graceWindowStartedAt: null,
    hostAccountId: 'account-host',
    hostParticipantId: 'participant-host',
    inviteCode: 'INV-REMATCH',
    inviteCredentials: [
      {
        expiresAt: '2026-03-25T18:45:00.000Z',
        inviteCode: 'INV-REMATCH',
        inviteLink: '/lobbies/join/INV-REMATCH',
        lobbyId: 'LOBBY-REMATCH',
        regeneratedAt: null,
        regeneratedByParticipantId: null,
        status: 'active'
      }
    ],
    inviteExpiresAt: '2026-03-25T18:45:00.000Z',
    inviteLink: '/lobbies/join/INV-REMATCH',
    lobbyId: 'LOBBY-REMATCH',
    matchStartedAt: '2026-03-24T19:01:00.000Z',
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
      {
        accountId: 'account-challenger',
        canInvite: false,
        joinedAt: '2026-03-24T18:46:00.000Z',
        participantId: 'participant-2',
        playerId: 'account:account-challenger',
        playerLabel: 'Challenger',
        removedAt: null,
        role: 'invited'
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
  });
}

test('rematch request resets matchStartedAt and transfers host when original host has left', () => {
  const lobbyRepository = createLobbyRepository();
  seedPrivateLobby(lobbyRepository, {
    hostRemovedAt: '2026-03-24T20:00:00.000Z'
  });
  const service = createPrivateLobbyRematchService({
    errorCatalog: createLobbyErrorCatalog(),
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

  const result = service.requestRematch({
    lobbyId: 'LOBBY-REMATCH',
    player: {
      accountId: 'account-challenger',
      displayName: 'Challenger',
      role: 'registered_user'
    }
  });

  assert.equal(result.ownerTransferred, true);
  assert.equal(result.lobby.hostParticipantId, 'participant-2');
  assert.equal(result.lobby.hostAccountId, 'account-challenger');
  assert.equal(result.lobby.matchStartedAt, null);
  assert.equal(
    result.lobby.participants.find((participant) => participant.participantId === 'participant-2')?.role,
    'host'
  );
});

test('rematch request keeps existing host when the owner is still active', () => {
  const lobbyRepository = createLobbyRepository();
  seedPrivateLobby(lobbyRepository);
  const service = createPrivateLobbyRematchService({
    errorCatalog: createLobbyErrorCatalog(),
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

  const result = service.requestRematch({
    lobbyId: 'LOBBY-REMATCH',
    player: {
      accountId: 'account-challenger',
      displayName: 'Challenger',
      role: 'registered_user'
    }
  });

  assert.equal(result.ownerTransferred, false);
  assert.equal(result.lobby.hostParticipantId, 'participant-host');
  assert.equal(result.lobby.matchStartedAt, null);
});

test('rematch request rejects attempts before the active match is completed', () => {
  const lobbyRepository = createLobbyRepository();
  seedPrivateLobby(lobbyRepository);
  const service = createPrivateLobbyRematchService({
    errorCatalog: createLobbyErrorCatalog(),
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyRepository,
    matchRuntimeService: {
      getMatch() {
        return {
          status: 'active'
        };
      }
    }
  });

  assert.throws(
    () => {
      service.requestRematch({
        lobbyId: 'LOBBY-REMATCH',
        player: {
          accountId: 'account-challenger',
          displayName: 'Challenger',
          role: 'registered_user'
        }
      });
    },
    (error) => error?.errorCode === 'LOBBY_NOT_READY'
  );
});

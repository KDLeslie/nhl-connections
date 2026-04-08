/* Purpose: Ensure private-lobby start resets stale timeout/timer state before creating a new runtime match. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createLobbyErrorCatalog } from '../../src/services/lobbyErrorCatalog.js';
import { createLobbyRepository } from '../../src/services/lobbyRepository.js';
import { createPrivateLobbyStartService } from '../../src/services/privateLobbyStartService.js';

function seedLobby(lobbyRepository) {
  lobbyRepository.seedLobby({
    connectedAt: '2026-03-24T19:00:00.000Z',
    createdAt: '2026-03-24T18:45:00.000Z',
    graceWindowExpiresAt: null,
    graceWindowStartedAt: null,
    hostAccountId: 'account-host',
    hostParticipantId: 'participant-host',
    inviteCode: 'INV-RESET',
    inviteCredentials: [],
    inviteExpiresAt: '2026-03-25T18:45:00.000Z',
    inviteLink: '/lobbies/join/INV-RESET',
    lobbyId: 'LOBBY-RESET',
    matchStartedAt: null,
    participants: [
      {
        accountId: 'account-host',
        canInvite: true,
        joinedAt: '2026-03-24T18:45:00.000Z',
        participantId: 'participant-host',
        playerId: 'account:account-host',
        playerLabel: 'Host',
        removedAt: null,
        role: 'host'
      },
      {
        accountId: 'account-2',
        canInvite: false,
        joinedAt: '2026-03-24T18:46:00.000Z',
        participantId: 'participant-2',
        playerId: 'account:account-2',
        playerLabel: 'Guest',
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

test('startMatch clears stale timeout and timer state before creating a new runtime match', () => {
  const lobbyRepository = createLobbyRepository();
  seedLobby(lobbyRepository);
  const clearCalls = [];
  let createMatchCalls = 0;
  const service = createPrivateLobbyStartService({
    clock: {
      now() {
        return new Date('2026-03-24T20:00:00.000Z');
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
      createMatch() {
        createMatchCalls += 1;
        return {
          matchId: 'LOBBY-RESET',
          status: 'active',
          turnId: 'turn-1'
        };
      },
      getMatch() {
        return {
          matchId: 'LOBBY-RESET',
          status: 'completed',
          turnId: 'turn-4'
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
    },
    usedPlayerReservationStore: {
      clearMatchReservations({ matchId }) {
        clearCalls.push(`used-players:${matchId}`);
        return 0;
      }
    }
  });

  const startedLobby = service.startMatch({
    lobbyId: 'LOBBY-RESET',
    sessionAccountId: 'account-host'
  });

  assert.equal(startedLobby.matchStartedAt, '2026-03-24T20:00:00.000Z');
  assert.deepEqual(clearCalls, [
    'timer:LOBBY-RESET',
    'timeout:LOBBY-RESET',
    'used-players:LOBBY-RESET'
  ]);
  assert.equal(createMatchCalls, 1);
});

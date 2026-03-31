/* Purpose: Cover ranked matchmaking match service lobby creation and recovery branches. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createPublicLobbyParticipant, createPublicLobbyRecord } from '../../src/models/publicLobby.js';
import { createLobbyRepository } from '../../src/services/lobbyRepository.js';
import {
  createRankedMatchmakingMatchService
} from '../../src/services/matchmaking/rankedMatchmakingMatchService.js';

function createClock() {
  return {
    now() {
      return new Date('2026-03-24T00:00:00.000Z');
    }
  };
}

test('ranked matchmaking match service creates and updates public lobbies', () => {
  const clock = createClock();
  const lobbyRepository = createLobbyRepository();
  const joinCalls = [];
  const joinAttemptService = {
    synchronizePublicLobbyLifecycle(payload) {
      joinCalls.push(payload);
    }
  };
  const service = createRankedMatchmakingMatchService({
    clock,
    joinAttemptService,
    lobbyRepository
  });

  assert.equal(
    service.ensureMatch({ matchId: '', playerIds: ['account:alpha'] }),
    null
  );
  assert.equal(
    service.ensureMatch({ matchId: 'match-empty', playerIds: [] }),
    null
  );

  const created = service.ensureMatch({
    matchId: 'match-1',
    playerIds: [null, 'account:alpha']
  });
  assert.equal(created.lobbyId, 'match-1');
  assert.equal(Boolean(created.participantIdByPlayerId['account:alpha']), true);

  const createdLobby = lobbyRepository.getLobby('match-1');
  assert.equal(createdLobby.participants.length, 2);
  assert.equal(
    createdLobby.participants.some((participant) => participant.displayName === 'Player'),
    true
  );
  assert.equal(
    createdLobby.participants.some((participant) => participant.displayName === 'alpha'),
    true
  );
  assert.equal(joinCalls.length, 1);

  const seededLobby = createPublicLobbyRecord({
    createdAt: '2026-03-24T00:00:00.000Z',
    lobbyId: 'match-2',
    participants: [
      createPublicLobbyParticipant({
        displayName: 'alpha',
        joinedAt: '2026-03-24T00:00:00.000Z',
        participantId: 'participant-a',
        playerId: 'account:alpha',
        ready: false
      }),
      createPublicLobbyParticipant({
        displayName: 'missing-id',
        joinedAt: '2026-03-24T00:00:00.000Z',
        participantId: 'participant-missing',
        playerId: null,
        ready: false
      })
    ]
  });
  lobbyRepository.createLobby(seededLobby);

  const updated = service.ensureMatch({
    matchId: 'match-2',
    playerIds: ['account:alpha', 'account:beta']
  });
  assert.equal(updated.lobbyId, 'match-2');

  const updatedLobby = lobbyRepository.getLobby('match-2');
  assert.equal(updatedLobby.participants.length, 3);
  assert.equal(updatedLobby.currentPlayers, 3);

  const repeated = service.ensureMatch({
    matchId: 'match-2',
    playerIds: ['account:alpha', 'account:beta']
  });
  assert.equal(repeated.lobbyId, 'match-2');
  assert.equal(lobbyRepository.getLobby('match-2').participants.length, 3);

  const privateLobby = {
    ...createPublicLobbyRecord({
      createdAt: '2026-03-24T00:00:00.000Z',
      lobbyId: 'match-private',
      participants: []
    }),
    visibility: 'private'
  };
  lobbyRepository.createLobby(privateLobby);
  assert.equal(
    service.ensureMatch({ matchId: 'match-private', playerIds: ['account:alpha'] }),
    null
  );
});

test('ranked matchmaking match service returns null on lifecycle failures', () => {
  const clock = createClock();
  const lobbyRepository = createLobbyRepository();
  const joinAttemptService = {
    synchronizePublicLobbyLifecycle() {
      throw new Error('boom');
    }
  };
  const service = createRankedMatchmakingMatchService({
    clock,
    joinAttemptService,
    lobbyRepository
  });

  const result = service.ensureMatch({
    matchId: 'match-error',
    playerIds: ['account:alpha']
  });
  assert.equal(result, null);
});

/* Purpose: Close small model-branch gaps for lobby participant powerups and turn-duration normalization. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createLobbyParticipant } from '../../src/models/lobby.js';
import { createTurnState } from '../../src/models/turnState.js';

test('createLobbyParticipant falls back to an empty powerup selection when selectedPowerupIds is not an array', () => {
  const participant = createLobbyParticipant({
    joinedAt: '2026-03-27T10:00:00.000Z',
    participantId: 'participant-model',
    playerLabel: 'Model Player',
    role: 'invited',
    selectedPowerupIds: 'skip'
  });

  assert.deepEqual(participant.selectedPowerupIds, []);
});

test('createTurnState omits turnDurationSeconds when the supplied value is not a positive integer', () => {
  const state = createTurnState({
    activePlayerId: '8478402',
    activePlayerName: 'Player',
    expiresAt: '2026-03-27T10:00:30.000Z',
    matchId: 'MATCH-MODEL',
    remainingMs: 1000,
    serverTimestamp: '2026-03-27T10:00:00.000Z',
    turnDurationSeconds: 0,
    turnId: 'turn-1'
  });

  assert.equal(state.turnDurationSeconds, undefined);
});

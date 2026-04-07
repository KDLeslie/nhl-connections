/* Purpose: Verify non-submission turn advancement behavior used by skip-style match actions. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createMatchRuntimeService } from '../../src/services/validation/matchRuntimeService.js';

function createRuntime(nowIso = '2026-03-29T18:00:00.000Z') {
  return createMatchRuntimeService({
    clock: {
      now: () => new Date(nowIso)
    }
  });
}

function seedMatch(runtime) {
  runtime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-runtime-turn-advance',
    participants: [
      {
        participantId: 'participant-1',
        role: 'registered_user'
      },
      {
        participantId: 'participant-2',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1',
    turnSequence: 1
  });
}

test('advanceTurnWithoutSubmission advances to the next participant and increments turn identifiers', () => {
  const runtime = createRuntime();
  seedMatch(runtime);

  const snapshotAfter = runtime.advanceTurnWithoutSubmission({
    matchId: 'match-runtime-turn-advance',
    participantId: 'participant-1'
  });

  assert.equal(snapshotAfter.turnId, 'turn-2');
  assert.equal(snapshotAfter.nextParticipantId, 'participant-2');
  assert.equal(snapshotAfter.paused, false);
  assert.deepEqual(snapshotAfter.skippedParticipantIds, []);

  const match = runtime.getMatch('match-runtime-turn-advance');
  assert.equal(match.activeTurnParticipantId, 'participant-2');
  assert.equal(match.turnId, 'turn-2');
  assert.equal(match.turnSequence, 2);
});

test('advanceTurnWithoutSubmission rejects requests from non-active participants', () => {
  const runtime = createRuntime();
  seedMatch(runtime);

  assert.throws(
    () =>
      runtime.advanceTurnWithoutSubmission({
        matchId: 'match-runtime-turn-advance',
        participantId: 'participant-2'
      }),
    /Only the participant with the active turn may advance turn ownership\./u
  );

  const match = runtime.getMatch('match-runtime-turn-advance');
  assert.equal(match.activeTurnParticipantId, 'participant-1');
  assert.equal(match.turnId, 'turn-1');
  assert.equal(match.turnSequence, 1);
});

test('advanceTurnWithoutSubmission rejects eliminated participants before turn advancement', () => {
  const runtime = createRuntime();
  runtime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-runtime-turn-advance',
    participants: [
      {
        eliminatedAt: '2026-03-29T17:59:00.000Z',
        participantId: 'participant-1',
        role: 'registered_user'
      },
      {
        participantId: 'participant-2',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1',
    turnSequence: 1
  });

  assert.throws(
    () =>
      runtime.advanceTurnWithoutSubmission({
        matchId: 'match-runtime-turn-advance',
        participantId: 'participant-1'
      }),
    /eliminated and can no longer advance turns/u
  );
});

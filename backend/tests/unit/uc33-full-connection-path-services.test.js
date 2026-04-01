/* Purpose: Cover UC-33 full-path review service branches and read-only close semantics. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createFullConnectionPathService } from '../../src/practice/services/fullConnectionPathService.js';

function createClock(...timestamps) {
  let index = 0;

  return {
    now() {
      const nextTimestamp = timestamps[Math.min(index, timestamps.length - 1)];
      index += 1;
      return new Date(nextTimestamp);
    }
  };
}

function createGateway({
  evidenceByPair = new Map(),
  playersById = {},
  shortestPathsByPair = new Map()
} = {}) {
  return {
    findTeammateEvidence({ currentPlayerId, submittedCanonicalPlayerId }) {
      const pairKey = `${currentPlayerId}::${submittedCanonicalPlayerId}`;
      const result = evidenceByPair.get(pairKey);

      if (result instanceof Error) {
        throw result;
      }

      if (typeof result === 'function') {
        return result();
      }

      return result ?? {
        qualifyingCandidates: []
      };
    },
    findShortestPath({ endPlayerId, startPlayerId }) {
      return shortestPathsByPair.get(`${startPlayerId}::${endPlayerId}`) ?? null;
    },
    getPlayerById(playerId) {
      return playersById[playerId] ?? {
        displayName: playerId,
        playerId
      };
    }
  };
}

function createRepository(attempt) {
  return {
    getAccessibleAttempt({ practiceAttemptId, sessionKey }) {
      assert.equal(practiceAttemptId, attempt.practiceAttemptId);
      assert.equal(sessionKey, 'guest:test-owner');
      return structuredClone(attempt);
    }
  };
}

test('full-path review returns the minimum-length optimal path instead of the submitted chain', () => {
  const service = createFullConnectionPathService({
    clock: createClock('2026-03-29T12:00:00.000Z', '2026-03-29T12:00:00.250Z'),
    nhlValidationGateway: createGateway({
      evidenceByPair: new Map([
        [
          'player-start::player-middle',
          {
            qualifyingCandidates: [
              {
                supportingGameId: 'game-2',
                supportingGameType: 'regular_season',
                supportingSeasonLabel: '2024-2025',
                supportingTeamId: '24'
              },
              {
                supportingGameId: 'game-1',
                supportingGameType: 'regular_season',
                supportingSeasonLabel: '2025-2026',
                supportingTeamId: '22'
              }
            ]
          }
        ],
        [
          'player-middle::player-end',
          {
            qualifyingCandidates: [
              {
                supportingGameId: 'game-3',
                supportingGameType: 'playoff'
              }
            ]
          }
        ]
      ]),
      playersById: {
        'player-end': {
          displayName: 'Finish Skater',
          playerId: 'player-end'
        },
        'player-middle': {
          displayName: 'Middle Skater',
          playerId: 'player-middle'
        },
        'player-start': {
          displayName: 'Start Skater',
          playerId: 'player-start'
        }
      },
      shortestPathsByPair: new Map([
        ['player-start::player-end', ['player-start', 'player-middle', 'player-end']]
      ])
    }),
    practiceRepository: createRepository({
      chainPlayerIds: ['player-start', 'player-detour', 'player-middle', 'player-end'],
      completionResult: {
        completedAt: '2026-03-29T11:59:59.000Z',
        shortestPathLength: 2,
        stepCount: 2
      },
      endPlayerId: 'player-end',
      practiceAttemptId: 'practice-uc33',
      startPlayerId: 'player-start',
      status: 'completed'
    })
  });

  const result = service.getFullPathView({
    practiceAttemptId: 'practice-uc33',
    sessionKey: 'guest:test-owner'
  });

  assert.equal(result.status, 200);
  assert.equal(result.body.pathStatus, 'available');
  assert.equal(result.body.displayLatencyMs, 250);
  assert.equal(result.body.fullSequenceVisible, true);
  assert.equal(result.body.orderIndicatorMode, 'explicit_sequence_index');
  assert.deepEqual(result.body.startPlayer, {
    displayName: 'Start Skater',
    playerId: 'player-start'
  });
  assert.deepEqual(result.body.endPlayer, {
    displayName: 'Finish Skater',
    playerId: 'player-end'
  });
  assert.deepEqual(result.body.fullPath, [
    {
      displayName: 'Start Skater',
      overlapSeasonContext: '2025-2026',
      playerId: 'player-start',
      sequenceIndex: 0,
      teamContext: 'Edmonton Oilers'
    },
    {
      displayName: 'Middle Skater',
      overlapSeasonContext: '2025-2026',
      playerId: 'player-middle',
      sequenceIndex: 1,
      teamContext: 'Edmonton Oilers'
    },
    {
      displayName: 'Finish Skater',
      overlapSeasonContext: 'Unknown season',
      playerId: 'player-end',
      sequenceIndex: 2,
      teamContext: 'Unknown team'
    }
  ]);
});

test('full-path review rejects attempts that are not yet completed with a valid stored chain', () => {
  const service = createFullConnectionPathService({
    clock: createClock('2026-03-29T12:00:00.000Z'),
    nhlValidationGateway: createGateway(),
    practiceRepository: createRepository({
      chainPlayerIds: ['player-start'],
      completionResult: null,
      endPlayerId: 'player-end',
      practiceAttemptId: 'practice-active',
      startPlayerId: 'player-start',
      status: 'active'
    })
  });

  const result = service.getFullPathView({
    practiceAttemptId: 'practice-active',
    sessionKey: 'guest:test-owner'
  });

  assert.equal(result.status, 409);
  assert.equal(result.body.pathStatus, 'unavailable_invalid_or_incomplete');
  assert.equal(result.body.showPath, false);
});

test('full-path review rejects completed attempts whose optimal solution cannot be recomputed', () => {
  const service = createFullConnectionPathService({
    clock: createClock('2026-03-29T12:00:00.000Z'),
    nhlValidationGateway: createGateway(),
    practiceRepository: createRepository({
      chainPlayerIds: ['player-start', 'player-middle', 'player-end'],
      completionResult: {
        completedAt: '2026-03-29T11:59:59.000Z',
        shortestPathLength: 2,
        stepCount: 4
      },
      endPlayerId: 'player-end',
      practiceAttemptId: 'practice-missing-optimal-path',
      startPlayerId: 'player-start',
      status: 'completed'
    })
  });

  const result = service.getFullPathView({
    practiceAttemptId: 'practice-missing-optimal-path',
    sessionKey: 'guest:test-owner'
  });

  assert.equal(result.status, 409);
  assert.equal(result.body.pathStatus, 'unavailable_invalid_or_incomplete');
  assert.equal(result.body.showPath, false);
});

test('full-path review rejects completed attempts whose stored chain no longer has qualifying link evidence', () => {
  const service = createFullConnectionPathService({
    clock: createClock('2026-03-29T12:00:00.000Z'),
    nhlValidationGateway: createGateway({
      evidenceByPair: new Map([
        [
          'player-start::player-end',
          {
            qualifyingCandidates: []
          }
        ]
      ]),
      shortestPathsByPair: new Map([
        ['player-start::player-end', ['player-start', 'player-end']]
      ])
    }),
    practiceRepository: createRepository({
      chainPlayerIds: ['player-start', 'player-end'],
      completionResult: {
        completedAt: '2026-03-29T11:59:59.000Z',
        shortestPathLength: 1,
        stepCount: 1
      },
      endPlayerId: 'player-end',
      practiceAttemptId: 'practice-missing-evidence',
      startPlayerId: 'player-start',
      status: 'completed'
    })
  });

  const result = service.getFullPathView({
    practiceAttemptId: 'practice-missing-evidence',
    sessionKey: 'guest:test-owner'
  });

  assert.equal(result.status, 409);
  assert.equal(result.body.pathStatus, 'unavailable_invalid_or_incomplete');
  assert.equal(result.body.showPath, false);
});

test('full-path review treats malformed teammate evidence as unavailable instead of showing a path', () => {
  const service = createFullConnectionPathService({
    clock: createClock('2026-03-29T12:00:00.000Z'),
    nhlValidationGateway: createGateway({
      evidenceByPair: new Map([
        [
          'player-start::player-end',
          {
            qualifyingCandidates: null
          }
        ]
      ]),
      shortestPathsByPair: new Map([
        ['player-start::player-end', ['player-start', 'player-end']]
      ])
    }),
    practiceRepository: createRepository({
      chainPlayerIds: ['player-start', 'player-end'],
      completionResult: {
        completedAt: '2026-03-29T11:59:59.000Z',
        shortestPathLength: 1,
        stepCount: 1
      },
      endPlayerId: 'player-end',
      practiceAttemptId: 'practice-malformed-evidence',
      startPlayerId: 'player-start',
      status: 'completed'
    })
  });

  const result = service.getFullPathView({
    practiceAttemptId: 'practice-malformed-evidence',
    sessionKey: 'guest:test-owner'
  });

  assert.equal(result.status, 409);
  assert.equal(result.body.pathStatus, 'unavailable_invalid_or_incomplete');
  assert.equal(result.body.showPath, false);
});

test('full-path review classifies transient graph lookups as temporary unavailability', () => {
  const temporaryError = new Error('dependency unavailable');
  temporaryError.errorCode = 'nhl_validation_temporarily_unavailable';
  temporaryError.status = 503;

  const service = createFullConnectionPathService({
    clock: createClock('2026-03-29T12:00:00.000Z'),
    nhlValidationGateway: createGateway({
      evidenceByPair: new Map([
        ['player-start::player-end', temporaryError]
      ]),
      shortestPathsByPair: new Map([
        ['player-start::player-end', ['player-start', 'player-end']]
      ])
    }),
    practiceRepository: createRepository({
      chainPlayerIds: ['player-start', 'player-end'],
      completionResult: {
        completedAt: '2026-03-29T11:59:59.000Z',
        shortestPathLength: 1,
        stepCount: 1
      },
      endPlayerId: 'player-end',
      practiceAttemptId: 'practice-temporary',
      startPlayerId: 'player-start',
      status: 'completed'
    })
  });

  const result = service.getFullPathView({
    practiceAttemptId: 'practice-temporary',
    sessionKey: 'guest:test-owner'
  });

  assert.equal(result.status, 503);
  assert.equal(result.body.pathStatus, 'temporary_unavailable');
  assert.equal(result.body.attemptEligibilityUnchanged, true);
  assert.equal(result.body.retryEligible, true);
  assert.equal(result.body.interruptionRecoverable, true);
  assert.equal(result.body.showPath, false);
});

test('full-path review rethrows non-temporary lookup failures', () => {
  const unexpectedFailure = new Error('boom');

  const service = createFullConnectionPathService({
    clock: createClock('2026-03-29T12:00:00.000Z'),
    nhlValidationGateway: createGateway({
      evidenceByPair: new Map([
        ['player-start::player-end', unexpectedFailure]
      ]),
      shortestPathsByPair: new Map([
        ['player-start::player-end', ['player-start', 'player-end']]
      ])
    }),
    practiceRepository: createRepository({
      chainPlayerIds: ['player-start', 'player-end'],
      completionResult: {
        completedAt: '2026-03-29T11:59:59.000Z',
        shortestPathLength: 1,
        stepCount: 1
      },
      endPlayerId: 'player-end',
      practiceAttemptId: 'practice-error',
      startPlayerId: 'player-start',
      status: 'completed'
    })
  });

  assert.throws(
    () =>
      service.getFullPathView({
        practiceAttemptId: 'practice-error',
        sessionKey: 'guest:test-owner'
      }),
    /boom/
  );
});

test('closeFullPathView acknowledges the close without mutating stored attempt data', () => {
  const service = createFullConnectionPathService({
    clock: createClock('2026-03-29T12:00:00.000Z'),
    nhlValidationGateway: createGateway(),
    practiceRepository: createRepository({
      chainPlayerIds: ['player-start', 'player-end'],
      completionResult: {
        completedAt: '2026-03-29T11:59:59.000Z',
        shortestPathLength: 1,
        stepCount: 1
      },
      endPlayerId: 'player-end',
      practiceAttemptId: 'practice-close',
      startPlayerId: 'player-start',
      status: 'completed'
    })
  });

  const result = service.closeFullPathView({
    practiceAttemptId: 'practice-close',
    sessionKey: 'guest:test-owner'
  });

  assert.equal(result.status, 200);
  assert.deepEqual(result.body, {
    attemptId: 'practice-close',
    message: 'Optimal solution view closed.',
    pathStatus: 'closed',
    stateChanged: false
  });
});

/* Purpose: Cover UC-34 optimal-solution pathfinding and give-up review-state transitions. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../src/api/error-handler.js';
import { createPlayerRelationshipRepository } from '../../src/graph/player-relationship-repository.js';
import { createCanonicalPlayerRecord } from '../../src/models/canonical-player-record.js';
import { createTeammateRelationshipRecord } from '../../src/models/teammate-relationship-record.js';
import { createGiveUpSinglePlayerPracticeHandler } from '../../src/api/practice/giveUpSinglePlayerPractice.js';
import { createCompletionResultService } from '../../src/practice/services/completionResultService.js';
import { createGiveUpPracticeAttemptService } from '../../src/practice/services/giveUpPracticeAttemptService.js';
import { createNhlValidationGateway } from '../../src/practice/services/nhlValidationGateway.js';
import { createMockRequest, createMockResponse } from '../helpers/mock-http.js';

function seedGatewayRepository(repository) {
  const occurredAt = '2026-03-29T12:00:00.000Z';

  for (const player of [
    ['player-a', 'Player A'],
    ['player-b', 'Player B'],
    ['player-c', 'Player C']
  ]) {
    repository.upsertCanonicalPlayer(
      createCanonicalPlayerRecord({
        canonicalPlayerId: player[0],
        displayName: player[1],
        lastGraphWriteAt: occurredAt,
        lastSourceUpdateAt: occurredAt,
        normalizedName: player[1].toLowerCase()
      })
    );
  }

  repository.upsertTeammateRelationship(
    createTeammateRelationshipRecord({
      batchId: 'batch-uc34-unit',
      lastValidatedFromSourceAt: occurredAt,
      playerAId: 'player-a',
      playerBId: 'player-b',
      sourceSnapshotId: 'snapshot-uc34-unit',
      supportingGameId: 'game-1',
      supportingGameType: 'regular_season',
      supportingSeasonLabel: '2025-2026',
      supportingTeamId: '22'
    })
  );
  repository.upsertTeammateRelationship(
    createTeammateRelationshipRecord({
      batchId: 'batch-uc34-unit',
      lastValidatedFromSourceAt: occurredAt,
      playerAId: 'player-b',
      playerBId: 'player-c',
      sourceSnapshotId: 'snapshot-uc34-unit',
      supportingGameId: 'game-2',
      supportingGameType: 'regular_season',
      supportingSeasonLabel: '2025-2026',
      supportingTeamId: '22'
    })
  );
}

test('nhl validation gateway returns shortest-path ids and lengths for connected practice players', () => {
  const repository = createPlayerRelationshipRepository();
  seedGatewayRepository(repository);

  const gateway = createNhlValidationGateway({
    playerIdentityResolutionService: {
      resolvePlayerIdentity() {
        throw new Error('identity resolution should not be used in this test');
      }
    },
    playerRelationshipRepository: repository,
    teammateValidationService: {
      findTeammateEvidence() {
        throw new Error('teammate evidence should not be used in this test');
      }
    }
  });

  assert.deepEqual(
    gateway.findShortestPath({
      endPlayerId: 'player-c',
      startPlayerId: 'player-a'
    }),
    ['player-a', 'player-b', 'player-c']
  );
  assert.equal(
    gateway.findShortestPathLength({
      endPlayerId: 'player-c',
      startPlayerId: 'player-a'
    }),
    2
  );
  assert.deepEqual(
    gateway.findShortestPath({
      endPlayerId: 'player-a',
      startPlayerId: 'player-a'
    }),
    ['player-a']
  );
  assert.equal(
    gateway.findShortestPathLength({
      endPlayerId: 'player-a',
      startPlayerId: 'player-a'
    }),
    0
  );
});

test('give-up service finalizes an active attempt into completed optimal-solution review state', () => {
  const completionResultService = createCompletionResultService();
  const storedAttempt = {
    chainPlayerIds: ['player-start', 'player-middle'],
    completionResult: null,
    currentPlayerId: 'player-middle',
    endPlayerId: 'player-end',
    practiceAttemptId: 'practice-give-up',
    shortestPathLength: 2,
    startPlayerId: 'player-start',
    status: 'active',
    stepCount: 1
  };
  const practiceRepository = {
    getAccessibleAttempt({ practiceAttemptId, sessionKey }) {
      assert.equal(practiceAttemptId, 'practice-give-up');
      assert.equal(sessionKey, 'guest:test-owner');
      return structuredClone(storedAttempt);
    },
    updateAttempt(practiceAttemptId, updater) {
      assert.equal(practiceAttemptId, 'practice-give-up');
      return updater(structuredClone(storedAttempt));
    }
  };
  const service = createGiveUpPracticeAttemptService({
    clock: {
      now() {
        return new Date('2026-03-29T12:34:56.000Z');
      }
    },
    completionResultService,
    nhlValidationGateway: {
      getPlayerById(playerId) {
        return {
          displayName: playerId.toUpperCase(),
          playerId
        };
      }
    },
    practiceRepository
  });

  const result = service.giveUp({
    practiceAttemptId: 'practice-give-up',
    sessionKey: 'guest:test-owner'
  });

  assert.equal(result.status, 200);
  assert.equal(result.body.status, 'completed');
  assert.deepEqual(result.body.completionResult, {
    completedAt: '2026-03-29T12:34:56.000Z',
    outcome: 'gave_up',
    shortestPathLength: 2,
    stepCount: 1
  });
  assert.deepEqual(result.body.currentPlayer, {
    displayName: 'PLAYER-MIDDLE',
    playerId: 'player-middle'
  });
});

test('give-up service rejects inactive attempts with the shared not-active payload', () => {
  const service = createGiveUpPracticeAttemptService({
    clock: {
      now() {
        return new Date('2026-03-29T12:34:56.000Z');
      }
    },
    completionResultService: createCompletionResultService(),
    nhlValidationGateway: {
      getPlayerById(playerId) {
        return {
          displayName: playerId,
          playerId
        };
      }
    },
    practiceRepository: {
      getAccessibleAttempt() {
        return {
          completionResult: {
            completedAt: '2026-03-29T12:30:00.000Z',
            outcome: 'solved',
            shortestPathLength: 2,
            stepCount: 2
          },
          status: 'completed'
        };
      }
    }
  });

  assert.throws(
    () =>
      service.giveUp({
        practiceAttemptId: 'practice-completed',
        sessionKey: 'guest:test-owner'
      }),
    (error) =>
      error instanceof ApiError &&
      error.errorCode === 'practice_attempt_not_active' &&
      error.details.status === 'completed' &&
      error.details.completionResult.outcome === 'solved'
  );
});

test('give-up service normalizes missing completion details when the attempt is inactive', () => {
  const service = createGiveUpPracticeAttemptService({
    clock: {
      now() {
        return new Date('2026-03-29T12:34:56.000Z');
      }
    },
    completionResultService: createCompletionResultService(),
    nhlValidationGateway: {
      getPlayerById(playerId) {
        return {
          displayName: playerId,
          playerId
        };
      }
    },
    practiceRepository: {
      getAccessibleAttempt() {
        return {
          completionResult: undefined,
          status: 'completed'
        };
      }
    }
  });

  assert.throws(
    () =>
      service.giveUp({
        practiceAttemptId: 'practice-completed',
        sessionKey: 'guest:test-owner'
      }),
    (error) =>
      error instanceof ApiError &&
      error.errorCode === 'practice_attempt_not_active' &&
      error.details.status === 'completed' &&
      error.details.completionResult === null
  );
});

test('give-up handler delegates to the service and forwards the response body', () => {
  const handler = createGiveUpSinglePlayerPracticeHandler({
    giveUpPracticeAttemptService: {
      giveUp({ practiceAttemptId, sessionKey }) {
        assert.equal(practiceAttemptId, 'practice-handler');
        assert.equal(sessionKey, 'guest:handler-owner');
        return {
          body: {
            practiceAttemptId,
            status: 'completed'
          },
          status: 200
        };
      }
    }
  });
  const request = createMockRequest();
  request.params = {
    practiceAttemptId: 'practice-handler'
  };
  request.practiceActor = {
    sessionKey: 'guest:handler-owner'
  };
  const response = createMockResponse();

  handler(request, response);

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response._getJSONData(), {
    practiceAttemptId: 'practice-handler',
    status: 'completed'
  });
});

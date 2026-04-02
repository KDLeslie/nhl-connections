/* Purpose: Cover UC-30 practice helpers, middleware, and services to keep backend branch coverage at 100%. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createMockRequest, createMockResponse } from '../helpers/mock-http.js';
import { ApiError } from '../../src/api/error-handler.js';
import { createCanonicalPlayerRecord } from '../../src/models/canonical-player-record.js';
import { createTeammateRelationshipRecord } from '../../src/models/teammate-relationship-record.js';
import { createPlayerRelationshipRepository } from '../../src/graph/player-relationship-repository.js';
import { createRequirePracticeAccess } from '../../src/api/middleware/requirePracticeAccess.js';
import { createSearchSinglePlayerPlayersHandler } from '../../src/api/practice/searchSinglePlayerPlayers.js';
import { createSubmitSinglePlayerConnectionHandler } from '../../src/api/practice/submitSinglePlayerConnection.js';
import { createPracticeRepository } from '../../src/practice/repository/practiceRepository.js';
import { createChainProgressService } from '../../src/practice/services/chainProgressService.js';
import {
  createChallengeGenerationPolicy
} from '../../src/practice/services/challengeGenerationPolicy.js';
import {
  createCompletionResultService
} from '../../src/practice/services/completionResultService.js';
import { createNhlValidationGateway } from '../../src/practice/services/nhlValidationGateway.js';
import {
  createRejectionEvaluationService
} from '../../src/practice/services/rejectionEvaluationService.js';
import {
  createRejectionPayloadBuilder
} from '../../src/practice/services/rejectionPayloadBuilder.js';
import {
  createSubmissionOutcomeTimingService
} from '../../src/practice/services/submissionOutcomeTimingService.js';
import { createSearchPracticePlayersService } from '../../src/practice/services/searchPracticePlayersService.js';
import {
  createSubmitConnectionService
} from '../../src/practice/services/submitConnectionService.js';
import { createPlayerSearchService } from '../../src/services/validation/playerSearchService.js';
import {
  buildPracticeSessionKey,
  PRACTICE_ATTEMPT_STATUS,
  PRACTICE_SUBMISSION_OUTCOME,
  toAcceptedSubmissionPayload,
  toPracticeCompletionResult,
  toPracticePlayer,
  toPracticeStartPayload,
  toPracticeStatePayload
} from '../../src/practice/types.js';

function createClock(iso = '2026-03-27T12:00:00.000Z') {
  return {
    now() {
      return new Date(iso);
    }
  };
}

function seedPracticeRepository(repository) {
  const occurredAt = '2026-03-27T12:00:00.000Z';
  repository.upsertCanonicalPlayer(
    createCanonicalPlayerRecord({
      canonicalPlayerId: 'player-a',
      displayName: 'Player A',
      lastGraphWriteAt: occurredAt,
      lastSourceUpdateAt: occurredAt,
      normalizedName: 'player a'
    })
  );
  repository.upsertCanonicalPlayer(
    createCanonicalPlayerRecord({
      canonicalPlayerId: 'player-b',
      displayName: 'Player B',
      lastGraphWriteAt: occurredAt,
      lastSourceUpdateAt: occurredAt,
      normalizedName: 'player b'
    })
  );
  repository.upsertCanonicalPlayer(
    createCanonicalPlayerRecord({
      canonicalPlayerId: 'player-c',
      displayName: 'Player C',
      lastGraphWriteAt: occurredAt,
      lastSourceUpdateAt: occurredAt,
      normalizedName: 'player c'
    })
  );
  repository.upsertCanonicalPlayer(
    createCanonicalPlayerRecord({
      canonicalPlayerId: 'player-d',
      displayName: 'Player D',
      lastGraphWriteAt: occurredAt,
      lastSourceUpdateAt: occurredAt,
      normalizedName: 'player d'
    })
  );
  repository.upsertTeammateRelationship(
    createTeammateRelationshipRecord({
      batchId: 'batch-uc30-unit',
      lastValidatedFromSourceAt: occurredAt,
      playerAId: 'player-a',
      playerBId: 'player-b',
      sourceSnapshotId: 'snapshot-uc30-unit',
      supportingGameId: '2025022001',
      supportingGameType: 'regular_season',
      supportingSeasonLabel: '2025-2026',
      supportingTeamId: '22'
    })
  );
  repository.upsertTeammateRelationship(
    createTeammateRelationshipRecord({
      batchId: 'batch-uc30-unit',
      lastValidatedFromSourceAt: occurredAt,
      playerAId: 'player-b',
      playerBId: 'player-c',
      sourceSnapshotId: 'snapshot-uc30-unit',
      supportingGameId: '2025022002',
      supportingGameType: 'regular_season',
      supportingSeasonLabel: '2025-2026',
      supportingTeamId: '22'
    })
  );
}

async function runMiddleware(middleware, request) {
  return new Promise((resolve) => {
    middleware(request, createMockResponse(), (error) => {
      resolve(error ?? null);
    });
  });
}

test('practice type helpers map guest and registered session keys and response payloads', () => {
  assert.equal(
    buildPracticeSessionKey({
      guestSessionId: 'guest-1',
      role: 'guest_user'
    }),
    'guest:guest-1'
  );
  assert.equal(
    buildPracticeSessionKey({
      role: 'registered_user',
      sessionId: 'session-1'
    }),
    'registered:session-1'
  );
  assert.throws(
    () =>
      buildPracticeSessionKey({
        role: 'admin'
      }),
    /practice actor/i
  );

  assert.equal(toPracticeCompletionResult(null), null);
  assert.deepEqual(toPracticePlayer({}), {
    displayName: 'Unknown Player',
    playerId: 'unknown-player'
  });
  assert.deepEqual(toPracticePlayer({
    playerId: 'player-only'
  }), {
    displayName: 'player-only',
    playerId: 'player-only'
  });
  assert.deepEqual(toPracticePlayer({
    displayName: 'Display Only'
  }), {
    displayName: 'Display Only',
    playerId: 'unknown-player'
  });

  const attempt = {
    chainPlayerIds: ['player-a', 'player-b'],
    completionResult: {
      completedAt: '2026-03-27T12:05:00.000Z',
      shortestPathLength: 2,
      stepCount: 2
    },
    currentPlayerId: 'player-b',
    endPlayerId: 'player-c',
    practiceAttemptId: 'practice-1',
    startPlayerId: 'player-a',
    status: PRACTICE_ATTEMPT_STATUS.COMPLETED,
    stepCount: 2
  };
  const getPlayerById = (playerId) => ({
    displayName: playerId.toUpperCase(),
    playerId
  });

  const statePayload = toPracticeStatePayload({
    attempt,
    getPlayerById
  });
  const startPayload = toPracticeStartPayload({
    attempt: {
      ...attempt,
      completionResult: null,
      status: PRACTICE_ATTEMPT_STATUS.ACTIVE,
      stepCount: 0
    },
    getPlayerById
  });
  const acceptedPayload = toAcceptedSubmissionPayload({
    attempt,
    getPlayerById
  });

  assert.equal(statePayload.completionResult.shortestPathLength, 2);
  assert.equal(startPayload.shortestPathLengthRevealed, false);
  assert.equal(acceptedPayload.submissionOutcome, 'accepted');
  assert.equal(acceptedPayload.completionResult.shortestPathLength, 2);
});

test('practice repository creates, updates, lists, and protects attempts by session key', () => {
  const repository = createPracticeRepository();
  repository.createAttempt({
    challenge: {
      challengeId: 'challenge-1',
      endPlayerId: 'player-c',
      shortestPathLength: 2,
      startPlayerId: 'player-a'
    },
    createdAt: '2026-03-27T12:00:00.000Z',
    practiceAttemptId: 'practice-1',
    sessionKey: 'guest:guest-1'
  });

  assert.equal(repository.listBySessionKey('guest:guest-1').length, 1);
  assert.equal(repository.findById('missing-attempt'), null);
  assert.equal(repository.findById('practice-1').practiceAttemptId, 'practice-1');
  assert.equal(
    repository.getAccessibleAttempt({
      practiceAttemptId: 'practice-1',
      sessionKey: 'guest:guest-1'
    }).practiceAttemptId,
    'practice-1'
  );
  assert.equal(repository.updateAttempt('missing-attempt', (current) => current), null);

  const updatedAttempt = repository.updateAttempt('practice-1', (currentAttempt) => ({
    ...currentAttempt,
    stepCount: 2
  }));
  assert.equal(updatedAttempt.stepCount, 2);
  updatedAttempt.stepCount = 99;
  assert.equal(repository.findById('practice-1').stepCount, 2);

  assert.throws(
    () =>
      repository.getAccessibleAttempt({
        practiceAttemptId: 'missing-attempt',
        sessionKey: 'guest:guest-1'
      }),
    (error) => error instanceof ApiError && error.errorCode === 'practice_attempt_not_found'
  );
  assert.throws(
    () =>
      repository.getAccessibleAttempt({
        practiceAttemptId: 'practice-1',
        sessionKey: 'guest:guest-2'
      }),
    (error) => error instanceof ApiError && error.errorCode === 'practice_attempt_forbidden'
  );
});

test('practice gateway finds challenge players, direct teammates, and shortest paths', () => {
  const repository = createPlayerRelationshipRepository();
  seedPracticeRepository(repository);
  const gateway = createNhlValidationGateway({
    playerIdentityResolutionService: {
      resolvePlayerIdentity(options) {
        return {
          canonicalPlayerId: 'player-b',
          occurredAt: options.occurredAt,
          resolutionStatus: 'resolved'
        };
      }
    },
    playerRelationshipRepository: repository,
    teammateValidationService: {
      findTeammateEvidence() {
        return {
          qualifyingCandidates: [{}]
        };
      }
    }
  });

  assert.deepEqual(gateway.listChallengePlayerIds(), ['player-a', 'player-b', 'player-c']);
  assert.deepEqual(gateway.listTeammateIdsForPlayer('player-b'), ['player-a', 'player-c']);
  assert.deepEqual(gateway.listTeammateIdsForPlayer('   '), []);
  assert.equal(
    gateway.resolveSelectedPlayer({
      occurredAt: '2026-03-27T12:00:00.000Z',
      submittedCanonicalPlayerId: 'player-b',
      submittedPlayerText: 'Player B'
    }),
    null
  );
  assert.equal(
    gateway.findShortestPathLength({
      endPlayerId: 'player-a',
      startPlayerId: 'player-a'
    }),
    0
  );
  assert.equal(
    gateway.findShortestPathLength({
      endPlayerId: 'player-c',
      startPlayerId: 'player-a'
    }),
    2
  );
  assert.equal(
    gateway.findShortestPathLength({
      endPlayerId: 'player-d',
      startPlayerId: 'player-a'
    }),
    null
  );
  assert.deepEqual(gateway.getPlayerById('missing-player'), {
    displayName: 'missing-player',
    playerId: 'missing-player'
  });
});

test('practice gateway returns null when selected-player resolution is unavailable', () => {
  const gateway = createNhlValidationGateway({
    playerIdentityResolutionService: {
      resolvePlayerIdentity() {
        return {
          canonicalPlayerId: 'player-b',
          resolutionStatus: 'resolved'
        };
      }
    },
    playerRelationshipRepository: createPlayerRelationshipRepository(),
    teammateValidationService: {
      findTeammateEvidence() {
        return {
          qualifyingCandidates: []
        };
      }
    }
  });

  assert.equal(
    gateway.resolveSelectedPlayer({
      occurredAt: '2026-03-27T12:00:00.000Z',
      submittedCanonicalPlayerId: 'player-b',
      submittedPlayerText: 'Player B'
    }),
    null
  );
});

test('practice gateway refreshes cached graph lookups when teammate relationships change', () => {
  const occurredAt = '2026-03-27T12:00:00.000Z';
  const repository = createPlayerRelationshipRepository();
  seedPracticeRepository(repository);
  const gateway = createNhlValidationGateway({
    playerIdentityResolutionService: {
      resolvePlayerIdentity() {
        return null;
      }
    },
    playerRelationshipRepository: repository,
    teammateValidationService: {
      findTeammateEvidence() {
        return {
          qualifyingCandidates: []
        };
      }
    }
  });

  assert.deepEqual(gateway.listChallengePlayerIds(), ['player-a', 'player-b', 'player-c']);
  assert.deepEqual(gateway.listTeammateIdsForPlayer('player-d'), []);

  repository.upsertTeammateRelationship(
    createTeammateRelationshipRecord({
      batchId: 'batch-uc30-unit',
      lastValidatedFromSourceAt: occurredAt,
      playerAId: 'player-c',
      playerBId: 'player-d',
      sourceSnapshotId: 'snapshot-uc30-unit',
      supportingGameId: '2025022003',
      supportingGameType: 'regular_season',
      supportingSeasonLabel: '2025-2026',
      supportingTeamId: '22'
    })
  );

  assert.deepEqual(gateway.listChallengePlayerIds(), ['player-a', 'player-b', 'player-c', 'player-d']);
  assert.deepEqual(gateway.listTeammateIdsForPlayer('player-d'), ['player-c']);
});

test('practice gateway ignores invalid relationships and supports repositories without revision metadata', () => {
  const gateway = createNhlValidationGateway({
    playerIdentityResolutionService: {
      resolvePlayerIdentity() {
        return null;
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer(playerId) {
        return {
          displayName: `Display ${playerId}`
        };
      },
      listCanonicalPlayers() {
        return [{ canonicalPlayerId: 'player-a' }, { canonicalPlayerId: 'player-b' }];
      },
      listRelationships() {
        return [
          { playerAId: 'player-a', playerBId: 'player-a' },
          { playerAId: '', playerBId: 'player-b' },
          { playerAId: 'player-a', playerBId: 'player-b' }
        ];
      }
    },
    teammateValidationService: {
      findTeammateEvidence() {
        return {
          qualifyingCandidates: []
        };
      }
    }
  });

  assert.deepEqual(gateway.listChallengePlayerIds(), ['player-a', 'player-b']);
  assert.deepEqual(gateway.listTeammateIdsForPlayer('player-a'), ['player-b']);
  assert.deepEqual(gateway.listTeammateIdsForPlayer(123), []);
});

test('practice gateway treats missing revision fields as null when reading cache revisions', () => {
  const gateway = createNhlValidationGateway({
    playerIdentityResolutionService: {
      resolvePlayerIdentity() {
        return null;
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer(playerId) {
        return {
          displayName: playerId
        };
      },
      getSearchRevisions() {
        return {};
      },
      listCanonicalPlayers() {
        return [{ canonicalPlayerId: 'player-a' }, { canonicalPlayerId: 'player-b' }];
      },
      listRelationships() {
        return [{ playerAId: 'player-a', playerBId: 'player-b' }];
      }
    },
    teammateValidationService: {
      findTeammateEvidence() {
        return {
          qualifyingCandidates: []
        };
      }
    }
  });

  assert.deepEqual(gateway.listChallengePlayerIds(), ['player-a', 'player-b']);
  assert.deepEqual(gateway.listTeammateIdsForPlayer('player-a'), ['player-b']);
});

test('practice gateway returns null when shortest-path reconstruction loses a predecessor', () => {
  const repository = createPlayerRelationshipRepository();
  seedPracticeRepository(repository);
  const gateway = createNhlValidationGateway({
    playerIdentityResolutionService: {
      resolvePlayerIdentity() {
        return null;
      }
    },
    playerRelationshipRepository: repository,
    teammateValidationService: {
      findTeammateEvidence() {
        return {
          qualifyingCandidates: []
        };
      }
    }
  });
  // Prime the cached graph before patching Map#get so the patch only affects
  // shortest-path predecessor reconstruction.
  gateway.listChallengePlayerIds();
  const originalMapGet = Map.prototype.get;
  let allowMissingPredecessor = false;

  Map.prototype.get = function patchedMapGet(key) {
    if (key === 'player-c') {
      allowMissingPredecessor = true;
      return originalMapGet.call(this, key);
    }

    if (allowMissingPredecessor && key === 'player-b') {
      allowMissingPredecessor = false;
      return undefined;
    }

    return originalMapGet.call(this, key);
  };

  try {
    assert.equal(
      gateway.findShortestPath({
        endPlayerId: 'player-c',
        startPlayerId: 'player-a'
      }),
      null
    );
  } finally {
    Map.prototype.get = originalMapGet;
  }
});

test('challenge generation policy supports queued outcomes, connected graph generation, and log resets', () => {
  const randomValues = [0, 0, 0.7];
  const policy = createChallengeGenerationPolicy({
    clock: createClock(),
    nhlValidationGateway: {
      findShortestPathLength({ endPlayerId, startPlayerId }) {
        if (startPlayerId === 'player-a' && endPlayerId === 'player-c') {
          return 2;
        }

        if (startPlayerId === endPlayerId) {
          return 0;
        }

        return null;
      },
      listChallengePlayerIds() {
        return ['player-a', 'player-b', 'player-c'];
      },
      listTeammateIdsForPlayer(playerId) {
        if (playerId === 'player-a') {
          return ['player-b'];
        }
        if (playerId === 'player-b') {
          return ['player-a', 'player-c'];
        }
        if (playerId === 'player-c') {
          return ['player-b'];
        }

        return [];
      }
    },
    random() {
      return randomValues.shift() ?? 0;
    }
  });

  const successResult = policy.generateChallenge();
  assert.equal(successResult.kind, 'success');
  assert.equal(successResult.challenge.shortestPathLength, 2);

  policy.queueOutcome({
    type: 'failed_data'
  });
  policy.queueOutcome({
    durationMs: 17000,
    type: 'timeout'
  });
  const timeoutResult = policy.generateChallenge();
  assert.equal(timeoutResult.kind, 'timeout');
  assert.equal(policy.listGenerationLogs().length >= 3, true);

  policy.clearGenerationLogs();
  policy.clearQueuedOutcomes();
  assert.deepEqual(policy.listGenerationLogs(), []);
});

test('challenge generation policy computes queued success path lengths and records invalid queued challenge retries', () => {
  const policy = createChallengeGenerationPolicy({
    clock: createClock(),
    nhlValidationGateway: {
      findShortestPathLength({ endPlayerId, startPlayerId }) {
        if (startPlayerId === 'player-a' && endPlayerId === 'player-b') {
          return 1;
        }

        return 0;
      },
      listChallengePlayerIds() {
        return ['player-a'];
      },
      listTeammateIdsForPlayer() {
        return [];
      }
    },
    random() {
      return 0;
    }
  });

  policy.queueOutcome({
    endPlayerId: 'player-b',
    startPlayerId: 'player-a',
    type: 'success'
  });
  const queuedSuccess = policy.generateChallenge();
  assert.equal(queuedSuccess.kind, 'success');
  assert.equal(queuedSuccess.challenge.shortestPathLength, 1);

  policy.queueOutcome({
    endPlayerId: 'player-b',
    shortestPathLength: 0,
    startPlayerId: 'player-a',
    type: 'success'
  });
  const invalidQueuedChallenge = policy.generateChallenge();
  assert.equal(invalidQueuedChallenge.kind, 'failed');
  assert.equal(policy.listGenerationLogs().at(-3)?.result, 'failed_data');
});

test('challenge generation policy fails when no playable connected component or positive shortest path exists', () => {
  const noConnectedComponentPolicy = createChallengeGenerationPolicy({
    clock: createClock(),
    nhlValidationGateway: {
      findShortestPathLength() {
        return 1;
      },
      listChallengePlayerIds() {
        return ['player-a', 'player-b'];
      },
      listTeammateIdsForPlayer() {
        return [];
      }
    },
    random() {
      return 0;
    }
  });
  assert.equal(noConnectedComponentPolicy.generateChallenge().kind, 'failed');

  const invalidShortestPathRandomValues = [0, 0.99, 0, 0, 0.99, 0, 0, 0.99, 0];
  const invalidShortestPathPolicy = createChallengeGenerationPolicy({
    clock: createClock(),
    nhlValidationGateway: {
      findShortestPathLength() {
        return 0;
      },
      listChallengePlayerIds() {
        return ['player-a', 'player-b'];
      },
      listTeammateIdsForPlayer(playerId) {
        return playerId === 'player-a' ? ['player-b'] : ['player-a'];
      }
    },
    random() {
      return invalidShortestPathRandomValues.shift() ?? 0;
    }
  });
  assert.equal(invalidShortestPathPolicy.generateChallenge().kind, 'failed');
});

test('practice rejection and completion helpers cover supported and unsupported branches', () => {
  const rejectionPayloadBuilder = createRejectionPayloadBuilder();
  const rejectionEvaluationService = createRejectionEvaluationService({
    rejectionPayloadBuilder
  });
  const chainProgressService = createChainProgressService();
  const completionResultService = createCompletionResultService();

  assert.throws(
    () =>
      rejectionPayloadBuilder.build({
        reasonCategory: 'unsupported_reason'
      }),
    /unsupported practice rejection category/i
  );

  assert.equal(
    rejectionEvaluationService.evaluate({
      attempt: {
        chainPlayerIds: ['player-a']
      },
      dependencyUnavailable: true,
      identityResolution: {
        resolutionStatus: 'resolved'
      }
    }).rejection.body.reasonCategory,
    'dependency_unavailable'
  );
  assert.equal(
    rejectionEvaluationService.evaluate({
      attempt: {
        chainPlayerIds: ['player-a']
      },
      identityResolution: {
        resolutionStatus: 'not_found'
      }
    }).rejection.body.reasonCategory,
    'invalid_player'
  );
  assert.equal(
    rejectionEvaluationService.evaluate({
      attempt: {
        chainPlayerIds: ['player-a']
      },
      identityResolution: {
        canonicalPlayerId: 'player-a',
        resolutionStatus: 'resolved'
      },
      teammateEvidence: {
        qualifyingCandidates: [{}]
      }
    }).rejection.body.reasonCategory,
    'repeated_player'
  );
  assert.equal(
    rejectionEvaluationService.evaluate({
      attempt: {
        chainPlayerIds: ['player-a']
      },
      identityResolution: {
        canonicalPlayerId: 'player-b',
        resolutionStatus: 'resolved'
      },
      teammateEvidence: {
        qualifyingCandidates: []
      }
    }).rejection.body.reasonCategory,
    'not_teammate'
  );
  assert.equal(
    rejectionEvaluationService.evaluate({
      attempt: {
        chainPlayerIds: ['player-a']
      },
      identityResolution: {
        canonicalPlayerId: 'player-b',
        resolutionStatus: 'resolved'
      },
      teammateEvidence: {}
    }).rejection.body.reasonCategory,
    'not_teammate'
  );
  assert.deepEqual(
    rejectionEvaluationService.evaluate({
      attempt: {
        chainPlayerIds: ['player-a']
      },
      identityResolution: {
        canonicalPlayerId: 'player-b',
        resolutionStatus: 'resolved'
      },
      teammateEvidence: {
        qualifyingCandidates: [{}]
      }
    }),
    {
      canonicalPlayerId: 'player-b',
      kind: 'accepted'
    }
  );

  assert.deepEqual(
    chainProgressService.applyAcceptedSubmission({
      acceptedPlayerId: 'player-b',
      attempt: {
        chainPlayerIds: ['player-a'],
        currentPlayerId: 'player-a',
        stepCount: 0
      }
    }),
    {
      chainPlayerIds: ['player-a', 'player-b'],
      currentPlayerId: 'player-b',
      stepCount: 1
    }
  );

  assert.equal(
    completionResultService.finalizeIfCompleted({
      attempt: {
        currentPlayerId: 'player-b',
        endPlayerId: 'player-c',
        shortestPathLength: 2,
        stepCount: 1
      },
      occurredAt: '2026-03-27T12:10:00.000Z'
    }).didComplete,
    false
  );
  assert.equal(
    completionResultService.finalizeIfCompleted({
      attempt: {
        currentPlayerId: 'player-c',
        endPlayerId: 'player-c',
        shortestPathLength: 2,
        stepCount: 2
      },
      occurredAt: '2026-03-27T12:10:00.000Z'
    }).attempt.status,
    'completed'
  );
});

test('submission outcome timing service reports empty and populated summaries', () => {
  const timingService = createSubmissionOutcomeTimingService({
    clock: createClock()
  });

  assert.deepEqual(timingService.summarize(), {
    outcomeCount: 0,
    outcomesWithinTwoSeconds: 0,
    percentWithinTwoSeconds: 0
  });

  timingService.record({
    attemptStatus: 'active',
    durationMs: 1500,
    outcome: 'accepted',
    practiceAttemptId: 'practice-1'
  });
  timingService.record({
    durationMs: 2500,
    outcome: 'rejected_invalid_player',
    practiceAttemptId: 'practice-1'
  });

  assert.equal(timingService.listEntries().length, 2);
  assert.deepEqual(timingService.summarize(), {
    outcomeCount: 2,
    outcomesWithinTwoSeconds: 1,
    percentWithinTwoSeconds: 50
  });
});

test('practice access middleware rejects invalid sessions and attaches session keys for valid callers', async () => {
  const guard = createRequirePracticeAccess({
    authenticatedSessionModel: {
      findById(sessionId) {
        if (sessionId === 'session-valid') {
          return {
            role: 'registered_user',
            status: 'active'
          };
        }

        return {
          role: 'registered_user',
          status: 'terminated'
        };
      }
    },
    guestSessionModel: {
      findById(guestSessionId) {
        if (guestSessionId === 'guest-valid') {
          return {
            role: 'guest_user',
            status: 'active'
          };
        }

        return {
          role: 'guest_user',
          status: 'terminated'
        };
      }
    }
  });
  const middleware = guard.requireSession();

  const missingSessionError = await runMiddleware(middleware, createMockRequest({
    headers: {}
  }));
  const invalidRegisteredError = await runMiddleware(middleware, createMockRequest({
    headers: {
      'x-session-id': 'session-invalid'
    }
  }));
  const invalidGuestError = await runMiddleware(middleware, createMockRequest({
    headers: {
      'x-guest-session-id': 'guest-invalid',
      'x-player-role': 'guest_user'
    }
  }));
  const missingGuestSessionIdError = await runMiddleware(middleware, createMockRequest({
    headers: {
      'x-player-role': 'guest_user'
    }
  }));

  const registeredRequest = createMockRequest({
    headers: {
      'x-session-id': 'session-valid'
    }
  });
  const registeredResult = await runMiddleware(middleware, registeredRequest);
  const guestRequest = createMockRequest({
    headers: {
      'x-guest-session-id': 'guest-valid',
      'x-player-role': 'guest_user'
    }
  });
  const guestResult = await runMiddleware(middleware, guestRequest);

  assert.equal(missingSessionError.errorCode, 'practice_session_invalid');
  assert.equal(invalidRegisteredError.errorCode, 'practice_session_invalid');
  assert.equal(invalidGuestError.errorCode, 'practice_session_invalid');
  assert.equal(missingGuestSessionIdError.errorCode, 'practice_session_invalid');
  assert.equal(registeredResult, null);
  assert.equal(registeredRequest.practiceActor.sessionKey, 'registered:session-valid');
  assert.equal(guestResult, null);
  assert.equal(guestRequest.practiceActor.sessionKey, 'guest:guest-valid');
});

test('submit connection service rethrows unexpected teammate evidence errors', async () => {
  const service = createSubmitConnectionService({
    chainProgressService: {
      applyAcceptedSubmission() {
        throw new Error('chain progress should not execute');
      }
    },
    clock: createClock(),
    completionResultService: {
      finalizeIfCompleted() {
        throw new Error('completion should not execute');
      }
    },
    nhlValidationGateway: {
      findTeammateEvidence() {
        throw new Error('unexpected gateway failure');
      },
      getPlayerById(playerId) {
        return {
          displayName: playerId,
          playerId
        };
      },
      resolveSubmittedPlayer() {
        return {
          canonicalPlayerId: 'player-b',
          resolutionStatus: 'resolved'
        };
      }
    },
    practiceRepository: {
      getAccessibleAttempt() {
        return {
          chainPlayerIds: ['player-a'],
          completionResult: null,
          currentPlayerId: 'player-a',
          practiceAttemptId: 'practice-1',
          status: 'active'
        };
      },
      updateAttempt() {
        throw new Error('repository update should not execute');
      }
    },
    rejectionEvaluationService: {
      evaluate() {
        throw new Error('rejection evaluation should not execute');
      }
    },
    submissionOutcomeTimingService: {
      record() {}
    }
  });

  await assert.rejects(
    service.submit({
      practiceAttemptId: 'practice-1',
      sessionKey: 'guest:guest-1',
      submittedPlayerText: 'Player B'
    }),
    /unexpected gateway failure/i
  );
});

test('submit connection service surfaces inactive attempts with a null completion payload when none exists', async () => {
  const service = createSubmitConnectionService({
    chainProgressService: {
      applyAcceptedSubmission(attempt) {
        return attempt;
      }
    },
    clock: createClock(),
    completionResultService: {
      finalizeIfCompleted() {
        return {
          didComplete: false
        };
      }
    },
    nhlValidationGateway: {
      findTeammateEvidence() {
        return {
          qualifyingCandidates: [{}]
        };
      },
      getPlayerById(playerId) {
        return {
          displayName: playerId,
          playerId
        };
      },
      resolveSubmittedPlayer() {
        return {
          canonicalPlayerId: 'player-b',
          resolutionStatus: 'resolved'
        };
      }
    },
    practiceRepository: {
      getAccessibleAttempt() {
        return {
          currentPlayerId: 'player-a',
          status: PRACTICE_ATTEMPT_STATUS.ABANDONED
        };
      },
      updateAttempt(attempt) {
        return attempt;
      }
    },
    rejectionEvaluationService: {
      evaluate() {
        return {
          kind: 'accepted'
        };
      }
    },
    submissionOutcomeTimingService: {
      record() {}
    }
  });

  await assert.rejects(
    service.submit({
      practiceAttemptId: 'practice-1',
      sessionKey: 'guest:guest-1',
      submittedPlayerText: 'Player B'
    }),
    (error) =>
      error instanceof ApiError &&
      error.errorCode === 'practice_attempt_not_active' &&
      error.details.completionResult === null &&
      error.details.status === PRACTICE_ATTEMPT_STATUS.ABANDONED
  );
});

test('practice search service reuses shared fuzzy search for active attempts and returns empty results otherwise', () => {
  const repository = createPlayerRelationshipRepository();
  seedPracticeRepository(repository);

  const playerSearchService = createPlayerSearchService({
    playerRelationshipRepository: repository
  });
  const searchPracticePlayersService = createSearchPracticePlayersService({
    playerSearchService,
    practiceRepository: {
      getAccessibleAttempt({ practiceAttemptId }) {
        if (practiceAttemptId === 'practice-inactive') {
          return {
            chainPlayerIds: ['player-a', 'player-b'],
            currentPlayerId: 'player-b',
            practiceAttemptId,
            status: PRACTICE_ATTEMPT_STATUS.COMPLETED
          };
        }

        return {
          chainPlayerIds: ['player-a'],
          currentPlayerId: 'player-a',
          practiceAttemptId,
          status: PRACTICE_ATTEMPT_STATUS.ACTIVE
        };
      }
    }
  });

  const activeResult = searchPracticePlayersService.search({
    practiceAttemptId: 'practice-active',
    query: 'player b',
    sessionKey: 'guest:guest-1'
  });
  const inactiveResult = searchPracticePlayersService.search({
    practiceAttemptId: 'practice-inactive',
    query: 'player c',
    sessionKey: 'guest:guest-1'
  });

  assert.equal(activeResult.candidates.length > 0, true);
  assert.equal(activeResult.candidates[0].canonicalPlayerId, 'player-b');
  assert.deepEqual(inactiveResult, {
    candidates: []
  });
});

test('submit connection service accepts a selected canonical player when dropdown selection is provided', async () => {
  const service = createSubmitConnectionService({
    chainProgressService: {
      applyAcceptedSubmission({ acceptedPlayerId, attempt }) {
        return {
          ...attempt,
          chainPlayerIds: [...attempt.chainPlayerIds, acceptedPlayerId],
          currentPlayerId: acceptedPlayerId,
          stepCount: attempt.stepCount + 1
        };
      }
    },
    clock: createClock(),
    completionResultService: {
      finalizeIfCompleted({ attempt }) {
        return {
          attempt,
          didComplete: false
        };
      }
    },
    nhlValidationGateway: {
      findTeammateEvidence() {
        return {
          qualifyingCandidates: [{}]
        };
      },
      getPlayerById(playerId) {
        return {
          displayName: playerId.toUpperCase(),
          playerId
        };
      },
      resolveSelectedPlayer({ submittedCanonicalPlayerId }) {
        return {
          canonicalPlayerId: submittedCanonicalPlayerId,
          resolutionStatus: 'resolved'
        };
      },
      resolveSubmittedPlayer() {
        throw new Error('text-only resolution should not run when a selected player is provided');
      }
    },
    practiceRepository: {
      getAccessibleAttempt() {
        return {
          chainPlayerIds: ['player-a'],
          completionResult: null,
          currentPlayerId: 'player-a',
          endPlayerId: 'player-c',
          practiceAttemptId: 'practice-1',
          startPlayerId: 'player-a',
          status: PRACTICE_ATTEMPT_STATUS.ACTIVE,
          stepCount: 0
        };
      },
      updateAttempt(_practiceAttemptId, updateAttempt) {
        return updateAttempt({
          chainPlayerIds: ['player-a'],
          completionResult: null,
          currentPlayerId: 'player-a',
          endPlayerId: 'player-c',
          practiceAttemptId: 'practice-1',
          startPlayerId: 'player-a',
          status: PRACTICE_ATTEMPT_STATUS.ACTIVE,
          stepCount: 0
        });
      }
    },
    rejectionEvaluationService: {
      evaluate({ identityResolution }) {
        return {
          canonicalPlayerId: identityResolution.canonicalPlayerId,
          kind: 'accepted'
        };
      }
    },
    submissionOutcomeTimingService: {
      record() {}
    }
  });

  const result = await service.submit({
    practiceAttemptId: 'practice-1',
    sessionKey: 'guest:guest-1',
    submittedCanonicalPlayerId: 'player-b',
    submittedPlayerText: 'Player B'
  });

  assert.equal(result.status, 200);
  assert.equal(result.body.currentPlayer.playerId, 'player-b');
  assert.equal(result.body.stepCount, 1);
});

test('practice search handler forwards the session-scoped query to the search service', () => {
  let capturedPayload = null;
  const handler = createSearchSinglePlayerPlayersHandler({
    searchPracticePlayersService: {
      search(payload) {
        capturedPayload = payload;
        return {
          candidates: [
            {
              canonicalPlayerId: 'player-b',
              displayName: 'Player B'
            }
          ]
        };
      }
    }
  });
  const request = {
    params: {
      practiceAttemptId: 'practice-1'
    },
    practiceActor: {
      sessionKey: 'guest:guest-1'
    },
    query: {
      limit: '5',
      q: 'player b'
    }
  };
  const response = createMockResponse();

  handler(request, response);

  assert.deepEqual(capturedPayload, {
    limit: '5',
    practiceAttemptId: 'practice-1',
    query: 'player b',
    sessionKey: 'guest:guest-1'
  });
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response._getJSONData(), {
    candidates: [
      {
        canonicalPlayerId: 'player-b',
        displayName: 'Player B'
      }
    ]
  });
});

test('practice search handler defaults a missing query string to empty text', () => {
  let capturedPayload = null;
  const handler = createSearchSinglePlayerPlayersHandler({
    searchPracticePlayersService: {
      search(payload) {
        capturedPayload = payload;
        return {
          candidates: []
        };
      }
    }
  });
  const response = createMockResponse();

  handler({
    params: {
      practiceAttemptId: 'practice-2'
    },
    practiceActor: {
      sessionKey: 'guest:guest-2'
    },
    query: {}
  }, response);

  assert.deepEqual(capturedPayload, {
    limit: undefined,
    practiceAttemptId: 'practice-2',
    query: '',
    sessionKey: 'guest:guest-2'
  });
  assert.equal(response.statusCode, 200);
});

test('submit connection service retries dependency-unavailable evidence until recovery before the window closes', async () => {
  const startedAtMs = new Date('2026-03-27T12:00:00.000Z').getTime();
  const clock = {
    currentTime: new Date(startedAtMs),
    advanceByMilliseconds(milliseconds) {
      this.currentTime = new Date(this.currentTime.getTime() + milliseconds);
      return this.currentTime;
    },
    now() {
      return new Date(this.currentTime);
    }
  };
  let findTeammateEvidenceCalls = 0;

  const service = createSubmitConnectionService({
    chainProgressService: {
      applyAcceptedSubmission({ acceptedPlayerId, attempt }) {
        return {
          ...attempt,
          chainPlayerIds: [...attempt.chainPlayerIds, acceptedPlayerId],
          currentPlayerId: acceptedPlayerId,
          stepCount: attempt.stepCount + 1
        };
      }
    },
    clock,
    completionResultService: {
      finalizeIfCompleted({ attempt }) {
        return {
          attempt,
          didComplete: false
        };
      }
    },
    dependencyRetryDelayMs: 500,
    nhlValidationGateway: {
      findTeammateEvidence() {
        findTeammateEvidenceCalls += 1;
        if (clock.now().getTime() < startedAtMs + 1500) {
          throw new ApiError({
            errorCode: 'nhl_validation_temporarily_unavailable',
            message: 'NHL validation is temporarily unavailable.',
            status: 503
          });
        }

        return {
          qualifyingCandidates: [{}]
        };
      },
      getPlayerById(playerId) {
        return {
          displayName: playerId.toUpperCase(),
          playerId
        };
      },
      resolveSubmittedPlayer() {
        return {
          canonicalPlayerId: 'player-b',
          resolutionStatus: 'resolved'
        };
      }
    },
    practiceRepository: {
      getAccessibleAttempt() {
        return {
          chainPlayerIds: ['player-a'],
          completionResult: null,
          currentPlayerId: 'player-a',
          endPlayerId: 'player-c',
          practiceAttemptId: 'practice-1',
          startPlayerId: 'player-a',
          status: PRACTICE_ATTEMPT_STATUS.ACTIVE,
          stepCount: 0
        };
      },
      updateAttempt(_practiceAttemptId, updateAttempt) {
        return updateAttempt({
          chainPlayerIds: ['player-a'],
          completionResult: null,
          currentPlayerId: 'player-a',
          endPlayerId: 'player-c',
          practiceAttemptId: 'practice-1',
          startPlayerId: 'player-a',
          status: PRACTICE_ATTEMPT_STATUS.ACTIVE,
          stepCount: 0
        });
      }
    },
    rejectionEvaluationService: {
      evaluate({ dependencyUnavailable, identityResolution }) {
        if (dependencyUnavailable) {
          return {
            kind: 'rejected',
            rejection: {
              body: {
                submissionOutcome: PRACTICE_SUBMISSION_OUTCOME.REJECTED_DEPENDENCY_UNAVAILABLE
              }
            }
          };
        }

        return {
          canonicalPlayerId: identityResolution.canonicalPlayerId,
          kind: 'accepted'
        };
      }
    },
    sleep: async (delayMs) => {
      clock.advanceByMilliseconds(delayMs);
    },
    submissionOutcomeTimingService: {
      record() {}
    }
  });

  const result = await service.submit({
    practiceAttemptId: 'practice-1',
    sessionKey: 'guest:guest-1',
    submittedPlayerText: 'Player B'
  });

  assert.equal(result.status, 200);
  assert.equal(result.body.submissionOutcome, 'accepted');
  assert.equal(result.body.currentPlayer.playerId, 'player-b');
  assert.equal(findTeammateEvidenceCalls, 4);
});

test('submit connection service finalizes dependency-unavailable outcomes at the retry-window boundary', async () => {
  const startedAtMs = new Date('2026-03-27T12:00:00.000Z').getTime();
  const clock = {
    currentTime: new Date(startedAtMs),
    advanceByMilliseconds(milliseconds) {
      this.currentTime = new Date(this.currentTime.getTime() + milliseconds);
      return this.currentTime;
    },
    now() {
      return new Date(this.currentTime);
    }
  };
  let updateAttemptCalls = 0;

  const service = createSubmitConnectionService({
    chainProgressService: {
      applyAcceptedSubmission() {
        throw new Error('chain progress should not execute for dependency-unavailable outcomes');
      }
    },
    clock,
    completionResultService: {
      finalizeIfCompleted() {
        throw new Error('completion should not execute for dependency-unavailable outcomes');
      }
    },
    dependencyRetryDelayMs: 1000,
    nhlValidationGateway: {
      findTeammateEvidence() {
        if (clock.now().getTime() <= startedAtMs + 2000) {
          throw new ApiError({
            errorCode: 'nhl_validation_temporarily_unavailable',
            message: 'NHL validation is temporarily unavailable.',
            status: 503
          });
        }

        return {
          qualifyingCandidates: [{}]
        };
      },
      resolveSubmittedPlayer() {
        return {
          canonicalPlayerId: 'player-b',
          resolutionStatus: 'resolved'
        };
      }
    },
    practiceRepository: {
      getAccessibleAttempt() {
        return {
          chainPlayerIds: ['player-a'],
          completionResult: null,
          currentPlayerId: 'player-a',
          practiceAttemptId: 'practice-1',
          status: PRACTICE_ATTEMPT_STATUS.ACTIVE
        };
      },
      updateAttempt() {
        updateAttemptCalls += 1;
        throw new Error('repository update should not execute');
      }
    },
    rejectionEvaluationService: {
      evaluate({ dependencyUnavailable }) {
        assert.equal(dependencyUnavailable, true);
        return {
          kind: 'rejected',
          rejection: {
            body: {
              submissionOutcome: PRACTICE_SUBMISSION_OUTCOME.REJECTED_DEPENDENCY_UNAVAILABLE
            },
            status: 503
          }
        };
      }
    },
    sleep: async (delayMs) => {
      clock.advanceByMilliseconds(delayMs);
    },
    submissionOutcomeTimingService: {
      record() {}
    }
  });

  const result = await service.submit({
    practiceAttemptId: 'practice-1',
    sessionKey: 'guest:guest-1',
    submittedPlayerText: 'Player B'
  });

  assert.equal(result.status, 503);
  assert.equal(result.body.submissionOutcome, 'rejected_dependency_unavailable');
  assert.equal(result.body.retryWindowMs, 2000);
  assert.equal(result.body.retryWindowClosed, true);
  assert.equal(result.body.feedbackLatencyMs, 2000);
  assert.equal(updateAttemptCalls, 0);
});

test('submit connection service finalizes dependency-unavailable outcomes before re-querying once the retry window has already elapsed', async () => {
  const startedAtMs = new Date('2026-03-27T12:00:00.000Z').getTime();
  const clock = {
    currentTime: new Date(startedAtMs),
    advanceByMilliseconds(milliseconds) {
      this.currentTime = new Date(this.currentTime.getTime() + milliseconds);
      return this.currentTime;
    },
    now() {
      return new Date(this.currentTime);
    }
  };
  let findTeammateEvidenceCalls = 0;

  const service = createSubmitConnectionService({
    chainProgressService: {
      applyAcceptedSubmission() {
        throw new Error('chain progress should not execute for dependency-unavailable outcomes');
      }
    },
    clock,
    completionResultService: {
      finalizeIfCompleted() {
        throw new Error('completion should not execute for dependency-unavailable outcomes');
      }
    },
    dependencyRetryDelayMs: 1500,
    nhlValidationGateway: {
      findTeammateEvidence() {
        findTeammateEvidenceCalls += 1;
        throw new ApiError({
          errorCode: 'nhl_validation_temporarily_unavailable',
          message: 'NHL validation is temporarily unavailable.',
          status: 503
        });
      },
      resolveSubmittedPlayer() {
        return {
          canonicalPlayerId: 'player-b',
          resolutionStatus: 'resolved'
        };
      }
    },
    practiceRepository: {
      getAccessibleAttempt() {
        return {
          chainPlayerIds: ['player-a'],
          completionResult: null,
          currentPlayerId: 'player-a',
          practiceAttemptId: 'practice-1',
          status: PRACTICE_ATTEMPT_STATUS.ACTIVE
        };
      },
      updateAttempt() {
        throw new Error('repository update should not execute');
      }
    },
    rejectionEvaluationService: {
      evaluate({ dependencyUnavailable }) {
        assert.equal(dependencyUnavailable, true);
        return {
          kind: 'rejected',
          rejection: {
            body: {
              submissionOutcome: PRACTICE_SUBMISSION_OUTCOME.REJECTED_DEPENDENCY_UNAVAILABLE
            },
            status: 503
          }
        };
      }
    },
    sleep: async (delayMs) => {
      clock.advanceByMilliseconds(delayMs + 1);
    },
    submissionOutcomeTimingService: {
      record() {}
    }
  });

  const result = await service.submit({
    practiceAttemptId: 'practice-1',
    sessionKey: 'guest:guest-1',
    submittedPlayerText: 'Player B'
  });

  assert.equal(result.status, 503);
  assert.equal(result.body.submissionOutcome, 'rejected_dependency_unavailable');
  assert.equal(result.body.retryWindowClosed, true);
  assert.equal(result.body.retryWindowMs, 2000);
  assert.equal(result.body.feedbackLatencyMs, 2001);
  assert.equal(findTeammateEvidenceCalls, 2);
});

test('practice submit handler normalizes missing submittedPlayerText to an empty string', async () => {
  let capturedPayload = null;
  const handler = createSubmitSinglePlayerConnectionHandler({
    submitConnectionService: {
      async submit(payload) {
        capturedPayload = payload;
        return {
          body: {
            ok: true
          },
          status: 200
        };
      }
    }
  });
  const request = {
    body: undefined,
    params: {
      practiceAttemptId: 'practice-1'
    },
    practiceActor: {
      sessionKey: 'guest:guest-1'
    }
  };
  const response = createMockResponse();

  await handler(request, response, () => {});

  assert.deepEqual(capturedPayload, {
    practiceAttemptId: 'practice-1',
    sessionKey: 'guest:guest-1',
    submittedCanonicalPlayerId: '',
    submittedPlayerText: ''
  });
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response._getJSONData(), {
    ok: true
  });
});

test('practice submit handler forwards async submission errors to next middleware', async () => {
  const expectedError = new Error('submission failed');
  const handler = createSubmitSinglePlayerConnectionHandler({
    submitConnectionService: {
      async submit() {
        throw expectedError;
      }
    }
  });

  const nextCalls = [];
  await handler(
    {
      body: {},
      params: {
        practiceAttemptId: 'practice-1'
      },
      practiceActor: {
        sessionKey: 'guest:guest-1'
      }
    },
    createMockResponse(),
    (error) => {
      nextCalls.push(error);
    }
  );

  assert.deepEqual(nextCalls, [expectedError]);
});

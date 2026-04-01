/* Purpose: Cover UC-35 validation helpers, middleware, and runtime edge cases for full backend coverage. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../src/api/error-handler.js';
import { TURN_REASON_CODE } from '../../src/api/errors/turnSubmissionErrors.js';
import { createMockRequest, createMockResponse } from '../helpers/mock-http.js';
import { createCanonicalPlayerRecord } from '../../src/models/canonical-player-record.js';
import { createPlayerRelationshipRepository } from '../../src/graph/player-relationship-repository.js';
import { createTeammateRelationshipRecord } from '../../src/models/teammate-relationship-record.js';
import { createMatchSubmissionAuthGuard } from '../../src/api/middleware/matchSubmissionAuthGuard.js';
import { createSubmissionsController } from '../../src/api/matches/submissionsController.js';
import { validateConnectionSubmissionRequest } from '../../src/api/schemas/connectionValidationSchemas.js';
import { createConnectionValidationPublisher } from '../../src/realtime/connectionValidationPublisher.js';
import { createConnectionValidationService } from '../../src/services/validation/connectionValidationService.js';
import { createMatchRuntimeService } from '../../src/services/validation/matchRuntimeService.js';
import { createNhlEvidenceLookupService } from '../../src/services/validation/nhlEvidenceLookupService.js';
import { createPlayerIdentityResolutionService } from '../../src/services/validation/playerIdentityResolutionService.js';
import {
  createValidationEvidenceService,
  sortEvidenceCandidates
} from '../../src/services/validation/validationEvidenceService.js';
import { createValidationLatencyMetricsService } from '../../src/services/validation/validationLatencyMetricsService.js';

function createClock(iso = '2026-03-15T18:00:00.000Z') {
  return {
    now() {
      return new Date(iso);
    }
  };
}

test('match runtime createMatch preserves a provided createdAt timestamp', () => {
  const runtime = createMatchRuntimeService({
    clock: createClock('2026-03-16T00:00:00.000Z')
  });

  const created = runtime.createMatch({
    createdAt: '2026-03-15T23:59:00.000Z',
    currentPlayerId: '8478402',
    matchId: 'match-created-at-explicit',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'player'
      }
    ],
    turnId: 'turn-1'
  });

  assert.equal(created.createdAt, '2026-03-15T23:59:00.000Z');
});

function seedRepository(repository) {
  const occurredAt = '2026-03-15T18:00:00.000Z';
  repository.upsertCanonicalPlayer(
    createCanonicalPlayerRecord({
      canonicalPlayerId: '8478402',
      displayName: 'Connor McDavid',
      lastGraphWriteAt: occurredAt,
      lastSourceUpdateAt: occurredAt,
      normalizedName: 'connor mcdavid'
    })
  );
  repository.upsertCanonicalPlayer(
    createCanonicalPlayerRecord({
      canonicalPlayerId: 'player-a',
      displayName: 'John Smith',
      lastGraphWriteAt: occurredAt,
      lastSourceUpdateAt: occurredAt,
      normalizedName: 'john smith'
    })
  );
  repository.upsertCanonicalPlayer(
    createCanonicalPlayerRecord({
      canonicalPlayerId: 'player-b',
      displayName: 'John Smith',
      lastGraphWriteAt: occurredAt,
      lastSourceUpdateAt: occurredAt,
      normalizedName: 'john smith'
    })
  );
  repository.upsertTeammateRelationship(
    createTeammateRelationshipRecord({
      batchId: 'batch-uc35',
      lastValidatedFromSourceAt: occurredAt,
      playerAId: '8478402',
      playerBId: 'player-a',
      sourceSnapshotId: 'snapshot-uc35',
      supportingGameId: '2025021999',
      supportingGameType: 'regular_season',
      supportingSeasonLabel: '2025-2026',
      supportingTeamId: '22'
    })
  );
}

test('connection submission schema reports missing and max-length validation errors', () => {
  const invalidResult = validateConnectionSubmissionRequest({
    submissionId: '  ',
    submittedPlayerText: 'x'.repeat(81)
  });
  const validResult = validateConnectionSubmissionRequest({
    submissionId: 'submission-1',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });

  assert.equal(invalidResult.isValid, false);
  assert.equal(invalidResult.fieldErrors.length, 2);
  assert.equal(validResult.isValid, true);
  assert.deepEqual(validResult.input, {
    submissionId: 'submission-1',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });
});

test('connection submission schema accepts valid optional canonical ids and rejects malformed values', () => {
  const validCanonicalResult = validateConnectionSubmissionRequest({
    submissionId: 'submission-2',
    submittedCanonicalPlayerId: '8475786',
    submittedPlayerText: 'Zach Hyman',
    turnId: 'turn-1'
  });
  const invalidCanonicalResult = validateConnectionSubmissionRequest({
    submissionId: 'submission-3',
    submittedCanonicalPlayerId: 'bad id!',
    submittedPlayerText: 'Zach Hyman',
    turnId: 'turn-1'
  });

  assert.equal(validCanonicalResult.isValid, true);
  assert.deepEqual(validCanonicalResult.input, {
    submissionId: 'submission-2',
    submittedCanonicalPlayerId: '8475786',
    submittedPlayerText: 'Zach Hyman',
    turnId: 'turn-1'
  });
  assert.equal(invalidCanonicalResult.isValid, false);
  assert.equal(
    invalidCanonicalResult.fieldErrors.some(
      (error) => error.field === 'submittedCanonicalPlayerId'
    ),
    true
  );
});

test('connection submission schema omits blank optional canonical ids and rejects non-string canonical ids', () => {
  const blankCanonicalResult = validateConnectionSubmissionRequest({
    submissionId: 'submission-blank-canonical',
    submittedCanonicalPlayerId: '   ',
    submittedPlayerText: 'Connor McDavid',
    turnId: 'turn-1'
  });
  const nonStringCanonicalResult = validateConnectionSubmissionRequest({
    submissionId: 'submission-numeric-canonical',
    submittedCanonicalPlayerId: 8478402,
    submittedPlayerText: 'Connor McDavid',
    turnId: 'turn-1'
  });

  assert.equal(blankCanonicalResult.isValid, true);
  assert.equal('submittedCanonicalPlayerId' in blankCanonicalResult.input, false);

  assert.equal(nonStringCanonicalResult.isValid, false);
  assert.equal(
    nonStringCanonicalResult.fieldErrors.some(
      (error) =>
        error.field === 'submittedCanonicalPlayerId' &&
        error.reason === 'invalid_field_type'
    ),
    true
  );
});

test('player identity resolution normalizes names and resolves one contextual candidate safely', () => {
  const repository = createPlayerRelationshipRepository();
  seedRepository(repository);
  const service = createPlayerIdentityResolutionService({
    playerRelationshipRepository: repository
  });

  const contextualResult = service.resolvePlayerIdentity({
    currentPlayerId: '8478402',
    occurredAt: '2026-03-15T18:00:00.000Z',
    submittedPlayerText: 'John-Smith'
  });
  const missingResult = service.resolvePlayerIdentity({
    currentPlayerId: '8478402',
    occurredAt: '2026-03-15T18:00:00.000Z',
    submittedPlayerText: 'Unknown Player'
  });

  assert.equal(service.normalizePlayerSearchText("John-Smith"), 'john smith');
  assert.equal(service.normalizePlayerSearchText(undefined), '');
  assert.equal(contextualResult.resolutionStatus, 'resolved');
  assert.equal(contextualResult.canonicalPlayerId, 'player-a');
  assert.equal(missingResult.resolutionStatus, 'not_found');
});

test('player identity resolution verifies selected canonical candidates against submitted text', () => {
  const repository = createPlayerRelationshipRepository();
  seedRepository(repository);
  const service = createPlayerIdentityResolutionService({
    playerRelationshipRepository: repository
  });

  const resolvedSelection = service.resolveSelectedCanonicalPlayer({
    currentPlayerId: '8478402',
    occurredAt: '2026-03-15T18:00:00.000Z',
    submittedCanonicalPlayerId: 'player-a',
    submittedPlayerText: 'John Smith'
  });
  const mismatchedSelection = service.resolveSelectedCanonicalPlayer({
    currentPlayerId: '8478402',
    occurredAt: '2026-03-15T18:00:00.000Z',
    submittedCanonicalPlayerId: 'player-a',
    submittedPlayerText: 'Connor McDavid'
  });
  const missingSelection = service.resolveSelectedCanonicalPlayer({
    currentPlayerId: '8478402',
    occurredAt: '2026-03-15T18:00:00.000Z',
    submittedCanonicalPlayerId: 'missing-player',
    submittedPlayerText: 'Unknown'
  });

  assert.equal(resolvedSelection.resolutionStatus, 'resolved');
  assert.equal(resolvedSelection.canonicalPlayerId, 'player-a');
  assert.equal(mismatchedSelection.resolutionStatus, 'text_mismatch');
  assert.equal(missingSelection.resolutionStatus, 'not_found');
});

test('player identity resolution skips malformed canonical records and rejects empty selected ids', () => {
  const service = createPlayerIdentityResolutionService({
    playerRelationshipRepository: {
      findRelationshipEvidence() {
        return [];
      },
      listCanonicalPlayers() {
        return [
          {
            canonicalPlayerId: '   ',
            displayName: 'Malformed Record',
            normalizedName: 'malformed record',
            sourceAttributes: {}
          },
          {
            canonicalPlayerId: 'valid-player',
            displayName: 'Valid Player',
            normalizedName: 'valid player',
            sourceAttributes: {}
          }
        ];
      }
    }
  });

  const emptySelection = service.resolveSelectedCanonicalPlayer({
    occurredAt: '2026-03-15T18:00:00.000Z',
    submittedCanonicalPlayerId: '   ',
    submittedPlayerText: 'Valid Player'
  });
  const resolved = service.resolvePlayerIdentity({
    currentPlayerId: 'current-player',
    occurredAt: '2026-03-15T18:00:00.000Z',
    submittedPlayerText: 'Valid Player'
  });

  assert.equal(emptySelection.resolutionStatus, 'not_found');
  assert.equal(emptySelection.canonicalPlayerId, '');
  assert.equal(resolved.resolutionStatus, 'resolved');
  assert.equal(resolved.canonicalPlayerId, 'valid-player');
});

test('player identity resolution tolerates invalid search revision payloads and skips blank normalized aliases', () => {
  const service = createPlayerIdentityResolutionService({
    playerRelationshipRepository: {
      findRelationshipEvidence() {
        return [];
      },
      getSearchRevisions() {
        return 'invalid-revision-payload';
      },
      listCanonicalPlayers() {
        return [
          {
            canonicalPlayerId: 'blank-name-player',
            displayName: '   ',
            normalizedName: '   ',
            sourceAttributes: {}
          }
        ];
      }
    }
  });

  const selectedResult = service.resolveSelectedCanonicalPlayer({
    occurredAt: '2026-03-15T18:00:00.000Z',
    submittedCanonicalPlayerId: 'blank-name-player',
    submittedPlayerText: 'Named Player'
  });
  const lookupResult = service.resolvePlayerIdentity({
    currentPlayerId: 'current-player',
    occurredAt: '2026-03-15T18:00:00.000Z',
    submittedPlayerText: 'Named Player'
  });

  assert.equal(selectedResult.resolutionStatus, 'text_mismatch');
  assert.equal(selectedResult.canonicalPlayerId, 'blank-name-player');
  assert.equal(lookupResult.resolutionStatus, 'not_found');
});

test('player identity resolution converts non-integer search revisions to null values', () => {
  let canonicalListReads = 0;
  const service = createPlayerIdentityResolutionService({
    playerRelationshipRepository: {
      findRelationshipEvidence() {
        return [];
      },
      getSearchRevisions() {
        return {
          canonicalPlayersRevision: '7',
          relationshipsRevision: Number.NaN
        };
      },
      listCanonicalPlayers() {
        canonicalListReads += 1;
        return [
          {
            canonicalPlayerId: 'player-revision-null',
            displayName: 'Revision Null',
            normalizedName: 'revision null',
            sourceAttributes: {}
          }
        ];
      }
    }
  });

  const firstResolution = service.resolveSelectedCanonicalPlayer({
    occurredAt: '2026-03-15T18:00:00.000Z',
    submittedCanonicalPlayerId: 'player-revision-null',
    submittedPlayerText: 'Revision Null'
  });
  const secondResolution = service.resolveSelectedCanonicalPlayer({
    occurredAt: '2026-03-15T18:00:01.000Z',
    submittedCanonicalPlayerId: 'player-revision-null',
    submittedPlayerText: 'Revision Null'
  });

  assert.equal(firstResolution.resolutionStatus, 'resolved');
  assert.equal(secondResolution.resolutionStatus, 'resolved');
  assert.equal(canonicalListReads, 1);
});

test('player identity resolution enriches ambiguous candidates with contextual season and team metadata', () => {
  const repository = createPlayerRelationshipRepository();
  seedRepository(repository);
  repository.upsertTeammateRelationship(
    createTeammateRelationshipRecord({
      batchId: 'batch-uc35',
      lastValidatedFromSourceAt: '2026-03-15T18:00:00.000Z',
      playerAId: '8478402',
      playerBId: 'player-b',
      sourceSnapshotId: 'snapshot-uc35',
      supportingGameId: '2024021999',
      supportingGameType: 'regular_season',
      supportingSeasonLabel: '2024-2025',
      supportingTeamId: '10'
    })
  );
  const service = createPlayerIdentityResolutionService({
    playerRelationshipRepository: repository
  });

  const ambiguousResult = service.resolvePlayerIdentity({
    currentPlayerId: '8478402',
    occurredAt: '2026-03-15T18:00:00.000Z',
    submittedPlayerText: 'John Smith'
  });

  assert.equal(ambiguousResult.resolutionStatus, 'ambiguous_blocked');
  assert.equal(ambiguousResult.candidates.length, 2);
  assert.deepEqual(
    ambiguousResult.candidates.map((candidate) => ({
      canonicalPlayerId: candidate.canonicalPlayerId,
      seasonLabel: candidate.seasonLabel,
      teamDisplayName: candidate.teamDisplayName
    })),
    [
      {
        canonicalPlayerId: 'player-a',
        seasonLabel: '2025-2026',
        teamDisplayName: 'Edmonton Oilers'
      },
      {
        canonicalPlayerId: 'player-b',
        seasonLabel: '2024-2025',
        teamDisplayName: 'Toronto Maple Leafs'
      }
    ]
  );
});

test('player identity resolution falls back to evidence source team labels when team ids are unknown', () => {
  const service = createPlayerIdentityResolutionService({
    playerRelationshipRepository: {
      findRelationshipEvidence({ playerAId, playerBId }) {
        const candidateId = playerAId === 'current-player' ? playerBId : playerAId;

        if (candidateId === 'candidate-display-name') {
          return [
            {
              sourceAttributes: {
                teamDisplayName: 'Fallback Team Name'
              },
              supportingGameId: '2025000101',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: 'unknown-team-id'
            }
          ];
        }

        if (candidateId === 'candidate-team-abbrev') {
          return [
            {
              sourceAttributes: {
                teamAbbrev: 'FTN'
              },
              supportingGameId: '2025000102',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2024-2025',
              supportingTeamId: 'unknown-team-id'
            }
          ];
        }

        if (candidateId === 'candidate-no-fallback') {
          return [
            {
              sourceAttributes: {},
              supportingGameId: '2025000103',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2023-2024',
              supportingTeamId: 'unknown-team-id'
            }
          ];
        }

        return [];
      },
      listCanonicalPlayers() {
        return [
          {
            canonicalPlayerId: 'current-player',
            displayName: 'Current Player',
            normalizedName: 'current player',
            sourceAttributes: {}
          },
          {
            canonicalPlayerId: 'candidate-display-name',
            displayName: 'John Smith',
            normalizedName: 'john smith',
            sourceAttributes: {}
          },
          {
            canonicalPlayerId: 'candidate-team-abbrev',
            displayName: 'John Smith',
            normalizedName: 'john smith',
            sourceAttributes: {}
          },
          {
            canonicalPlayerId: 'candidate-no-fallback',
            displayName: 'John Smith',
            normalizedName: 'john smith',
            sourceAttributes: {}
          }
        ];
      }
    }
  });

  const result = service.resolvePlayerIdentity({
    currentPlayerId: 'current-player',
    occurredAt: '2026-03-15T18:00:00.000Z',
    submittedPlayerText: 'John Smith'
  });
  const candidatesById = new Map(result.candidates.map((candidate) => [candidate.canonicalPlayerId, candidate]));

  assert.equal(result.resolutionStatus, 'ambiguous_blocked');
  assert.equal(candidatesById.get('candidate-display-name')?.teamDisplayName, 'Fallback Team Name');
  assert.equal(candidatesById.get('candidate-team-abbrev')?.teamDisplayName, 'FTN');
  assert.equal(candidatesById.get('candidate-no-fallback')?.teamDisplayName, undefined);
});

test('player identity resolution sorts contextual evidence by season then team then game-type then game-id', () => {
  const service = createPlayerIdentityResolutionService({
    playerRelationshipRepository: {
      findRelationshipEvidence({ playerAId, playerBId }) {
        const candidateId = playerAId === 'current-player' ? playerBId : playerAId;

        if (candidateId === 'candidate-season-diff') {
          return [
            {
              supportingGameId: '2025000002',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '',
              supportingTeamId: '22'
            },
            {
              supportingGameId: '2025000001',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '22'
            }
          ];
        }

        if (candidateId === 'candidate-team-diff') {
          return [
            {
              supportingGameId: '2024000002',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2024-2025',
              supportingTeamId: '22'
            },
            {
              supportingGameId: '2024000001',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2024-2025',
              supportingTeamId: '10'
            }
          ];
        }

        if (candidateId === 'candidate-game-type-diff') {
          return [
            {
              supportingGameId: '2023000002',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2023-2024',
              supportingTeamId: '22'
            },
            {
              supportingGameId: '2023000001',
              supportingGameType: 'playoff',
              supportingSeasonLabel: '2023-2024',
              supportingTeamId: '22'
            }
          ];
        }

        if (candidateId === 'candidate-game-id-diff') {
          return [
            {
              supportingGameId: '2022000002',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: 'playoffs',
              supportingTeamId: '22'
            },
            {
              supportingGameId: '2022000001',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: 'playoffs',
              supportingTeamId: '22'
            }
          ];
        }

        return [];
      },
      listCanonicalPlayers() {
        return [
          {
            canonicalPlayerId: 'candidate-season-diff',
            displayName: 'Casey Jones',
            normalizedName: 'casey jones',
            sourceAttributes: {}
          },
          {
            canonicalPlayerId: 'candidate-team-diff',
            displayName: 'Casey Jones',
            normalizedName: 'casey jones',
            sourceAttributes: {}
          },
          {
            canonicalPlayerId: 'candidate-game-type-diff',
            displayName: 'Casey Jones',
            normalizedName: 'casey jones',
            sourceAttributes: {}
          },
          {
            canonicalPlayerId: 'candidate-game-id-diff',
            displayName: 'Casey Jones',
            normalizedName: 'casey jones',
            sourceAttributes: {}
          }
        ];
      }
    }
  });

  const result = service.resolvePlayerIdentity({
    currentPlayerId: 'current-player',
    occurredAt: '2026-03-15T18:00:00.000Z',
    submittedPlayerText: 'Casey Jones'
  });
  const candidatesById = new Map(result.candidates.map((candidate) => [candidate.canonicalPlayerId, candidate]));

  assert.equal(result.resolutionStatus, 'ambiguous_blocked');
  assert.equal(candidatesById.get('candidate-season-diff')?.seasonLabel, '2025-2026');
  assert.equal(candidatesById.get('candidate-team-diff')?.teamDisplayName, 'Toronto Maple Leafs');
  assert.equal(candidatesById.get('candidate-game-type-diff')?.seasonLabel, '2023-2024');
  assert.equal(candidatesById.get('candidate-game-id-diff')?.seasonLabel, 'playoffs');
});

test('player identity resolution ties identical context by supporting game id ordering', () => {
  const service = createPlayerIdentityResolutionService({
    playerRelationshipRepository: {
      findRelationshipEvidence() {
        return [
          {
            supportingGameId: '2021000002',
            supportingGameType: 'regular_season',
            supportingSeasonLabel: '2021-2022',
            supportingTeamId: '22'
          },
          {
            supportingGameId: '2021000001',
            supportingGameType: 'regular_season',
            supportingSeasonLabel: '2021-2022',
            supportingTeamId: '22'
          }
        ];
      },
      listCanonicalPlayers() {
        return [
          {
            canonicalPlayerId: 'candidate-game-id-only',
            displayName: 'Taylor Hall',
            normalizedName: 'taylor hall',
            sourceAttributes: {}
          }
        ];
      }
    }
  });

  const result = service.resolvePlayerIdentity({
    currentPlayerId: 'current-player',
    occurredAt: '2026-03-15T18:00:00.000Z',
    submittedPlayerText: 'Taylor Hall'
  });

  assert.equal(result.resolutionStatus, 'resolved');
  assert.equal(result.canonicalPlayerId, 'candidate-game-id-only');
});

test('player identity resolution covers contextual fallback normalization for game type, game id, and season label', () => {
  const service = createPlayerIdentityResolutionService({
    playerRelationshipRepository: {
      findRelationshipEvidence({ playerAId, playerBId }) {
        const candidateId = playerAId === 'current-player' ? playerBId : playerAId;

        if (candidateId === 'candidate-game-type-fallback') {
          return [
            {
              supportingGameId: '2021000002',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: 'playoffs',
              supportingTeamId: '22'
            },
            {
              supportingGameId: '2021000001',
              supportingGameType: '   ',
              supportingSeasonLabel: 'playoffs',
              supportingTeamId: '22'
            }
          ];
        }

        if (candidateId === 'candidate-game-id-fallback') {
          return [
            {
              supportingGameId: '2020000002',
              supportingGameType: ' ',
              supportingSeasonLabel: 'playoffs',
              supportingTeamId: '22'
            },
            {
              supportingGameId: '   ',
              supportingGameType: '',
              supportingSeasonLabel: 'playoffs',
              supportingTeamId: '22'
            }
          ];
        }

        if (candidateId === 'candidate-season-label-fallback') {
          return [
            {
              supportingGameId: '2019000001',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '   ',
              supportingTeamId: '22'
            }
          ];
        }

        return [];
      },
      listCanonicalPlayers() {
        return [
          {
            canonicalPlayerId: 'candidate-game-type-fallback',
            displayName: 'Game Type Candidate',
            normalizedName: 'game type candidate',
            sourceAttributes: {}
          },
          {
            canonicalPlayerId: 'candidate-game-id-fallback',
            displayName: 'Game Id Candidate',
            normalizedName: 'game id candidate',
            sourceAttributes: {}
          },
          {
            canonicalPlayerId: 'candidate-season-label-fallback',
            displayName: 'Season Label Candidate',
            normalizedName: 'season label candidate',
            sourceAttributes: {}
          }
        ];
      }
    }
  });

  const gameTypeResult = service.resolvePlayerIdentity({
    currentPlayerId: 'current-player',
    occurredAt: '2026-03-15T18:00:00.000Z',
    submittedPlayerText: 'Game Type Candidate'
  });
  const gameIdResult = service.resolvePlayerIdentity({
    currentPlayerId: 'current-player',
    occurredAt: '2026-03-15T18:00:00.000Z',
    submittedPlayerText: 'Game Id Candidate'
  });
  const seasonLabelResult = service.resolvePlayerIdentity({
    currentPlayerId: 'current-player',
    occurredAt: '2026-03-15T18:00:00.000Z',
    submittedPlayerText: 'Season Label Candidate'
  });

  assert.equal(gameTypeResult.resolutionStatus, 'resolved');
  assert.equal(gameTypeResult.canonicalPlayerId, 'candidate-game-type-fallback');
  assert.equal(gameIdResult.resolutionStatus, 'resolved');
  assert.equal(gameIdResult.canonicalPlayerId, 'candidate-game-id-fallback');
  assert.equal(seasonLabelResult.resolutionStatus, 'resolved');
  assert.equal(seasonLabelResult.canonicalPlayerId, 'candidate-season-label-fallback');
});

test('player identity resolution normalizes blank team, game type, and game id tie-break values', () => {
  const service = createPlayerIdentityResolutionService({
    playerRelationshipRepository: {
      findRelationshipEvidence() {
        return [
          {
            supportingGameId: ' ',
            supportingGameType: ' ',
            supportingSeasonLabel: '2021-2022',
            supportingTeamId: ' '
          },
          {
            supportingGameId: '2021000001',
            supportingGameType: '\t',
            supportingSeasonLabel: '2021-2022',
            supportingTeamId: ''
          },
          {
            supportingGameId: '',
            supportingGameType: '',
            supportingSeasonLabel: '2021-2022',
            supportingTeamId: '   '
          }
        ];
      },
      listCanonicalPlayers() {
        return [
          {
            canonicalPlayerId: 'candidate-blank-tiebreakers',
            displayName: 'Blank Tie Breaker',
            normalizedName: 'blank tie breaker',
            sourceAttributes: {}
          }
        ];
      }
    }
  });

  const result = service.resolvePlayerIdentity({
    currentPlayerId: 'current-player',
    occurredAt: '2026-03-15T18:00:00.000Z',
    submittedPlayerText: 'Blank Tie Breaker'
  });

  assert.equal(result.resolutionStatus, 'resolved');
  assert.equal(result.canonicalPlayerId, 'candidate-blank-tiebreakers');
});

test('nhl evidence lookup uses overrides, filters non-qualifying candidates, and surfaces outages', () => {
  const repository = createPlayerRelationshipRepository();
  seedRepository(repository);
  const service = createNhlEvidenceLookupService({
    graphIngestionService: {
      getValidationReadMode() {
        return 'current_query_ready_state';
      }
    },
    playerRelationshipRepository: repository
  });

  service.setEvidenceOverride({
    candidates: [
      {
        qualifies: false,
        supportingGameId: 'game-1',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      },
      {
        qualifies: true,
        supportingGameId: 'game-2',
        supportingGameType: 'playoff',
        supportingSeasonLabel: '2024-2025',
        supportingTeamId: '22'
      }
    ],
    currentPlayerId: '8478402',
    submittedCanonicalPlayerId: 'player-a'
  });

  const lookupResult = service.lookupEvidence({
    currentPlayerId: '8478402',
    submittedCanonicalPlayerId: 'player-a'
  });

  assert.equal(lookupResult.candidates.length, 2);
  assert.equal(lookupResult.qualifyingCandidates.length, 1);

  service.clearOverrides();
  service.setEvidenceOverride({
    candidates: [
      {
        supportingGameType: 'preseason',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: ' '
      }
    ],
    currentPlayerId: '8478402',
    submittedCanonicalPlayerId: 'player-a'
  });
  const normalizedFallbackResult = service.lookupEvidence({
    currentPlayerId: '8478402',
    submittedCanonicalPlayerId: 'player-a'
  });
  assert.equal(normalizedFallbackResult.candidates[0].candidateId.includes('candidate-1'), true);
  assert.equal(normalizedFallbackResult.qualifyingCandidates.length, 0);

  service.setFailureMode({
    dependencyName: 'nhl_data_store'
  });

  assert.throws(
    () =>
      service.lookupEvidence({
        currentPlayerId: '8478402',
        submittedCanonicalPlayerId: 'player-a'
      }),
    /temporarily unavailable/u
  );

  service.clearOverrides();
  service.setFailureMode({
    currentPlayerId: '8478402',
    dependencyName: 'evidence_lookup_service',
    submittedCanonicalPlayerId: 'player-a'
  });
  assert.throws(
    () =>
      service.lookupEvidence({
        currentPlayerId: '8478402',
        submittedCanonicalPlayerId: 'player-a'
      }),
    /temporarily unavailable/u
  );
});

test('validation evidence and latency metrics keep deterministic accepted evidence and summary counts', () => {
  const clock = createClock();
  const evidenceService = createValidationEvidenceService({ clock });
  const metricsService = createValidationLatencyMetricsService();

  const evidenceReference = evidenceService.recordAcceptedEvidence({
    acceptedPlayerId: '8477934',
    currentPlayerId: '8478402',
    qualifyingCandidates: [
      {
        supportingGameId: '2025021042',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      },
      {
        supportingGameId: '2025022042',
        supportingGameType: 'playoff',
        supportingSeasonLabel: '2024-2025',
        supportingTeamId: '22'
      }
    ],
    submissionId: 'submission-accepted'
  });
  metricsService.recordOutcome({
    outcome: 'accepted',
    receivedAt: '2026-03-15T18:00:00.000Z',
    submissionId: 'submission-accepted',
    validatedAt: '2026-03-15T18:00:01.250Z'
  });
  metricsService.recordOutcome({
    outcome: 'validation_unavailable',
    receivedAt: '2026-03-15T18:00:00.000Z',
    submissionId: 'submission-unavailable',
    validatedAt: '2026-03-15T18:00:01.250Z'
  });

  assert.equal(evidenceService.findBySubmissionId('missing-submission'), null);
  assert.equal(evidenceReference.teamDisplayName, 'Edmonton Oilers');
  assert.equal(evidenceReference.seasonLabel, '2024-2025');
  assert.equal(evidenceService.getTeamDisplayName('999'), null);
  assert.equal(
    evidenceService.recordAcceptedEvidence({
      acceptedPlayerId: '999999',
      currentPlayerId: '8478402',
      qualifyingCandidates: [
        {
          supportingGameId: 'game-unknown-team',
          supportingGameType: 'regular_season',
          supportingSeasonLabel: '2025-2026',
          supportingTeamId: '999'
        }
      ],
      submissionId: 'submission-unknown-team'
    }).teamDisplayName,
    null
  );
  evidenceService.recordAcceptedEvidence({
    acceptedPlayerId: 'repeat-1',
    currentPlayerId: '8478402',
    qualifyingCandidates: [
      {
        supportingGameId: 'same-game',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      },
      {
        supportingGameId: 'same-game',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      }
    ],
    submissionId: 'submission-same-order'
  });
  assert.equal(evidenceService.listEvidenceReferences().length, 3);
  assert.equal(
    sortEvidenceCandidates(
      {
        supportingGameId: 'game-2',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: null
      },
      {
        supportingGameId: 'game-1',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      }
    ) < 0,
    true
  );
  assert.equal(
    sortEvidenceCandidates(
      {
        supportingGameId: 'game-2',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: null,
        supportingTeamId: '22'
      },
      {
        supportingGameId: 'game-1',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      }
    ) < 0,
    true
  );
  assert.equal(
    sortEvidenceCandidates(
      {
        supportingGameId: 'game-2',
        supportingGameType: null,
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      },
      {
        supportingGameId: 'game-1',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      }
    ) < 0,
    true
  );
  assert.equal(
    sortEvidenceCandidates(
      {
        supportingGameId: null,
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      },
      {
        supportingGameId: 'game-1',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      }
    ) < 0,
    true
  );
  assert.equal(
    sortEvidenceCandidates(
      {
        supportingGameId: 'game-1',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      },
      {
        supportingGameId: 'game-1',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: null
      }
    ) > 0,
    true
  );
  assert.equal(
    sortEvidenceCandidates(
      {
        supportingGameId: 'game-1',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      },
      {
        supportingGameId: 'game-1',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: null,
        supportingTeamId: '22'
      }
    ) > 0,
    true
  );
  assert.equal(
    sortEvidenceCandidates(
      {
        supportingGameId: 'game-1',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      },
      {
        supportingGameId: 'game-1',
        supportingGameType: null,
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      }
    ) > 0,
    true
  );
  assert.equal(
    sortEvidenceCandidates(
      {
        supportingGameId: 'game-1',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      },
      {
        supportingGameId: null,
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      }
    ) > 0,
    true
  );
  assert.equal(
    sortEvidenceCandidates(
      {
        supportingGameId: 'game-1',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      },
      {
        supportingGameId: 'game-1',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      }
    ),
    0
  );
  assert.equal(metricsService.listMeasurements().length, 1);
  assert.deepEqual(metricsService.summarize(), {
    attemptCount: 1,
    thresholdMilliseconds: 2000,
    withinThresholdCount: 1,
    withinThresholdRate: 1
  });
  assert.deepEqual(createValidationLatencyMetricsService().summarize(), {
    attemptCount: 0,
    thresholdMilliseconds: 2000,
    withinThresholdCount: 0,
    withinThresholdRate: 0
  });
});

test('validation publisher notifies subscribers and match runtime enforces duplicate submission safety', () => {
  const publisher = createConnectionValidationPublisher();
  const runtime = createMatchRuntimeService({
    clock: createClock()
  });

  runtime.createMatch({
    currentPlayerId: '8478402',
    matchId: 'match-uc35',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      },
      {
        accountId: 'account-2',
        participantId: 'participant-2',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });

  const recordedEvents = [];
  const unsubscribe = publisher.subscribe('match-uc35', (payload) => {
    recordedEvents.push(payload);
  });
  runtime.registerSubmission({
    matchId: 'match-uc35',
    participantId: 'participant-1',
    submissionId: 'submission-1',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });

  assert.throws(
    () =>
      runtime.registerSubmission({
        matchId: 'match-uc35',
        participantId: 'participant-1',
        submissionId: 'submission-1',
        submittedPlayerText: 'Leon Draisaitl',
        turnId: 'turn-1'
      }),
    /already pending/u
  );

  runtime.finalizeSubmission({
    eventPayload: {
      submissionId: 'submission-1',
      validationStatus: 'accepted'
    },
    matchId: 'match-uc35',
    outcome: 'accepted',
    response: {
      body: {
        submissionId: 'submission-1',
        validationStatus: 'accepted'
      },
      status: 202
    },
    submissionId: 'submission-1'
  });
  assert.throws(
    () =>
      runtime.finalizeSubmission({
        eventPayload: null,
        matchId: 'match-uc35',
        outcome: 'validation_unavailable',
        response: {
          body: {
            submissionId: 'submission-1',
            validationStatus: 'validation_unavailable'
          },
          status: 503
        },
        submissionId: 'submission-1'
      }),
    /contradictory/u
  );

  publisher.publishValidationResult({
    matchId: 'match-uc35',
    payload: {
      submissionId: 'submission-1',
      validationStatus: 'accepted'
    }
  });
  unsubscribe();
  publisher.publishValidationResult({
    matchId: 'match-uc35',
    payload: {
      submissionId: 'submission-2',
      validationStatus: 'accepted'
    }
  });
  publisher.clear();

  assert.equal(recordedEvents.length, 1);
  assert.equal(publisher.listPublishedEvents('match-uc35').length, 0);
});

test('match submission auth guard accepts registered, guest, and admin evidence viewers', async () => {
  const runtime = createMatchRuntimeService({
    clock: createClock()
  });
  runtime.createMatch({
    currentPlayerId: '8478402',
    matchId: 'match-guard',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-registered',
        role: 'registered_user'
      },
      {
        guestSessionId: 'guest-1',
        participantId: 'participant-guest',
        role: 'guest_user'
      }
    ],
    turnId: 'turn-1'
  });

  const guard = createMatchSubmissionAuthGuard({
    authenticatedSessionModel: {
      findById(sessionId) {
        return sessionId === 'session-1'
          ? {
              accountId: 'account-1',
              role: 'registered_user',
              status: 'active'
            }
          : null;
      }
    },
    guestSessionModel: {
      findById(sessionId) {
        return sessionId === 'guest-1'
          ? {
              role: 'guest_user',
              status: 'active'
            }
          : null;
      }
    },
    matchRuntimeService: runtime
  });

  const registeredRequest = createMockRequest({
    headers: {
      'x-match-participant-id': 'participant-registered',
      'x-session-id': 'session-1'
    }
  });
  registeredRequest.params = {
    matchId: 'match-guard'
  };
  await new Promise((resolve, reject) => {
    guard.requireActiveParticipant()(registeredRequest, createMockResponse(), (error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });

  const guestRequest = createMockRequest({
    headers: {
      'x-guest-session-id': 'guest-1',
      'x-match-participant-id': 'participant-guest',
      'x-player-role': 'guest_user'
    }
  });
  guestRequest.params = {
    matchId: 'match-guard'
  };
  await new Promise((resolve, reject) => {
    guard.requireActiveParticipant()(guestRequest, createMockResponse(), (error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });

  const adminRequest = createMockRequest({
    headers: {
      'x-player-role': 'admin'
    }
  });
  adminRequest.params = {
    matchId: 'match-guard'
  };
  await new Promise((resolve, reject) => {
    guard.requireEvidenceViewer()(adminRequest, createMockResponse(), (error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });

  const invalidRequest = createMockRequest({
    headers: {
      'x-match-participant-id': 'participant-registered'
    }
  });
  invalidRequest.params = {
    matchId: 'match-guard'
  };
  await assert.rejects(
    () =>
      new Promise((resolve, reject) => {
        guard.requireActiveParticipant()(invalidRequest, createMockResponse(), (error) => {
          if (error) {
            reject(error);
            return;
          }
          resolve();
        });
      }),
    /valid match session is required/u
  );

  const missingParticipantRequest = createMockRequest({
    headers: {
      'x-session-id': 'session-1'
    }
  });
  missingParticipantRequest.params = {
    matchId: 'match-guard'
  };
  await assert.rejects(
    () =>
      new Promise((resolve, reject) => {
        guard.requireActiveParticipant()(missingParticipantRequest, createMockResponse(), (error) => {
          if (error) {
            reject(error);
            return;
          }
          resolve();
        });
      }),
    /participant identifier is required/u
  );

  const invalidEvidenceViewerRequest = createMockRequest({
    headers: {
      'x-session-id': 'missing-session'
    }
  });
  invalidEvidenceViewerRequest.params = {
    matchId: 'match-guard'
  };
  await assert.rejects(
    () =>
      new Promise((resolve, reject) => {
        guard.requireEvidenceViewer()(invalidEvidenceViewerRequest, createMockResponse(), (error) => {
          if (error) {
            reject(error);
            return;
          }
          resolve();
        });
      }),
    /valid registered match session is required/u
  );

  const invalidGuestEvidenceViewerRequest = createMockRequest({
    headers: {
      'x-guest-session-id': 'missing-guest',
      'x-player-role': 'guest_user'
    }
  });
  invalidGuestEvidenceViewerRequest.params = {
    matchId: 'match-guard'
  };
  await assert.rejects(
    () =>
      new Promise((resolve, reject) => {
        guard.requireEvidenceViewer()(
          invalidGuestEvidenceViewerRequest,
          createMockResponse(),
          (error) => {
            if (error) {
              reject(error);
              return;
            }
            resolve();
          }
        );
      }),
    /valid guest match session is required/u
  );

  const guestRoleWithoutSessionRequest = createMockRequest({
    headers: {
      'x-player-role': 'guest_user'
    }
  });
  guestRoleWithoutSessionRequest.params = {
    matchId: 'match-guard'
  };
  await assert.rejects(
    () =>
      new Promise((resolve, reject) => {
        guard.requireEvidenceViewer()(guestRoleWithoutSessionRequest, createMockResponse(), (error) => {
          if (error) {
            reject(error);
            return;
          }
          resolve();
        });
      }),
    /valid guest match session is required/u
  );
});

test('submissions controller surfaces invalid payloads and service exceptions through next', async () => {
  const controller = createSubmissionsController({
    connectionValidationService: {
      submitConnection() {
        throw new Error('service boom');
      }
    }
  });

  const invalidRequest = {
    body: {},
    matchParticipant: {
      participantId: 'participant-1'
    },
    params: {
      matchId: 'match-1'
    }
  };

  await assert.rejects(
    () =>
      new Promise((resolve, reject) => {
        controller.submit(invalidRequest, createMockResponse(), (error) => {
          if (error) {
            reject(error);
            return;
          }
          resolve();
        });
      }),
    /request is invalid/u
  );

  const validRequest = {
    body: {
      submissionId: 'submission-1',
      submittedPlayerText: 'Leon Draisaitl',
      turnId: 'turn-1'
    },
    matchParticipant: {
      participantId: 'participant-1'
    },
    params: {
      matchId: 'match-1'
    }
  };

  await assert.rejects(
    () =>
      new Promise((resolve, reject) => {
        controller.submit(validRequest, createMockResponse(), (error) => {
          if (error) {
            reject(error);
            return;
          }
          resolve();
        });
      }),
    /service boom/u
  );
});

test('match runtime and validation service cover replay, forbidden, not-found, and upstream error branches', () => {
  const clock = createClock();
  const runtime = createMatchRuntimeService({ clock });
  const evidenceService = createValidationEvidenceService({ clock });
  const publisher = createConnectionValidationPublisher();
  const metrics = createValidationLatencyMetricsService();

  assert.equal(runtime.getMatch('missing-match'), null);
  assert.equal(runtime.getSubmission('missing-match', 'submission'), null);
  assert.deepEqual(runtime.listMatches(), []);
  assert.deepEqual(runtime.listSubmissions('missing-match'), []);
  assert.throws(
    () =>
      runtime.createMatch({
        currentPlayerId: '8478402',
        matchId: ' ',
        participants: [
          {
            accountId: 'account-1',
            participantId: 'participant-1',
            role: 'registered_user'
          }
        ],
        turnId: 'turn-1'
      }),
    /matchId must be a non-empty string/u
  );
  assert.throws(
    () =>
      runtime.createMatch({
        currentPlayerId: '8478402',
        matchId: 'invalid-match',
        participants: [],
        turnId: 'turn-1'
      }),
    /participants must contain at least one active participant/u
  );
  assert.throws(
    () =>
      runtime.createMatch({
        currentPlayerId: null,
        matchId: 'invalid-current-player-id-type',
        participants: [
          {
            accountId: 'account-1',
            participantId: 'participant-1',
            role: 'registered_user'
          }
        ],
        turnId: 'turn-1'
      }),
    /currentPlayerId must be a string/u
  );

  runtime.createMatch({
    activeTurnParticipantId: 'missing-participant',
    currentPlayerId: '8478402',
    matchId: 'match-runtime',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      },
      {
        accountId: 'account-2',
        participantId: 'participant-2',
        role: 'registered_user'
      }
    ],
    status: 'inactive',
    turnId: 'turn-1'
  });

  assert.throws(
    () =>
      runtime.assertSubmissionContext({
        matchId: 'missing-match',
        participantId: 'participant-1',
        turnId: 'turn-1'
      }),
    /No active match exists/u
  );
  assert.throws(
    () =>
      runtime.assertSubmissionContext({
        matchId: 'match-runtime',
        participantId: 'participant-3',
        turnId: 'turn-1'
      }),
    /not an active participant/u
  );
  assert.throws(
    () =>
      runtime.assertSubmissionContext({
        matchId: 'match-runtime',
        participantId: 'participant-1',
        turnId: 'turn-1'
      }),
    /only allowed in active matches/u
  );

  runtime.createMatch({
    activeTurnParticipantId: 'participant-2',
    currentPlayerId: '8478402',
    matchId: 'match-runtime-active',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      },
      {
        accountId: 'account-2',
        participantId: 'participant-2',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });
  assert.throws(
    () =>
      runtime.assertSubmissionContext({
        matchId: 'match-runtime-active',
        participantId: 'participant-1',
        turnId: 'turn-1'
      }),
    /active turn may submit/u
  );
  assert.throws(
    () =>
      runtime.assertSubmissionContext({
        matchId: 'match-runtime-active',
        participantId: 'participant-2',
        turnId: 'turn-stale'
      }),
    (error) =>
      error instanceof ApiError &&
      error.message.includes('no longer current') &&
      error.details.expectedTurnId === 'turn-1'
  );
  runtime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    eliminatedParticipantIds: ['participant-1'],
    matchId: 'match-runtime-eliminated',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      },
      {
        accountId: 'account-2',
        participantId: 'participant-2',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });
  assert.throws(
    () =>
      runtime.assertSubmissionContext({
        matchId: 'match-runtime-eliminated',
        participantId: 'participant-1',
        turnId: 'turn-1'
      }),
    (error) => error instanceof ApiError && error.errorCode === 'participant_eliminated'
  );
  assert.throws(
    () =>
      runtime.authorizeParticipantActor({
        actor: {
          accountId: 'wrong-account',
          role: 'registered_user'
        },
        matchId: 'match-runtime-active',
        participantId: 'participant-1'
      }),
    /supplied session does not match/u
  );

  runtime.registerSubmission({
    matchId: 'match-runtime-active',
    participantId: 'participant-2',
    submissionId: 'submission-runtime',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });
  runtime.finalizeSubmission({
    eventPayload: null,
    matchId: 'match-runtime-active',
    outcome: 'accepted',
    response: {
      body: {
        submissionId: 'submission-runtime',
        validationStatus: 'accepted'
      },
      status: 202
    },
    submissionId: 'submission-runtime'
  });
  assert.equal(
    runtime.registerSubmission({
      matchId: 'match-runtime-active',
      participantId: 'participant-2',
      submissionId: 'submission-runtime',
      submittedPlayerText: 'Leon Draisaitl',
      turnId: 'turn-1'
    }).response.status,
    202
  );
  assert.throws(
    () =>
      runtime.registerSubmission({
        matchId: 'match-runtime-active',
        participantId: 'participant-1',
        submissionId: 'submission-runtime',
        submittedPlayerText: 'Leon Draisaitl',
        turnId: 'turn-1'
      }),
    /scoped to the original participant/u
  );
  runtime.registerSubmission({
    matchId: 'match-runtime-active',
    participantId: 'participant-2',
    submissionId: 'submission-runtime-null-response',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });
  assert.equal(
    runtime.finalizeSubmission({
      eventPayload: null,
      matchId: 'match-runtime-active',
      outcome: 'accepted',
      response: null,
      submissionId: 'submission-runtime-null-response'
    }).response,
    null
  );
  assert.throws(
    () =>
      runtime.finalizeSubmission({
        eventPayload: null,
        matchId: 'match-runtime-active',
        outcome: 'accepted',
        response: {
          body: {},
          status: 202
        },
        submissionId: 'missing-submission'
      }),
    /No submission exists/u
  );
  assert.throws(
    () =>
      runtime.resolveEvidenceViewer({
        actor: {
          accountId: 'account-1',
          role: 'registered_user'
        },
        matchId: 'match-runtime-active',
        participantId: 'participant-1',
        submissionId: 'submission-runtime'
      }),
    /submitting participant may review/u
  );
  assert.equal(
    runtime.updateAcceptedMatchState({
      acceptedPlayerId: '8477934',
      evaluatedAt: '2026-03-15T18:00:01.000Z',
      matchId: 'match-runtime'
    }).turnId,
    'turn-2'
  );
  assert.deepEqual(
    runtime
      .listSubmissions('match-runtime-active')
      .map((submission) => submission.submissionId)
      .sort(),
    ['submission-runtime', 'submission-runtime-null-response']
  );

  const service = createConnectionValidationService({
    clock,
    connectionValidationPublisher: publisher,
    matchRuntimeService: runtime,
    nhlEvidenceLookupService: {
      lookupEvidence() {
        throw new Error('lookup boom');
      }
    },
    playerIdentityResolutionService: {
      resolvePlayerIdentity({ submittedPlayerText }) {
        if (submittedPlayerText === 'Ambiguous Player') {
          return {
            resolvedAt: '2026-03-15T18:00:00.000Z',
            resolutionStatus: 'ambiguous_blocked'
          };
        }

        if (submittedPlayerText === 'Unknown Player') {
          return {
            candidatePlayerIds: [],
            resolutionStatus: 'not_found'
          };
        }

        return {
          canonicalPlayerId: '8477934',
          resolutionStatus: 'resolved'
        };
      }
    },
    validationEvidenceService: evidenceService,
    validationLatencyMetricsService: metrics
  });

  runtime.createMatch({
    currentPlayerId: '8478402',
    matchId: 'match-service',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });
  runtime.createMatch({
    currentPlayerId: '8478402',
    matchId: 'match-service-replay',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });
  runtime.registerSubmission({
    matchId: 'match-service-replay',
    participantId: 'participant-1',
    submissionId: 'submission-replay',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });
  runtime.finalizeSubmission({
    eventPayload: null,
    matchId: 'match-service-replay',
    outcome: 'accepted',
    response: {
      body: {
        submissionId: 'submission-replay',
        validationStatus: 'accepted'
      },
      status: 202
    },
    submissionId: 'submission-replay'
  });

  const notFoundResponse = service.submitConnection({
    matchId: 'match-service',
    participantId: 'participant-1',
    submissionId: 'submission-not-found',
    submittedPlayerText: 'Unknown Player',
    turnId: 'turn-1'
  });
  const ambiguousResponse = service.submitConnection({
    matchId: 'match-service',
    participantId: 'participant-1',
    submissionId: 'submission-ambiguous-default',
    submittedPlayerText: 'Ambiguous Player',
    turnId: 'turn-1'
  });

  assert.equal(notFoundResponse.status, 409);
  assert.equal(notFoundResponse.body.canonicalPlayerId, undefined);
  assert.deepEqual(ambiguousResponse.body.disambiguation.candidates, []);
  assert.equal(
    service.submitConnection({
      matchId: 'match-service-replay',
      participantId: 'participant-1',
      submissionId: 'submission-replay',
      submittedPlayerText: 'Leon Draisaitl',
      turnId: 'turn-1'
    }).status,
    202
  );
  assert.throws(
    () =>
      service.submitConnection({
        matchId: 'match-service',
        participantId: 'participant-1',
        submissionId: 'submission-lookup-error',
        submittedPlayerText: 'Leon Draisaitl',
        turnId: 'turn-1'
      }),
    /lookup boom/u
  );
  runtime.createMatch({
    currentPlayerId: '8478402',
    matchId: 'match-service-evidence',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });
  runtime.registerSubmission({
    matchId: 'match-service-evidence',
    participantId: 'participant-1',
    submissionId: 'submission-nonaccepted',
    submittedPlayerText: 'Unknown Player',
    turnId: 'turn-1'
  });
  runtime.finalizeSubmission({
    eventPayload: null,
    matchId: 'match-service-evidence',
    outcome: 'rejected_no_evidence',
    response: {
      body: {
        submissionId: 'submission-nonaccepted',
        validationStatus: 'rejected_no_evidence'
      },
      status: 409
    },
    submissionId: 'submission-nonaccepted'
  });
  runtime.registerSubmission({
    matchId: 'match-service-evidence',
    participantId: 'participant-1',
    submissionId: 'submission-accepted-no-evidence',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });
  runtime.finalizeSubmission({
    eventPayload: null,
    matchId: 'match-service-evidence',
    outcome: 'accepted',
    response: {
      body: {
        submissionId: 'submission-accepted-no-evidence',
        validationStatus: 'accepted'
      },
      status: 202
    },
    submissionId: 'submission-accepted-no-evidence'
  });

  assert.throws(
    () =>
      service.getEvidenceReference({
        actor: {
          accountId: 'account-1',
          role: 'registered_user'
        },
        matchId: 'match-service-evidence',
        participantId: 'participant-1',
        submissionId: 'submission-nonaccepted'
      }),
    /only available for accepted submissions/u
  );
  assert.throws(
    () =>
      service.getEvidenceReference({
        actor: {
          accountId: 'account-1',
          role: 'registered_user'
        },
        matchId: 'match-service-evidence',
        participantId: 'participant-1',
        submissionId: 'submission-accepted-no-evidence'
      }),
    /No evidence reference exists/u
  );
});

test('validation service accepted path covers default metadata no-ops without changing accepted responses', () => {
  const clock = createClock();
  const evidenceService = createValidationEvidenceService({ clock });
  const metrics = createValidationLatencyMetricsService();

  const runtimeWithDefaultChannel = createMatchRuntimeService({ clock });
  runtimeWithDefaultChannel.createMatch({
    currentPlayerId: '8478402',
    matchId: 'match-default-channel',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });

  const serviceWithDefaultChannel = createConnectionValidationService({
    clock,
    connectionExplanationService: {
      recordAcceptedConnectionExplanation() {
        return {
          submissionId: 'submission-default-channel'
        };
      }
    },
    connectionMetadataService: {
      recordAcceptedConnectionMetadata() {
        return {
          metadataSnapshotId: 'snapshot-1',
          submissionId: 'submission-default-channel'
        };
      }
    },
    connectionValidationPublisher: createConnectionValidationPublisher(),
    matchRuntimeService: runtimeWithDefaultChannel,
    nhlEvidenceLookupService: {
      lookupEvidence() {
        return {
          qualifyingCandidates: [
            {
              supportingGameId: '2025021042',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '22'
            }
          ]
        };
      }
    },
    playerIdentityResolutionService: {
      resolvePlayerIdentity() {
        return {
          canonicalPlayerId: '8477934',
          resolutionStatus: 'resolved'
        };
      }
    },
    validationEvidenceService: evidenceService,
    validationLatencyMetricsService: metrics
  });

  const responseWithDefaultChannel = serviceWithDefaultChannel.submitConnection({
    matchId: 'match-default-channel',
    participantId: 'participant-1',
    submissionId: 'submission-default-channel',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });

  assert.equal(responseWithDefaultChannel.status, 202);
  assert.equal(
    responseWithDefaultChannel.body.connectionMetadata.metadataSnapshotId,
    'snapshot-1'
  );
  assert.equal(
    responseWithDefaultChannel.body.connectionExplanation.submissionId,
    'submission-default-channel'
  );

  const runtimeWithDefaultMetadataService = createMatchRuntimeService({ clock });
  runtimeWithDefaultMetadataService.createMatch({
    currentPlayerId: '8478402',
    matchId: 'match-default-metadata',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });

  const serviceWithDefaultMetadataService = createConnectionValidationService({
    clock,
    connectionValidationPublisher: createConnectionValidationPublisher(),
    matchRuntimeService: runtimeWithDefaultMetadataService,
    nhlEvidenceLookupService: {
      lookupEvidence() {
        return {
          qualifyingCandidates: [
            {
              supportingGameId: '2025021043',
              supportingGameType: 'playoff',
              supportingSeasonLabel: '2024-2025',
              supportingTeamId: '22'
            }
          ]
        };
      }
    },
    playerIdentityResolutionService: {
      resolvePlayerIdentity() {
        return {
          canonicalPlayerId: '8477934',
          resolutionStatus: 'resolved'
        };
      }
    },
    validationEvidenceService: evidenceService,
    validationLatencyMetricsService: metrics
  });

  const responseWithDefaultMetadataService = serviceWithDefaultMetadataService.submitConnection({
    matchId: 'match-default-metadata',
    participantId: 'participant-1',
    submissionId: 'submission-default-metadata',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });

  assert.equal(responseWithDefaultMetadataService.status, 202);
  assert.equal(responseWithDefaultMetadataService.body.connectionMetadata, null);
});

test('validation service rejects submissions that would reuse an exhausted team/year connection', () => {
  const clock = createClock();
  const runtime = createMatchRuntimeService({ clock });
  const evidenceService = createValidationEvidenceService({ clock });
  const metadataRecords = new Map();

  runtime.createMatch({
    currentPlayerId: '8478402',
    matchId: 'match-usage-limit',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });

  const service = createConnectionValidationService({
    clock,
    connectionExplanationService: {
      getStoredRecord() {
        return null;
      },
      recordAcceptedConnectionExplanation({ submissionId }) {
        return {
          submissionId
        };
      }
    },
    connectionMetadataService: {
      getStoredRecord(submissionId) {
        return metadataRecords.get(submissionId) ?? null;
      },
      recordAcceptedConnectionMetadata({
        acceptedPlayerId,
        evidenceReference,
        qualifyingCandidates,
        submissionId,
        matchId,
        turnId
      }) {
        const record = {
          alternateContexts: [...qualifyingCandidates]
            .slice(1)
            .map((candidate) => ({
              gameType: candidate.supportingGameType,
              seasonLabel: candidate.supportingSeasonLabel,
              teamDisplayName: evidenceService.getTeamDisplayName(candidate.supportingTeamId),
              teamId: candidate.supportingTeamId
            })),
          snapshot: {
            acceptedPlayerId,
            gameType: evidenceReference.gameType,
            matchId,
            seasonLabel: evidenceReference.seasonLabel,
            submissionId,
            teamDisplayName: evidenceReference.teamDisplayName,
            teamId: evidenceReference.teamId,
            turnId
          }
        };

        metadataRecords.set(submissionId, record);
        return {
          primaryMetadata: {
            gameType: evidenceReference.gameType,
            seasonLabel: evidenceReference.seasonLabel,
            teamDisplayName: evidenceReference.teamDisplayName,
            teamId: evidenceReference.teamId
          },
          submissionId
        };
      }
    },
    connectionValidationPublisher: createConnectionValidationPublisher(),
    matchRuntimeService: runtime,
    playerIdentityResolutionService: {
      resolvePlayerIdentity() {
        return {
          canonicalPlayerId: '8477934',
          resolutionStatus: 'resolved'
        };
      }
    },
    teammateValidationService: {
      findTeammateEvidence() {
        return {
          qualifyingCandidates: [
            {
              supportingGameId: '2025021042',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '22'
            }
          ],
          unsupportedLeagueCandidates: []
        };
      }
    },
    turnDuplicateService: {
      findDuplicate() {
        return null;
      }
    },
    validationEvidenceService: evidenceService,
    validationLatencyMetricsService: createValidationLatencyMetricsService()
  });

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const currentMatch = runtime.getMatch('match-usage-limit');
    const acceptedResponse = service.submitConnection({
      matchId: 'match-usage-limit',
      participantId: 'participant-1',
      submissionId: `submission-usage-${attempt}`,
      submittedPlayerText: 'Leon Draisaitl',
      turnId: currentMatch.turnId
    });

    assert.equal(acceptedResponse.status, 202);
  }

  const currentMatch = runtime.getMatch('match-usage-limit');
  const rejectedResponse = service.submitConnection({
    matchId: 'match-usage-limit',
    participantId: 'participant-1',
    submissionId: 'submission-usage-4',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: currentMatch.turnId
  });

  assert.equal(rejectedResponse.status, 409);
  assert.equal(
    rejectedResponse.body.errors[0].reasonCode,
    TURN_REASON_CODE.CONNECTION_USAGE_LIMIT_REACHED
  );
  assert.match(rejectedResponse.body.errors[0].message, /already been used 3 times/i);
  assert.match(rejectedResponse.body.errors[0].nextStep, /only be used 3 times per match/i);
});

test('validation service default turn channel tolerates paused accepted outcomes without explicit pause publisher injection', () => {
  const clock = createClock();
  const runtime = createMatchRuntimeService({ clock });
  const evidenceService = createValidationEvidenceService({ clock });
  const metrics = createValidationLatencyMetricsService();

  runtime.createMatch({
    currentPlayerId: '8478402',
    matchId: 'match-default-channel-paused',
    participants: [
      {
        accountId: 'account-1',
        isConnected: false,
        participantId: 'participant-1',
        role: 'registered_user'
      },
      {
        accountId: 'account-2',
        isConnected: false,
        participantId: 'participant-2',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });

  const service = createConnectionValidationService({
    clock,
    connectionValidationPublisher: createConnectionValidationPublisher(),
    matchRuntimeService: runtime,
    nhlEvidenceLookupService: {
      lookupEvidence() {
        return {
          qualifyingCandidates: [
            {
              supportingGameId: '2025021042',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '22'
            }
          ]
        };
      }
    },
    playerIdentityResolutionService: {
      resolvePlayerIdentity() {
        return {
          canonicalPlayerId: '8477934',
          resolutionStatus: 'resolved'
        };
      }
    },
    validationEvidenceService: evidenceService,
    validationLatencyMetricsService: metrics
  });

  const response = service.submitConnection({
    matchId: 'match-default-channel-paused',
    participantId: 'participant-1',
    submissionId: 'submission-default-channel-paused',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });

  assert.equal(response.status, 202);
  assert.equal(response.body.turnAdvanced, false);
});

test('match runtime default advance pauses when all participants are disconnected', () => {
  const runtime = createMatchRuntimeService({
    clock: createClock()
  });

  runtime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-runtime-paused-default',
    participants: [
      {
        accountId: 'account-1',
        isConnected: false,
        participantId: 'participant-1',
        role: 'registered_user'
      },
      {
        accountId: 'account-2',
        isConnected: false,
        participantId: 'participant-2',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });

  const snapshotAfter = runtime.updateAcceptedMatchState({
    acceptedPlayerId: '8477934',
    evaluatedAt: '2026-03-15T18:00:01.000Z',
    matchId: 'match-runtime-paused-default'
  });

  assert.equal(snapshotAfter.paused, true);
  assert.equal(snapshotAfter.nextParticipantId, null);
  assert.deepEqual(snapshotAfter.skippedParticipantIds, []);
  assert.equal(runtime.getMatch('match-runtime-paused-default').status, 'paused');
});

test('validation service default ambiguous resolver accepts selected candidate and skips turn-state publish when latest match is missing', () => {
  const clock = createClock();
  const runtime = createMatchRuntimeService({ clock });
  const turnEvents = [];
  const service = createConnectionValidationService({
    clock,
    connectionValidationPublisher: createConnectionValidationPublisher(),
    matchRuntimeService: runtime,
    nhlEvidenceLookupService: {
      lookupEvidence() {
        return {
          qualifyingCandidates: [
            {
              supportingGameId: '2025021042',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '22'
            }
          ]
        };
      }
    },
    playerIdentityResolutionService: {
      resolvePlayerIdentity() {
        return {
          canonicalPlayerId: 'unused-for-resolve-ambiguous',
          resolutionStatus: 'resolved'
        };
      }
    },
    turnChannel: {
      publishTurnAdvance() {
        turnEvents.push('advance');
      },
      publishTurnState() {
        turnEvents.push('state');
      },
      publishValidationResult() {
        turnEvents.push('validation');
      }
    },
    validationEvidenceService: createValidationEvidenceService({ clock }),
    validationLatencyMetricsService: createValidationLatencyMetricsService()
  });

  runtime.createMatch({
    currentPlayerId: '8478402',
    matchId: 'match-default-ambiguous-resolve',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });
  runtime.registerSubmission({
    matchId: 'match-default-ambiguous-resolve',
    participantId: 'participant-1',
    submissionId: 'submission-ambiguous-resolve',
    submittedPlayerText: 'John Smith',
    turnId: 'turn-1'
  });
  runtime.finalizeSubmission({
    eventPayload: {
      disambiguation: {
        candidates: [
          {
            candidateId: 'player-candidate-1',
            displayName: 'John Smith'
          }
        ]
      },
      participantId: 'participant-1',
      stateChanged: false,
      submissionId: 'submission-ambiguous-resolve',
      turnAdvanced: false,
      validationStatus: 'ambiguous'
    },
    matchId: 'match-default-ambiguous-resolve',
    outcome: 'blocked_ambiguous_identity',
    response: {
      body: {
        disambiguation: {
          candidates: [
            {
              candidateId: 'player-candidate-1',
              displayName: 'John Smith'
            }
          ]
        },
        stateChanged: false,
        submissionId: 'submission-ambiguous-resolve',
        turnAdvanced: false,
        validationStatus: 'ambiguous'
      },
      status: 200
    },
    submissionId: 'submission-ambiguous-resolve'
  });

  const originalGetMatch = runtime.getMatch;
  runtime.getMatch = () => null;
  const response = service.resolveAmbiguousSubmission({
    candidateId: 'player-candidate-1',
    matchId: 'match-default-ambiguous-resolve',
    participantId: 'participant-1',
    submissionId: 'submission-ambiguous-resolve'
  });
  runtime.getMatch = originalGetMatch;

  assert.equal(response.status, 202);
  assert.equal(response.body.canonicalPlayerId, 'player-candidate-1');
  assert.deepEqual(turnEvents, ['validation']);
});

test('validation service uses default unavailable retry context when NHL lookup is temporarily unavailable', () => {
  const clock = createClock();
  const runtime = createMatchRuntimeService({ clock });
  runtime.createMatch({
    currentPlayerId: '8478402',
    matchId: 'match-default-unavailable-context',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });

  const service = createConnectionValidationService({
    clock,
    connectionValidationPublisher: createConnectionValidationPublisher(),
    matchRuntimeService: runtime,
    nhlEvidenceLookupService: {
      lookupEvidence() {
        throw new ApiError({
          errorCode: TURN_REASON_CODE.NHL_VALIDATION_TEMPORARILY_UNAVAILABLE,
          message: 'Validation data source is temporarily unavailable.',
          status: 503
        });
      }
    },
    playerIdentityResolutionService: {
      resolvePlayerIdentity() {
        return {
          canonicalPlayerId: '8477934',
          resolutionStatus: 'resolved'
        };
      }
    },
    validationEvidenceService: createValidationEvidenceService({ clock }),
    validationLatencyMetricsService: createValidationLatencyMetricsService()
  });

  const response = service.submitConnection({
    matchId: 'match-default-unavailable-context',
    participantId: 'participant-1',
    submissionId: 'submission-default-unavailable-context',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });

  assert.equal(response.status, 503);
  assert.equal(response.body.validationStatus, 'validation_unavailable');
  assert.deepEqual(response.body.retryContext, {
    reasonCode: TURN_REASON_CODE.NHL_VALIDATION_TEMPORARILY_UNAVAILABLE,
    retryMode: 'auto_retry_then_manual',
    stateExpectation: 'match_progress_unchanged'
  });
});

test('validation service default disambiguation resolver handles missing and matching candidate ids', () => {
  const clock = createClock();
  const runtime = createMatchRuntimeService({ clock });
  runtime.createMatch({
    currentPlayerId: '8478402',
    matchId: 'match-default-disambiguation-resolver',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });

  const service = createConnectionValidationService({
    clock,
    connectionValidationPublisher: createConnectionValidationPublisher(),
    matchRuntimeService: runtime,
    nhlEvidenceLookupService: {
      lookupEvidence() {
        return {
          qualifyingCandidates: [
            {
              supportingGameId: '2025021042',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '22'
            }
          ]
        };
      }
    },
    playerIdentityResolutionService: {
      resolvePlayerIdentity() {
        return {
          canonicalPlayerId: '8477934',
          resolutionStatus: 'resolved'
        };
      }
    },
    validationEvidenceService: createValidationEvidenceService({ clock }),
    validationLatencyMetricsService: createValidationLatencyMetricsService()
  });

  function seedBlockedAmbiguousSubmission(submissionId) {
    const activeTurnId = runtime.getMatch('match-default-disambiguation-resolver').turnId;
    runtime.registerSubmission({
      matchId: 'match-default-disambiguation-resolver',
      participantId: 'participant-1',
      submissionId,
      submittedPlayerText: 'John Smith',
      turnId: activeTurnId
    });
    runtime.finalizeSubmission({
      eventPayload: {
        disambiguation: {
          candidates: [
            {
              candidateId: 'player-candidate-1',
              displayName: 'John Smith'
            }
          ]
        },
        participantId: 'participant-1',
        stateChanged: false,
        submissionId,
        turnAdvanced: false,
        validationStatus: 'ambiguous'
      },
      matchId: 'match-default-disambiguation-resolver',
      outcome: 'blocked_ambiguous_identity',
      response: {
        body: {
          disambiguation: {
            candidates: [
              {
                candidateId: 'player-candidate-1',
                displayName: 'John Smith'
              }
            ]
          },
          stateChanged: false,
          submissionId,
          turnAdvanced: false,
          validationStatus: 'ambiguous'
        },
        status: 200
      },
      submissionId
    });
  }

  seedBlockedAmbiguousSubmission('submission-ambiguous-missing');
  const missingSelectionResponse = service.resolveAmbiguousSubmission({
    candidateId: 'missing-candidate',
    matchId: 'match-default-disambiguation-resolver',
    participantId: 'participant-1',
    submissionId: 'submission-ambiguous-missing'
  });
  assert.equal(missingSelectionResponse.status, 409);
  assert.equal(missingSelectionResponse.body.validationStatus, 'rejected');

  seedBlockedAmbiguousSubmission('submission-ambiguous-found');
  const foundSelectionResponse = service.resolveAmbiguousSubmission({
    candidateId: 'player-candidate-1',
    matchId: 'match-default-disambiguation-resolver',
    participantId: 'participant-1',
    submissionId: 'submission-ambiguous-found'
  });
  assert.equal(foundSelectionResponse.status, 202);
  assert.equal(foundSelectionResponse.body.canonicalPlayerId, 'player-candidate-1');

  runtime.registerSubmission({
    matchId: 'match-default-disambiguation-resolver',
    participantId: 'participant-1',
    submissionId: 'submission-ambiguous-no-disambiguation',
    submittedPlayerText: 'John Smith',
    turnId: runtime.getMatch('match-default-disambiguation-resolver').turnId
  });
  runtime.finalizeSubmission({
    eventPayload: {
      participantId: 'participant-1',
      stateChanged: false,
      submissionId: 'submission-ambiguous-no-disambiguation',
      turnAdvanced: false,
      validationStatus: 'ambiguous'
    },
    matchId: 'match-default-disambiguation-resolver',
    outcome: 'blocked_ambiguous_identity',
    response: {
      body: {
        stateChanged: false,
        submissionId: 'submission-ambiguous-no-disambiguation',
        turnAdvanced: false,
        validationStatus: 'ambiguous'
      },
      status: 200
    },
    submissionId: 'submission-ambiguous-no-disambiguation'
  });

  const missingDisambiguationPayloadResponse = service.resolveAmbiguousSubmission({
    candidateId: 'any-candidate',
    matchId: 'match-default-disambiguation-resolver',
    participantId: 'participant-1',
    submissionId: 'submission-ambiguous-no-disambiguation'
  });
  assert.equal(missingDisambiguationPayloadResponse.status, 409);
  assert.equal(missingDisambiguationPayloadResponse.body.validationStatus, 'rejected');
});

test('match runtime rejects blocked-ambiguity transitions to disallowed outcomes', () => {
  const runtime = createMatchRuntimeService({
    clock: createClock()
  });

  runtime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-runtime-disallowed-transition',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });
  runtime.registerSubmission({
    matchId: 'match-runtime-disallowed-transition',
    participantId: 'participant-1',
    submissionId: 'submission-disallowed-transition',
    submittedPlayerText: 'John Smith',
    turnId: 'turn-1'
  });
  runtime.finalizeSubmission({
    eventPayload: {
      submissionId: 'submission-disallowed-transition',
      validationStatus: 'ambiguous'
    },
    matchId: 'match-runtime-disallowed-transition',
    outcome: 'blocked_ambiguous_identity',
    response: {
      body: {
        submissionId: 'submission-disallowed-transition',
        validationStatus: 'ambiguous'
      },
      status: 200
    },
    submissionId: 'submission-disallowed-transition'
  });

  assert.throws(
    () =>
      runtime.finalizeSubmission({
        eventPayload: null,
        matchId: 'match-runtime-disallowed-transition',
        outcome: 'timeout',
        response: {
          body: {
            submissionId: 'submission-disallowed-transition',
            validationStatus: 'timeout'
          },
          status: 409
        },
        submissionId: 'submission-disallowed-transition'
      }),
    /contradictory/u
  );
});

test('player relationship repository derives a stable fallback relationship id when callers omit one', () => {
  const repository = createPlayerRelationshipRepository();

  const stored = repository.upsertTeammateRelationship({
    batchId: 'batch-fallback-key',
    lastValidatedFromSourceAt: '2026-03-15T18:00:00.000Z',
    playerAId: 'player-b',
    playerBId: 'player-a',
    sourceSnapshotId: 'snapshot-fallback-key',
    supportingGameId: '2025000001',
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '2025-2026',
    supportingTeamId: '22'
  });

  assert.equal(
    stored.relationshipId,
    'player-b::player-a::22::2025-2026::2025000001::regular_season'
  );
});

test('match runtime advanceTurnWithoutSubmission rejects inactive matches and spectators', () => {
  const runtime = createMatchRuntimeService({
    clock: createClock()
  });

  runtime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-runtime-inactive-advance',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    status: 'completed',
    turnId: 'turn-1'
  });
  assert.throws(
    () =>
      runtime.advanceTurnWithoutSubmission({
        matchId: 'match-runtime-inactive-advance',
        participantId: 'participant-1'
      }),
    (error) => error instanceof ApiError && error.errorCode === 'match_not_active'
  );

  runtime.createMatch({
    activeTurnParticipantId: 'spectator-1',
    currentPlayerId: '8478402',
    matchId: 'match-runtime-spectator-advance',
    participants: [
      {
        participantId: 'spectator-1',
        role: 'spectator'
      }
    ],
    turnId: 'turn-1'
  });
  assert.throws(
    () =>
      runtime.advanceTurnWithoutSubmission({
        matchId: 'match-runtime-spectator-advance',
        participantId: 'spectator-1'
      }),
    (error) => error instanceof ApiError && error.errorCode === 'match_submission_forbidden'
  );
});

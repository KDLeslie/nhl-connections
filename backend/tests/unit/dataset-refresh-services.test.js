/* Purpose: Cover UC-38 repository, service, retry, classifier, and binding branches with focused unit tests. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createCandidateDatasetService } from '../../src/services/datasetRefresh/candidateDatasetService.js';
import { createDatasetPublicationService } from '../../src/services/datasetRefresh/datasetPublicationService.js';
import { createDatasetRefreshMetricsService } from '../../src/services/datasetRefresh/datasetRefreshMetricsService.js';
import { createDatasetVersionRepository } from '../../src/services/datasetRefresh/datasetVersionRepository.js';
import { createRefreshRunAuditService } from '../../src/services/datasetRefresh/refreshRunAuditService.js';
import { createRefreshRetryPolicy } from '../../src/services/datasetRefresh/refreshRetryPolicy.js';
import { createRefreshRunRepository } from '../../src/services/datasetRefresh/refreshRunRepository.js';
import { createSourceFailureClassifier } from '../../src/services/datasetRefresh/sourceFailureClassifier.js';
import { createSourceIngestionClient } from '../../src/services/datasetRefresh/sourceIngestionClient.js';
import { createSourceNormalizationService } from '../../src/services/datasetRefresh/sourceNormalizationService.js';
import {
  areEquivalentForReplacementPersistence,
  chunkRecords,
  createPlayerRelationshipRepository
} from '../../src/graph/player-relationship-repository.js';
import { createDatasetBindingService } from '../../src/validation/datasetVersion/datasetBindingService.js';
import { createMatchValidationBindingRepository } from '../../src/validation/datasetVersion/matchValidationBindingRepository.js';
import {
  createMatchValidationBinding,
  MATCH_VALIDATION_BINDING_STATUSES
} from '../../src/models/datasetRefresh/index.js';
import {
  createScheduledRefreshPayload,
  createSourceRecord
} from '../helpers/dataset-refresh-fixtures.js';
import { createFakeClock } from '../helpers/test-app.js';

test('scheduled dataset publication uses bulk relationship upsert when available', async () => {
  const clock = createFakeClock('2026-03-15T12:00:00.000Z');
  const datasetVersionRepository = createDatasetVersionRepository({
    clock,
    maxDatasetStalenessHours: 24
  });
  datasetVersionRepository.seedPublishedDataset({
    datasetVersionId: 'dataset-publication-base',
    publishedAt: '2026-03-15T00:00:00.000Z',
    publishedFromRefreshRunId: 'refresh-base',
    relationshipSnapshot: [],
    sourceCutoffAt: '2026-03-15T00:00:00.000Z',
    stalenessDeadlineAt: '2026-03-16T00:00:00.000Z'
  });
  datasetVersionRepository.createCandidateVersion({
    appliedAt: '2026-03-15T12:00:00.000Z',
    candidateVersionId: 'candidate-publication-bulk',
    changeRecordCount: 2,
    integrityStatus: 'passed',
    refreshRunId: 'refresh-publication-bulk',
    relationshipSnapshot: [
      createSourceRecord({
        supportingGameId: '2025021001'
      }),
      createSourceRecord({
        supportingGameId: '2025021002'
      })
    ],
    sourceWindowEndAt: '2026-03-15T12:00:00.000Z',
    sourceWindowStartAt: '2026-03-15T00:00:00.000Z',
    validationStatus: 'validated'
  });

  const calls = {
    commitQueryReadySnapshot: 0,
    upsertTeammateRelationship: 0,
    upsertTeammateRelationships: []
  };
  const playerRelationshipRepository = {
    commitQueryReadySnapshot() {
      calls.commitQueryReadySnapshot += 1;
    },
    findCanonicalPlayer() {
      return null;
    },
    upsertCanonicalPlayer() {},
    upsertTeammateRelationship() {
      calls.upsertTeammateRelationship += 1;
    },
    upsertTeammateRelationships(records) {
      calls.upsertTeammateRelationships.push(records);
    },
    async waitForIdle() {}
  };

  const datasetPublicationService = createDatasetPublicationService({
    clock,
    datasetVersionRepository,
    playerRelationshipRepository,
    refreshFailureAlertService: {
      resolveOpenAlerts() {}
    }
  });

  await datasetPublicationService.publishCandidate({
    candidateVersion: datasetVersionRepository.getCandidateVersion('candidate-publication-bulk'),
    refreshRunId: 'refresh-publication-bulk',
    refreshRunTriggerType: 'scheduled_daily',
    sourceCutoffAt: '2026-03-15T12:00:00.000Z'
  });

  assert.equal(calls.upsertTeammateRelationship, 0);
  assert.equal(calls.upsertTeammateRelationships.length, 1);
  assert.equal(calls.upsertTeammateRelationships[0].length, 2);
  assert.equal(calls.commitQueryReadySnapshot, 1);
});

test('source ingestion filters by cutoff, supports live NHL payloads, and source normalization rejects malformed payloads', async () => {
  const sourceIngestionClient = createSourceIngestionClient({
    testControls: {
      datasetRefreshSource: {
        records: [
          createSourceRecord({
            changedAt: '2026-03-15T11:00:00.000Z'
          }),
          createSourceRecord({
            changedAt: '2026-03-15T13:00:00.000Z'
          })
        ]
      }
    }
  });
  const sourceNormalizationService = createSourceNormalizationService();

  const fetched = await sourceIngestionClient.fetchEligibleChanges({
    sinceCutoffAt: '2026-03-15T10:00:00.000Z',
    sourceCutoffAt: createScheduledRefreshPayload().sourceCutoffAt
  });
  assert.equal(fetched.length, 1);
  assert.deepEqual(
    await createSourceIngestionClient().fetchEligibleChanges({
      sinceCutoffAt: null,
      sourceCutoffAt: createScheduledRefreshPayload().sourceCutoffAt
    }),
    []
  );
  const nullSinceClient = createSourceIngestionClient({
    testControls: {
      datasetRefreshSource: {
        records: [createSourceRecord()]
      }
    }
  });
  assert.equal(
    (await nullSinceClient.fetchEligibleChanges({
      sinceCutoffAt: null,
      sourceCutoffAt: createScheduledRefreshPayload().sourceCutoffAt
    })).length,
    1
  );
  assert.deepEqual(
    await sourceIngestionClient.fetchEligibleChanges({
      sinceCutoffAt: 'bad-date',
      sourceCutoffAt: createScheduledRefreshPayload().sourceCutoffAt
    }),
    []
  );
  const invalidRecordsClient = createSourceIngestionClient({
    testControls: {
      datasetRefreshSource: {
        records: [
          {
            ...createSourceRecord(),
            availableAt: 'bad-date'
          },
          {
            ...createSourceRecord({
              supportingGameId: '2025021888'
            }),
            changedAt: 'bad-date'
          }
        ]
      }
    }
  });
  assert.deepEqual(
    await invalidRecordsClient.fetchEligibleChanges({
      sinceCutoffAt: '2026-03-15T10:00:00.000Z',
      sourceCutoffAt: createScheduledRefreshPayload().sourceCutoffAt
    }),
    []
  );
  const fallbackRecordsClient = createSourceIngestionClient({
    testControls: {
      datasetRefreshSource: {
        records: [
          (() => {
            const record = createSourceRecord({
              supportingGameId: '2025021889'
            });
            delete record.availableAt;
            return record;
          })(),
          {
            availableAt: null,
            playerAId: '8477934',
            playerBId: '8478402',
            supportingGameId: '2025021890',
            supportingGameType: 'regular_season',
            supportingSeasonLabel: '2025-2026',
            supportingTeamId: '22'
          }
        ]
      }
    }
  });
  assert.equal(
    (await fallbackRecordsClient.fetchEligibleChanges({
      sinceCutoffAt: '2026-03-15T10:00:00.000Z',
      sourceCutoffAt: createScheduledRefreshPayload().sourceCutoffAt
    })).length,
    1
  );

  const liveFetchCalls = [];
  const liveClient = createSourceIngestionClient({
    config: {
      apiRequestTimeoutMs: 1000,
      bootstrapLookbackDays: 2,
      webApiBaseUrl: 'https://api-web.nhle.com'
    },
    fetchImplementation: async (url) => {
      liveFetchCalls.push(url);
      if (url.endsWith('/v1/schedule/2026-03-15')) {
        return {
          json: async () => ({
            gameWeek: [
              {
                games: [
                  {
                    gameDate: '2026-03-15',
                    gameState: 'OFF',
                    gameType: 2,
                    id: 2025021042,
                    season: 20252026,
                    startTimeUTC: '2026-03-15T01:00:00.000Z'
                  },
                  {
                    gameDate: '2026-03-15',
                    gameState: 'FUT',
                    gameType: 2,
                    id: 2025021999,
                    season: 20252026,
                    startTimeUTC: '2026-03-15T23:00:00.000Z'
                  }
                ]
              }
            ]
          }),
          ok: true
        };
      }

      if (url.endsWith('/v1/gamecenter/2025021042/boxscore')) {
        return {
          json: async () => ({
            gameDate: '2026-03-15',
            startTimeUTC: '2026-03-15T01:00:00.000Z',
            homeTeam: {
              id: 22,
              forwards: [
                {
                  firstName: {
                    default: 'Connor'
                  },
                  lastName: {
                    default: 'McDavid'
                  },
                  name: {
                    default: 'C. McDavid'
                  },
                  playerId: 8478402
                },
                {
                  name: {
                    default: 'Leon Draisaitl'
                  },
                  playerId: 8477934
                }
              ]
            }
          }),
          ok: true
        };
      }

      throw new Error(`Unexpected URL: ${url}`);
    }
  });
  const liveFetched = await liveClient.fetchEligibleChanges({
    sinceCutoffAt: '2026-03-15T00:00:00.000Z',
    sourceCutoffAt: '2026-03-15T12:00:00.000Z'
  });

  assert.equal(
    liveFetchCalls.includes('https://api-web.nhle.com/v1/schedule/2026-03-15'),
    true
  );
  assert.equal(
    liveFetchCalls.includes('https://api-web.nhle.com/v1/gamecenter/2025021042/boxscore'),
    true
  );
  assert.equal(
    liveFetchCalls.includes('https://api-web.nhle.com/v1/player/8478402/landing'),
    true
  );
  assert.equal(
    liveFetchCalls.includes('https://api-web.nhle.com/v1/player/8477934/landing'),
    true
  );
  assert.equal(liveFetched.length, 1);
  assert.equal(liveFetched[0].supportingGameId, '2025021042');
  assert.equal(liveFetched[0].supportingTeamId, '22');
  const liveFetchedNamesByPlayerId = new Map([
    [liveFetched[0].playerAId, liveFetched[0].playerADisplayName],
    [liveFetched[0].playerBId, liveFetched[0].playerBDisplayName]
  ]);
  assert.equal(liveFetchedNamesByPlayerId.get('8478402'), 'Connor McDavid');
  assert.equal(liveFetchedNamesByPlayerId.get('8477934'), 'Leon Draisaitl');

  assert.throws(
    () => sourceNormalizationService.normalizeRecords({}),
    /records must be an array/
  );
  assert.throws(
    () =>
      sourceNormalizationService.normalizeRecords([
        {
          ...createSourceRecord(),
          changedAt: ''
        }
      ]),
    /changedAt must be a non-empty string/
  );
  assert.throws(
    () =>
      sourceNormalizationService.normalizeRecords([
        {
          ...createSourceRecord(),
          playerBId: createSourceRecord().playerAId
        }
      ]),
    /playerAId and playerBId must be different/
  );
  const normalized = sourceNormalizationService.normalizeRecords([
    createSourceRecord({
      removed: true
    })
  ]);
  assert.equal(normalized[0].removed, true);
  assert.equal(normalized[0].relationshipId, '8477934::8478402::22::2025-2026::regular_season');
  const normalizedDuplicateContextRecords = sourceNormalizationService.normalizeRecords([
    createSourceRecord({
      supportingGameId: '2025021111'
    }),
    createSourceRecord({
      supportingGameId: '2025022222'
    })
  ]);
  assert.equal(
    normalizedDuplicateContextRecords[0].relationshipId,
    normalizedDuplicateContextRecords[1].relationshipId
  );
});

test('source normalization canonicalizes player ordering while keeping names bound to ids', () => {
  const sourceNormalizationService = createSourceNormalizationService();
  const [normalizedRecord] = sourceNormalizationService.normalizeRecords([
    {
      changedAt: '2026-03-15T11:50:00.000Z',
      playerAId: '8478402',
      playerADisplayName: 'Connor McDavid',
      playerBId: '8477934',
      playerBDisplayName: 'Leon Draisaitl',
      supportingGameId: '2025021042',
      supportingGameType: 'regular_season',
      supportingSeasonLabel: '2025-2026',
      supportingTeamId: '22'
    }
  ]);

  assert.equal(normalizedRecord.playerAId, '8477934');
  assert.equal(normalizedRecord.playerADisplayName, 'Leon Draisaitl');
  assert.equal(normalizedRecord.playerBId, '8478402');
  assert.equal(normalizedRecord.playerBDisplayName, 'Connor McDavid');
  assert.equal(
    normalizedRecord.relationshipId,
    '8477934::8478402::22::2025-2026::regular_season'
  );
});

test('live NHL source ingestion covers bootstrap lookbacks, nested roster payloads, and error branches', async () => {
  const seenHeaders = [];
  const liveClient = createSourceIngestionClient({
    config: {
      apiRequestTimeoutMs: 1000,
      bootstrapLookbackDays: 2,
      sourceApiToken: 'live-token',
      webApiBaseUrl: 'https://api-web.nhle.com/'
    },
    fetchImplementation: async (url, options = {}) => {
      seenHeaders.push(options.headers);

      if (url.endsWith('/v1/schedule/2026-03-13')) {
        return {
          ok: true,
          json: async () => ({ games: [] })
        };
      }

      if (url.endsWith('/v1/schedule/2026-03-14')) {
        return {
          ok: true,
          json: async () => ({
            games: [
              {
                gameDateTime: '2026-03-14T03:00:00.000Z',
                gameState: 'FINAL',
                gameTypeId: 3,
                id: 2025030001,
                seasonId: 20252026
              },
              {
                gameDate: '2026-03-14',
                gameState: 'OFF',
                gameType: 1,
                id: 2025010001,
                season: 20252026
              }
            ]
          })
        };
      }

      if (url.endsWith('/v1/schedule/2026-03-15')) {
        return {
          ok: true,
          json: async () => ({
            gameWeek: [
              {
                games: [
                  {
                    gameDate: '2026-03-15',
                    gameState: 'LIVE',
                    gameType: 2,
                    id: 2025029999,
                    season: 20252026,
                    startTimeUTC: '2026-03-15T10:00:00.000Z'
                  },
                  {
                    gameDate: '2026-03-15',
                    gameState: 'OFF',
                    gameType: 2,
                    id: 2025029998,
                    season: 20252026
                  }
                ]
              }
            ]
          })
        };
      }

      if (url.endsWith('/v1/gamecenter/2025030001/boxscore')) {
        return {
          ok: true,
          json: async () => ({
            awayTeam: {
              roster: {
                defensemen: [
                  {
                    name: {
                      default: 'Playoff Defender'
                    },
                    playerId: 9000002
                  }
                ],
                goalies: [
                  {
                    name: {
                      default: 'Playoff Goalie'
                    },
                    playerId: 9000003
                  }
                ]
              },
              teamId: 52
            },
            homeTeam: {
              id: 52,
              playersByPosition: {
                forwards: [
                  {
                    name: {
                      default: 'Playoff Forward'
                    },
                    playerId: 9000001
                  },
                  {
                    name: {
                      default: 'Playoff Center'
                    },
                    playerId: 9000004
                  }
                ]
              }
            }
          })
        };
      }

      if (url.endsWith('/v1/gamecenter/2025029998/boxscore')) {
        return {
          ok: true,
          json: async () => ({
            awayTeam: null,
            homeTeam: {
              id: 22,
              players: []
            }
          })
        };
      }

      throw new Error(`Unexpected URL: ${url}`);
    }
  });

  const fetched = await liveClient.fetchEligibleChanges({
    sinceCutoffAt: null,
    sourceCutoffAt: '2026-03-15T12:00:00.000Z'
  });

  assert.equal(fetched.length, 2);
  assert.equal(fetched[0].supportingGameType, 'playoff');
  assert.equal(fetched[0].supportingTeamId, '52');
  assert.equal(seenHeaders[0].Authorization, 'Bearer live-token');

  await assert.rejects(
    () =>
      createSourceIngestionClient({
        config: {
          webApiBaseUrl: 'https://api-web.nhle.com'
        },
        fetchImplementation: async () => ({
          ok: false,
          status: 503,
          json: async () => ({})
        })
      }).fetchEligibleChanges({
        sinceCutoffAt: '2026-03-14T00:00:00.000Z',
        sourceCutoffAt: '2026-03-15T12:00:00.000Z'
      }),
    /HTTP 503/
  );

  await assert.rejects(
    () =>
      createSourceIngestionClient({
        config: {
          webApiBaseUrl: 'https://api-web.nhle.com'
        },
        fetchImplementation: async () => ({
          ok: true,
          json: async () => ({ games: [] })
        })
      }).fetchEligibleChanges({
        sinceCutoffAt: '2026-03-14T00:00:00.000Z',
        sourceCutoffAt: 'bad-cutoff'
      }),
    /valid ISO timestamp/
  );
});

test('live NHL source ingestion skips completed games that do not expose a usable timestamp', async () => {
  const client = createSourceIngestionClient({
    config: {
      webApiBaseUrl: 'https://api-web.nhle.com'
    },
    fetchImplementation: async (url) => {
      if (url.endsWith('/v1/schedule/2026-03-14')) {
        return {
          ok: true,
          json: async () => ({ games: [] })
        };
      }

      if (url.endsWith('/v1/schedule/2026-03-15')) {
        return {
          ok: true,
          json: async () => ({
            games: [
              {
                gameScheduleState: 'OFF',
                gameType: 2,
                id: 2025027777,
                season: 20252026
              }
            ]
          })
        };
      }

      throw new Error(`Unexpected URL: ${url}`);
    }
  });

  const fetched = await client.fetchEligibleChanges({
    sinceCutoffAt: '2026-03-14T00:00:00.000Z',
    sourceCutoffAt: '2026-03-15T12:00:00.000Z'
  });

  assert.deepEqual(fetched, []);
});

test('live NHL source ingestion supports direct game arrays, gameId fallback, and sparse gameWeek entries', async () => {
  const requestedUrls = [];
  const client = createSourceIngestionClient({
    config: {
      webApiBaseUrl: 'https://api-web.nhle.com'
    },
    fetchImplementation: async (url) => {
      requestedUrls.push(url);

      if (url.endsWith('/v1/schedule/2026-03-15')) {
        return {
          ok: true,
          json: async () => ({
            gameWeek: [{}],
            games: [
              {
                gameId: 2025028888,
                gameState: 'OFF',
                gameType: 2,
                season: 20252026,
                startTimeUTC: '2026-03-15T03:00:00.000Z'
              }
            ]
          })
        };
      }

      if (url.endsWith('/v1/gamecenter/2025028888/boxscore')) {
        return {
          ok: true,
          json: async () => ({
            homeTeam: {
              teamId: 22,
              skaters: [
                {
                  name: {
                    default: 'Depth One'
                  },
                  playerId: 9100001
                },
                {
                  name: {
                    default: 'Depth Two'
                  },
                  playerId: 9100002
                }
              ]
            }
          })
        };
      }

      throw new Error(`Unexpected URL: ${url}`);
    }
  });

  const fetched = await client.fetchEligibleChanges({
    sinceCutoffAt: '2026-03-15T00:00:00.000Z',
    sourceCutoffAt: '2026-03-15T12:00:00.000Z'
  });

  assert.equal(requestedUrls[1], 'https://api-web.nhle.com/v1/gamecenter/2025028888/boxscore');
  assert.equal(fetched.length, 1);
});

test('live NHL source ingestion reads skaters from playerByGameStats while preserving team metadata', async () => {
  const client = createSourceIngestionClient({
    config: {
      webApiBaseUrl: 'https://api-web.nhle.com'
    },
    fetchImplementation: async (url) => {
      if (url.endsWith('/v1/schedule/2026-03-15')) {
        return {
          ok: true,
          json: async () => ({
            games: [
              {
                gameState: 'OFF',
                gameType: 2,
                id: 2025027770,
                season: 20252026,
                startTimeUTC: '2026-03-15T03:00:00.000Z'
              }
            ]
          })
        };
      }

      if (url.endsWith('/v1/gamecenter/2025027770/boxscore')) {
        return {
          ok: true,
          json: async () => ({
            awayTeam: {
              id: 16
            },
            homeTeam: {
              id: 22
            },
            playerByGameStats: {
              awayTeam: {
                forwards: [
                  {
                    playerId: 9200001
                  }
                ]
              },
              homeTeam: {
                defense: [
                  {
                    playerId: 9200002
                  },
                  {
                    playerId: 9200003
                  }
                ]
              }
            }
          })
        };
      }

      throw new Error(`Unexpected URL: ${url}`);
    }
  });

  const fetched = await client.fetchEligibleChanges({
    sinceCutoffAt: '2026-03-15T00:00:00.000Z',
    sourceCutoffAt: '2026-03-15T12:00:00.000Z'
  });

  assert.equal(fetched.length, 1);
  assert.equal(fetched[0].playerAId, '9200002');
  assert.equal(fetched[0].playerBId, '9200003');
  assert.equal(fetched[0].supportingTeamId, '22');
});

test('live NHL source ingestion prefers landing full names and falls back when landing lookup times out', async () => {
  const requestedLandingUrls = [];
  const client = createSourceIngestionClient({
    config: {
      apiRequestTimeoutMs: 25,
      webApiBaseUrl: 'https://api-web.nhle.com'
    },
    fetchImplementation: async (url) => {
      if (url.endsWith('/v1/schedule/2026-03-15')) {
        return {
          ok: true,
          json: async () => ({
            games: [
              {
                gameState: 'OFF',
                gameType: 2,
                id: 2025025555,
                season: 20252026,
                startTimeUTC: '2026-03-15T03:00:00.000Z'
              }
            ]
          })
        };
      }

      if (url.endsWith('/v1/gamecenter/2025025555/boxscore')) {
        return {
          ok: true,
          json: async () => ({
            homeTeam: {
              id: 22,
              players: [
                {
                  name: {
                    default: 'B. Kulak'
                  },
                  playerId: 8476967
                },
                {
                  name: {
                    default: 'L. Draisaitl'
                  },
                  playerId: 8477934
                },
                {
                  name: {
                    default: 'Nathan MacKinnon'
                  },
                  playerId: 8477492
                }
              ]
            }
          })
        };
      }

      if (url.endsWith('/v1/player/8476967/landing')) {
        requestedLandingUrls.push(url);
        return {
          ok: true,
          json: async () => ({
            firstName: {
              default: 'Brett'
            },
            lastName: {
              default: 'Kulak'
            },
            name: {
              default: 'B. Kulak'
            }
          })
        };
      }

      if (url.endsWith('/v1/player/8477934/landing')) {
        requestedLandingUrls.push(url);
        return new Promise(() => {});
      }

      if (url.endsWith('/v1/player/8477492/landing')) {
        requestedLandingUrls.push(url);
        return {
          ok: true,
          json: async () => ({
            firstName: {
              default: 'Nathan'
            },
            lastName: {
              default: 'MacKinnon'
            },
            name: {
              default: 'N. MacKinnon'
            }
          })
        };
      }

      throw new Error(`Unexpected URL: ${url}`);
    }
  });

  const fetched = await client.fetchEligibleChanges({
    sinceCutoffAt: '2026-03-15T00:00:00.000Z',
    sourceCutoffAt: '2026-03-15T12:00:00.000Z'
  });
  const observedDisplayNamesByPlayerId = new Map();
  fetched.forEach((record) => {
    observedDisplayNamesByPlayerId.set(record.playerAId, record.playerADisplayName);
    observedDisplayNamesByPlayerId.set(record.playerBId, record.playerBDisplayName);
  });

  assert.deepEqual(
    requestedLandingUrls.sort(),
    [
      'https://api-web.nhle.com/v1/player/8476967/landing',
      'https://api-web.nhle.com/v1/player/8477492/landing',
      'https://api-web.nhle.com/v1/player/8477934/landing'
    ]
  );
  assert.equal(observedDisplayNamesByPlayerId.get('8476967'), 'Brett Kulak');
  assert.equal(observedDisplayNamesByPlayerId.get('8477934'), 'L. Draisaitl');
  assert.equal(observedDisplayNamesByPlayerId.get('8477492'), 'Nathan MacKinnon');
});

test('live NHL source ingestion prefers personId over id and ignores id-only roster entries', async () => {
  const requestedLandingUrls = [];
  const client = createSourceIngestionClient({
    config: {
      apiRequestTimeoutMs: 100,
      webApiBaseUrl: 'https://api-web.nhle.com'
    },
    fetchImplementation: async (url) => {
      if (url.endsWith('/v1/schedule/2026-03-15')) {
        return {
          ok: true,
          json: async () => ({
            games: [
              {
                gameState: 'OFF',
                gameType: 2,
                id: 2025026666,
                season: 20252026,
                startTimeUTC: '2026-03-15T03:00:00.000Z'
              }
            ]
          })
        };
      }

      if (url.endsWith('/v1/gamecenter/2025026666/boxscore')) {
        return {
          ok: true,
          json: async () => ({
            homeTeam: {
              id: 22,
              players: [
                {
                  id: 8475343,
                  personId: 8477964,
                  name: {
                    default: 'Ivan Barbashev'
                  }
                },
                {
                  playerId: 8475913,
                  name: {
                    default: 'Ivan Barbashev'
                  }
                },
                {
                  id: 8476881,
                  name: {
                    default: 'Ivan Barbashev'
                  }
                }
              ]
            }
          })
        };
      }

      if (url.endsWith('/v1/player/8477964/landing')) {
        requestedLandingUrls.push(url);
        return {
          ok: true,
          json: async () => ({
            firstName: { default: 'Nic' },
            lastName: { default: 'Dowd' }
          })
        };
      }

      if (url.endsWith('/v1/player/8475913/landing')) {
        requestedLandingUrls.push(url);
        return {
          ok: true,
          json: async () => ({
            firstName: { default: 'Ivan' },
            lastName: { default: 'Barbashev' }
          })
        };
      }

      throw new Error(`Unexpected URL: ${url}`);
    }
  });

  const fetched = await client.fetchEligibleChanges({
    sinceCutoffAt: '2026-03-15T00:00:00.000Z',
    sourceCutoffAt: '2026-03-15T12:00:00.000Z'
  });
  assert.equal(fetched.length, 1);
  const ids = [fetched[0].playerAId, fetched[0].playerBId].sort();
  assert.deepEqual(ids, ['8475913', '8477964']);
  assert.deepEqual(
    requestedLandingUrls.sort(),
    [
      'https://api-web.nhle.com/v1/player/8475913/landing',
      'https://api-web.nhle.com/v1/player/8477964/landing'
    ]
  );
});

test('refresh retry policy retries operations and failure classifier maps all supported outcomes', async () => {
  const refreshRetryPolicy = createRefreshRetryPolicy({
    maxFetchRetries: 3
  });
  const sourceFailureClassifier = createSourceFailureClassifier();
  let attempts = 0;

  const result = await refreshRetryPolicy.run(async () => {
    attempts += 1;
    if (attempts < 2) {
      throw new Error('try again');
    }
    return 'success';
  });
  assert.equal(result, 'success');

  await assert.rejects(
    () =>
      refreshRetryPolicy.run(async () => {
        const error = new Error('down');
        error.code = 'source_unavailable';
        throw error;
      }),
    (error) => error.retryAttempts === 3
  );

  assert.equal(sourceFailureClassifier.classify({ code: 'source_unavailable' }).runStatus, 'failed_fetch');
  assert.equal(sourceFailureClassifier.classify({ code: 'malformed_source_record' }).failureReason, 'malformed_source_record');
  assert.equal(sourceFailureClassifier.classify({ code: 'candidate_integrity_failed' }).failureReason, 'candidate_integrity_failed');
  assert.equal(sourceFailureClassifier.classify(new Error('oops')).failureReason, 'refresh_failed_unexpectedly');
});

test('dataset repositories and binding service cover not-found, fallback, and binding-preservation branches', () => {
  const clock = createFakeClock('2026-03-15T12:00:00.000Z');
  const datasetVersionRepository = createDatasetVersionRepository({
    clock,
    maxDatasetStalenessHours: 24
  });
  const refreshRunRepository = createRefreshRunRepository();
  const matchValidationBindingRepository = createMatchValidationBindingRepository();
  const datasetBindingService = createDatasetBindingService({
    clock,
    datasetVersionRepository,
    matchValidationBindingRepository
  });

  assert.throws(() => refreshRunRepository.getRun('missing'), /No dataset refresh run exists/);
  const run = refreshRunRepository.createRun({
    activeDatasetStateAfterRun: 'last_known_good',
    activeDatasetVersionAfterRun: datasetVersionRepository.getCurrentDatasetOrThrow().datasetVersionId,
    actualStartAt: '2026-03-15T12:00:00.000Z',
    refreshRunId: 'refresh-unit',
    scheduledStartAt: '2026-03-15T12:00:00.000Z',
    sourceCutoffAt: '2026-03-15T12:00:00.000Z',
    triggerType: 'scheduled_daily'
  });
  refreshRunRepository.createAlert({
    activeDatasetVersionAtAlert: run.activeDatasetVersionAfterRun,
    alertType: 'fetch_failure',
    raisedAt: '2026-03-15T12:00:00.000Z',
    refreshRunId: run.refreshRunId,
    summary: 'summary'
  });
  assert.equal(refreshRunRepository.findAlertByRunId(run.refreshRunId).summary, 'summary');
  assert.equal(refreshRunRepository.findAlertByRunId('missing-run'), null);
  assert.equal(refreshRunRepository.hasOpenAlertForRunId(run.refreshRunId), true);
  assert.equal(refreshRunRepository.listAlerts().length, 1);
  assert.equal(refreshRunRepository.listRuns().length, 1);
  refreshRunRepository.resolveAllOpenAlerts();
  assert.equal(refreshRunRepository.hasOpenAlertForRunId(run.refreshRunId), false);
  refreshRunRepository.updateRun(run.refreshRunId, {
    completedAt: '2026-03-15T12:05:00.000Z',
    publicationOutcomeReason: 'updated'
  });

  assert.throws(
    () =>
      datasetVersionRepository.publishCandidate({
        candidateVersionId: 'missing-candidate',
        datasetVersionId: 'dataset-next',
        publishedAt: '2026-03-15T12:00:00.000Z',
        publishedFromRefreshRunId: 'refresh-unit',
        sourceCutoffAt: '2026-03-15T12:00:00.000Z'
      }),
    /No candidate dataset exists/
  );

  datasetVersionRepository.createCandidateVersion({
    appliedAt: '2026-03-15T12:00:00.000Z',
    candidateVersionId: 'candidate-unit',
    changeRecordCount: 1,
    integrityStatus: 'passed',
    refreshRunId: 'refresh-unit',
    relationshipSnapshot: [createSourceRecord()],
    sourceWindowEndAt: '2026-03-15T12:00:00.000Z',
    sourceWindowStartAt: '2026-03-14T00:00:00.000Z',
    validationStatus: 'validated'
  });
  datasetVersionRepository.createCandidateVersion({
    candidateVersionId: 'candidate-default-snapshot',
    changeRecordCount: 0,
    refreshRunId: 'refresh-unit',
    sourceWindowEndAt: '2026-03-15T12:00:00.000Z',
    sourceWindowStartAt: '2026-03-14T00:00:00.000Z'
  });
  assert.equal(datasetVersionRepository.getCandidateVersion('candidate-unit').changeRecordCount, 1);
  assert.equal(datasetVersionRepository.getCandidateVersion('missing-candidate'), null);
  datasetVersionRepository.updateCandidateVersion('candidate-unit', {
    changeRecordCount: 2
  });
  assert.throws(
    () => datasetVersionRepository.updateCandidateVersion('missing-candidate', {}),
    /No candidate dataset exists/
  );
  datasetVersionRepository.publishCandidate({
    candidateVersionId: 'candidate-unit',
    datasetVersionId: 'dataset-unit',
    publishedAt: '2026-03-15T12:00:00.000Z',
    publishedFromRefreshRunId: 'refresh-unit',
    sourceCutoffAt: '2026-03-15T12:00:00.000Z'
  });
  assert.equal(datasetVersionRepository.getCurrentDatasetOrThrow().datasetVersionId, 'dataset-unit');
  assert.equal(datasetVersionRepository.getCurrentDataset().datasetVersionId, 'dataset-unit');
  assert.equal(datasetVersionRepository.getDatasetById('dataset-unit').datasetVersionId, 'dataset-unit');

  const fastPathSnapshot = [
    {
      playerAId: '8477934',
      playerBId: '8478402',
      relationshipId: '8477934::8478402::22::2025-2026::regular_season',
      supportingGameId: '2025021042',
      supportingGameType: 'regular_season',
      supportingSeasonLabel: '2025-2026',
      supportingTeamId: '22'
    }
  ];
  const fastPathPublished = datasetVersionRepository.publishCandidate({
    candidateRelationshipSnapshot: fastPathSnapshot,
    candidateVersionId: 'candidate-unit',
    datasetVersionId: 'dataset-fast-path',
    publishedAt: '2026-03-15T12:01:00.000Z',
    publishedFromRefreshRunId: 'refresh-unit',
    sourceCutoffAt: '2026-03-15T12:01:00.000Z'
  });
  assert.equal(fastPathPublished.datasetVersionId, 'dataset-fast-path');
  assert.deepEqual(fastPathPublished.relationshipSnapshot, fastPathSnapshot);

  assert.throws(
    () => datasetVersionRepository.getDatasetById('missing-dataset'),
    /No published validation dataset exists/
  );
  assert.equal(datasetVersionRepository.listPublishedDatasets().length >= 2, true);
  datasetVersionRepository.markCurrentDatasetAsLastKnownGood();
  assert.equal(datasetVersionRepository.getCurrentDatasetOrThrow().publicationStatus, 'last_known_good');
  datasetVersionRepository.seedPublishedDataset({
    datasetVersionId: 'dataset-superseded',
    publicationStatus: 'superseded',
    publishedAt: '2026-03-14T12:00:00.000Z',
    publishedFromRefreshRunId: 'refresh-old',
    relationshipSnapshot: [],
    sourceCutoffAt: '2026-03-14T12:00:00.000Z',
    stalenessDeadlineAt: '2026-03-15T12:00:00.000Z'
  });
  datasetVersionRepository.seedPublishedDataset({
    datasetVersionId: 'dataset-default-active',
    publishedAt: '2026-03-15T13:00:00.000Z',
    publishedFromRefreshRunId: 'refresh-default',
    sourceCutoffAt: '2026-03-15T13:00:00.000Z',
    stalenessDeadlineAt: '2026-03-16T13:00:00.000Z'
  });
  datasetVersionRepository.updatePublishedDataset('dataset-unit', {
    publicationStatus: 'active'
  });
  assert.throws(
    () => datasetVersionRepository.updatePublishedDataset('missing-dataset', {}),
    /No published validation dataset exists/
  );

  const firstSelection = datasetBindingService.getDatasetForRequest({
    matchId: 'match-unit',
    requestContext: 'new_match'
  });
  const preservedNewMatchSelection = datasetBindingService.getDatasetForRequest({
    matchId: 'match-unit',
    requestContext: 'new_match'
  });
  const preservedSelection = datasetBindingService.getDatasetForRequest({
    matchId: 'match-unit',
    requestContext: 'active_match'
  });
  const newlyCreatedActiveSelection = datasetBindingService.getDatasetForRequest({
    matchId: 'match-unit-2',
    requestContext: 'active_match'
  });
  const unboundSelection = datasetBindingService.getDatasetForRequest({
    requestContext: 'new_match'
  });

  assert.equal(firstSelection.bindingPreserved, false);
  assert.equal(preservedNewMatchSelection.bindingPreserved, true);
  assert.equal(preservedSelection.bindingPreserved, true);
  assert.equal(newlyCreatedActiveSelection.bindingPreserved, false);
  assert.equal(unboundSelection.boundMatchId, null);
  assert.throws(
    () => datasetBindingService.getDatasetForRequest({ requestContext: 'active_match' }),
    /matchId is required/
  );
  assert.throws(
    () => datasetBindingService.getDatasetForRequest({ requestContext: 'unsupported' }),
    /requestContext must be new_match or active_match/
  );
  datasetBindingService.releaseBinding('match-unit');
  assert.equal(matchValidationBindingRepository.listBindings().length >= 2, true);
  assert.throws(() => matchValidationBindingRepository.getBinding('missing-match'), /No match-validation binding exists/);
});

test('in-memory dataset repository and binding models cover release and active-update branches', () => {
  const clock = createFakeClock('2026-03-15T12:00:00.000Z');
  const datasetVersionRepository = createDatasetVersionRepository({
    clock,
    maxDatasetStalenessHours: 24
  });

  datasetVersionRepository.createCandidateVersion({
    appliedAt: '2026-03-15T12:00:00.000Z',
    candidateVersionId: 'candidate-branch-coverage',
    changeRecordCount: 1,
    integrityStatus: 'passed',
    refreshRunId: 'refresh-branch-coverage',
    relationshipSnapshot: [createSourceRecord()],
    sourceWindowEndAt: '2026-03-15T12:00:00.000Z',
    sourceWindowStartAt: '2026-03-15T00:00:00.000Z',
    validationStatus: 'validated'
  });

  datasetVersionRepository.publishCandidate({
    candidateVersionId: 'candidate-branch-coverage',
    datasetVersionId: 'dataset-branch-coverage',
    publishedAt: '2026-03-15T12:00:00.000Z',
    publishedFromRefreshRunId: 'refresh-branch-coverage',
    sourceCutoffAt: '2026-03-15T12:00:00.000Z'
  });

  const lastKnownGood = datasetVersionRepository.markCurrentDatasetAsLastKnownGood();
  assert.equal(lastKnownGood.publicationStatus, 'last_known_good');

  const updated = datasetVersionRepository.updatePublishedDataset('dataset-branch-coverage', {
    publicationStatus: 'active'
  });
  assert.equal(updated.publicationStatus, 'active');
  assert.equal(
    datasetVersionRepository.getCurrentDatasetOrThrow().datasetVersionId,
    'dataset-branch-coverage'
  );

  const releasedBinding = createMatchValidationBinding({
    bindingStatus: MATCH_VALIDATION_BINDING_STATUSES.RELEASED,
    boundAt: '2026-03-15T12:00:00.000Z',
    datasetVersionId: 'dataset-branch-coverage',
    matchId: 'match-branch-coverage',
    matchValidationBindingId: 'binding-branch-coverage',
    releasedAt: '2026-03-15T12:05:00.000Z'
  });
  assert.equal(releasedBinding.bindingStatus, MATCH_VALIDATION_BINDING_STATUSES.RELEASED);
  assert.equal(releasedBinding.releasedAt, '2026-03-15T12:05:00.000Z');
});

test('dataset binding service and repository cover active-match creation and released-binding lookup paths', () => {
  const clock = createFakeClock('2026-03-15T12:00:00.000Z');
  const datasetVersionRepository = createDatasetVersionRepository({
    clock,
    maxDatasetStalenessHours: 24
  });
  const matchValidationBindingRepository = createMatchValidationBindingRepository();
  const datasetBindingService = createDatasetBindingService({
    clock,
    datasetVersionRepository,
    matchValidationBindingRepository
  });

  const createdFromActiveMatch = datasetBindingService.getDatasetForRequest({
    matchId: 'active-match-create-branch',
    requestContext: 'active_match'
  });
  assert.equal(createdFromActiveMatch.bindingPreserved, false);
  assert.equal(createdFromActiveMatch.boundMatchId, 'active-match-create-branch');
  assert.equal(
    matchValidationBindingRepository.getBinding('active-match-create-branch').matchId,
    'active-match-create-branch'
  );

  const released = datasetBindingService.releaseBinding('active-match-create-branch');
  assert.equal(released.bindingStatus, 'released');
  assert.equal(
    matchValidationBindingRepository.findActiveBinding('active-match-create-branch'),
    null
  );
});

test('dataset refresh metrics report completed and in-progress run timing correctly', () => {
  const datasetRefreshMetricsService = createDatasetRefreshMetricsService({
    maxDatasetStalenessHours: 24,
    publicationTargetMinutes: 30
  });

  const completeMetrics = datasetRefreshMetricsService.evaluate({
    activeDataset: {
      publishedAt: '2026-03-15T12:00:00.000Z',
      stalenessDeadlineAt: '2026-03-16T12:00:00.000Z'
    },
    refreshRun: {
      actualStartAt: '2026-03-15T12:00:00.000Z',
      completedAt: '2026-03-15T12:10:00.000Z'
    }
  });
  const inProgressMetrics = datasetRefreshMetricsService.evaluate({
    activeDataset: {
      publishedAt: '2026-03-15T12:00:00.000Z',
      stalenessDeadlineAt: '2026-03-16T12:00:00.000Z'
    },
    refreshRun: {
      actualStartAt: '2026-03-15T12:00:00.000Z',
      completedAt: null
    }
  });

  assert.equal(completeMetrics.metPublicationTarget, true);
  assert.equal(completeMetrics.publicationLatencyMinutes, 10);
  assert.equal(inProgressMetrics.metPublicationTarget, false);
  assert.equal(inProgressMetrics.publicationLatencyMinutes, null);
});

test('candidate dataset service removes records from the inherited snapshot and can flag forced integrity failures', () => {
  const clock = createFakeClock('2026-03-15T12:00:00.000Z');
  const datasetVersionRepository = createDatasetVersionRepository({
    clock,
    maxDatasetStalenessHours: 24
  });
  datasetVersionRepository.seedPublishedDataset({
    datasetVersionId: 'dataset-candidate-base',
    publishedAt: '2026-03-15T00:00:00.000Z',
    publishedFromRefreshRunId: 'refresh-base',
    relationshipSnapshot: [
      createSourceRecord({
        supportingGameId: '2025021001'
      })
    ],
    sourceCutoffAt: '2026-03-15T00:00:00.000Z',
    stalenessDeadlineAt: '2026-03-16T00:00:00.000Z'
  });

  const candidateDatasetService = createCandidateDatasetService({
    clock,
    datasetVersionRepository,
    testControls: {
      datasetRefreshSource: {
        forceIntegrityFailure: true
      }
    }
  });

  const candidate = candidateDatasetService.createCandidateDataset({
    normalizedRecords: [
      {
        ...createSourceRecord({
          supportingGameId: '2025021001'
        }),
        removed: true
      }
    ],
    refreshRunId: 'refresh-candidate',
    sourceWindowEndAt: '2026-03-15T12:00:00.000Z',
    sourceWindowStartAt: '2026-03-15T00:00:00.000Z'
  });

  assert.equal(candidate.integrityStatus, 'failed');
  assert.deepEqual(candidate.relationshipSnapshot, []);
});

test('candidate dataset service consolidates per-game duplicates into one context-level relationship', () => {
  const clock = createFakeClock('2026-03-15T12:00:00.000Z');
  const datasetVersionRepository = createDatasetVersionRepository({
    clock,
    maxDatasetStalenessHours: 24
  });
  datasetVersionRepository.seedPublishedDataset({
    datasetVersionId: 'dataset-candidate-dedupe-base',
    publishedAt: '2026-03-15T00:00:00.000Z',
    publishedFromRefreshRunId: 'refresh-base',
    relationshipSnapshot: [
      createSourceRecord({
        supportingGameId: '2025021001'
      }),
      createSourceRecord({
        supportingGameId: '2025021002'
      })
    ],
    sourceCutoffAt: '2026-03-15T00:00:00.000Z',
    stalenessDeadlineAt: '2026-03-16T00:00:00.000Z'
  });

  const candidateDatasetService = createCandidateDatasetService({
    clock,
    datasetVersionRepository
  });

  const candidate = candidateDatasetService.createCandidateDataset({
    normalizedRecords: [],
    refreshRunId: 'refresh-candidate-dedupe',
    sourceWindowEndAt: '2026-03-15T12:00:00.000Z',
    sourceWindowStartAt: '2026-03-15T00:00:00.000Z'
  });

  assert.equal(candidate.relationshipSnapshot.length, 1);
  assert.equal(
    candidate.relationshipSnapshot[0].relationshipId,
    '8477934::8478402::22::2025-2026::regular_season'
  );
});

test('candidate dataset service preserves id-to-name mapping when record orientation changes', () => {
  const clock = createFakeClock('2026-03-15T12:00:00.000Z');
  const datasetVersionRepository = createDatasetVersionRepository({
    clock,
    maxDatasetStalenessHours: 24
  });
  datasetVersionRepository.seedPublishedDataset({
    datasetVersionId: 'dataset-candidate-name-binding-base',
    publishedAt: '2026-03-15T00:00:00.000Z',
    publishedFromRefreshRunId: 'refresh-base',
    relationshipSnapshot: [
      {
        changedAt: '2026-03-15T00:00:00.000Z',
        playerAId: '8478402',
        playerADisplayName: 'Connor McDavid',
        playerBId: '8477934',
        playerBDisplayName: 'Leon Draisaitl',
        relationshipId: '8477934::8478402::22::2025-2026::regular_season',
        supportingGameId: '2025021001',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      }
    ],
    sourceCutoffAt: '2026-03-15T00:00:00.000Z',
    stalenessDeadlineAt: '2026-03-16T00:00:00.000Z'
  });

  const candidateDatasetService = createCandidateDatasetService({
    clock,
    datasetVersionRepository
  });

  const candidate = candidateDatasetService.createCandidateDataset({
    normalizedRecords: [
      {
        changedAt: '2026-03-15T11:50:00.000Z',
        playerAId: '8477934',
        playerADisplayName: 'L. Draisaitl',
        playerBId: '8478402',
        playerBDisplayName: 'Connor McDavid',
        relationshipId: '8477934::8478402::22::2025-2026::regular_season',
        supportingGameId: '2025021042',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      }
    ],
    refreshRunId: 'refresh-candidate-name-binding',
    sourceWindowEndAt: '2026-03-15T12:00:00.000Z',
    sourceWindowStartAt: '2026-03-15T00:00:00.000Z'
  });

  assert.equal(candidate.relationshipSnapshot.length, 1);
  assert.equal(candidate.relationshipSnapshot[0].playerAId, '8477934');
  assert.equal(candidate.relationshipSnapshot[0].playerADisplayName, 'Leon Draisaitl');
  assert.equal(candidate.relationshipSnapshot[0].playerBId, '8478402');
  assert.equal(candidate.relationshipSnapshot[0].playerBDisplayName, 'Connor McDavid');
});

test('candidate dataset service prefers newer source names when incompatible strong names conflict', () => {
  const clock = createFakeClock('2026-03-15T12:00:00.000Z');
  const datasetVersionRepository = createDatasetVersionRepository({
    clock,
    maxDatasetStalenessHours: 24
  });
  datasetVersionRepository.seedPublishedDataset({
    datasetVersionId: 'dataset-candidate-conflict-guard-base',
    publishedAt: '2026-03-15T00:00:00.000Z',
    publishedFromRefreshRunId: 'refresh-base',
    relationshipSnapshot: [
      {
        changedAt: '2026-03-15T00:00:00.000Z',
        playerAId: '8475343',
        playerADisplayName: 'Nic Dowd',
        playerBId: '8477934',
        playerBDisplayName: 'Leon Draisaitl',
        relationshipId: '8475343::8477934::22::2025-2026::regular_season',
        supportingGameId: '2025021100',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      }
    ],
    sourceCutoffAt: '2026-03-15T00:00:00.000Z',
    stalenessDeadlineAt: '2026-03-16T00:00:00.000Z'
  });

  const candidateDatasetService = createCandidateDatasetService({
    clock,
    datasetVersionRepository
  });

  const candidate = candidateDatasetService.createCandidateDataset({
    normalizedRecords: [
      {
        changedAt: '2026-03-15T11:55:00.000Z',
        playerAId: '8475343',
        playerADisplayName: 'Ivan Barbashev',
        playerBId: '8477934',
        playerBDisplayName: 'Leon Draisaitl',
        relationshipId: '8475343::8477934::22::2025-2026::regular_season',
        supportingGameId: '2025021101',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      }
    ],
    refreshRunId: 'refresh-candidate-conflict-guard',
    sourceWindowEndAt: '2026-03-15T12:00:00.000Z',
    sourceWindowStartAt: '2026-03-15T00:00:00.000Z'
  });

  assert.equal(candidate.relationshipSnapshot.length, 1);
  assert.equal(candidate.relationshipSnapshot[0].playerAId, '8475343');
  assert.equal(candidate.relationshipSnapshot[0].playerADisplayName, 'Ivan Barbashev');
});

test('player relationship repository can replace the active snapshot with defaulted relationship metadata', () => {
  const repository = createPlayerRelationshipRepository();

  const replaced = repository.replaceActiveRelationships({
    occurredAt: '2026-03-15T12:00:00.000Z',
    relationshipRecords: [
      {
        playerAId: '8477934',
        playerBId: '8478402',
        relationshipId: '8477934::8478402::22::2025-2026::2025021042::regular_season',
        supportingGameId: '2025021042',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      }
    ]
  });

  assert.equal(replaced.length, 1);
  assert.equal(replaced[0].relationshipStatus, 'active');
  assert.equal(replaced[0].lastQueryReadyAt, '2026-03-15T12:00:00.000Z');
  assert.equal(
    repository.listRelationships({
      readMode: 'last_query_ready_state'
    }).length,
    1
  );
});

test('player relationship repository helper utilities cover equivalence and chunking branches', () => {
  const baseline = {
    playerAId: '8477934',
    playerBId: '8478402',
    relationshipId: '8477934::8478402::22::2025-2026::2025021042::regular_season',
    relationshipStatus: 'active',
    supportingGameId: '2025021042',
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '2025-2026',
    supportingTeamId: '22'
  };

  assert.equal(areEquivalentForReplacementPersistence(null, baseline), false);
  assert.equal(
    areEquivalentForReplacementPersistence(
      baseline,
      {
        ...baseline
      }
    ),
    true
  );
  assert.equal(
    areEquivalentForReplacementPersistence(
      baseline,
      {
        ...baseline,
        supportingTeamId: '31'
      }
    ),
    false
  );

  assert.deepEqual(chunkRecords(undefined), []);
  assert.deepEqual(chunkRecords([], 2), []);
  assert.deepEqual(chunkRecords([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
});

test('player relationship repository replacement handles removed relationship ids during diffing', () => {
  const repository = createPlayerRelationshipRepository();
  const occurredAt = '2026-03-15T12:00:00.000Z';

  repository.replaceActiveRelationships({
    occurredAt,
    relationshipRecords: [
      {
        playerAId: '8477934',
        playerBId: '8478402',
        relationshipId: '8477934::8478402::22::2025-2026::2025021042::regular_season',
        supportingGameId: '2025021042',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      },
      {
        playerAId: '8479344',
        playerBId: '8480012',
        relationshipId: '8479344::8480012::31::2025-2026::2025021049::regular_season',
        supportingGameId: '2025021049',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '31'
      }
    ]
  });

  const replaced = repository.replaceActiveRelationships({
    occurredAt,
    relationshipRecords: [
      {
        playerAId: '8477934',
        playerBId: '8478402',
        relationshipId: '8477934::8478402::22::2025-2026::2025021042::regular_season',
        supportingGameId: '2025021042',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      }
    ]
  });

  assert.equal(replaced.length, 1);
  assert.equal(
    replaced[0].relationshipId,
    '8477934::8478402::22::2025-2026::2025021042::regular_season'
  );
});

test('dataset metadata and audit helpers fall back to legacy repository methods when metadata helpers are absent', () => {
  const clock = createFakeClock('2026-03-15T13:00:00.000Z');
  const datasetVersionRepository = createDatasetVersionRepository({
    clock,
    maxDatasetStalenessHours: 24
  });

  assert.equal(
    datasetVersionRepository.getCurrentDatasetMetadata().datasetVersionId,
    'dataset-bootstrap'
  );
  assert.throws(
    () => datasetVersionRepository.getDatasetMetadataById('missing-dataset'),
    /No published validation dataset exists/u
  );

  datasetVersionRepository.createCandidateVersion({
    appliedAt: '2026-03-15T13:00:00.000Z',
    candidateVersionId: 'candidate-metadata',
    changeRecordCount: 1,
    integrityStatus: 'passed',
    refreshRunId: 'refresh-metadata',
    relationshipSnapshot: [createSourceRecord()],
    sourceWindowEndAt: '2026-03-15T13:00:00.000Z',
    sourceWindowStartAt: '2026-03-14T00:00:00.000Z',
    validationStatus: 'validated'
  });
  datasetVersionRepository.publishCandidate({
    candidateVersionId: 'candidate-metadata',
    datasetVersionId: 'dataset-metadata',
    publishedAt: '2026-03-15T13:00:00.000Z',
    publishedFromRefreshRunId: 'refresh-metadata',
    sourceCutoffAt: '2026-03-15T13:00:00.000Z'
  });

  assert.equal(
    datasetVersionRepository.getCurrentDatasetMetadata().datasetVersionId,
    'dataset-metadata'
  );
  assert.equal(
    datasetVersionRepository.getDatasetMetadataById('dataset-metadata').datasetVersionId,
    'dataset-metadata'
  );

  const fallbackBindingService = createDatasetBindingService({
    clock,
    datasetVersionRepository: {
      getCurrentDatasetOrThrow() {
        return {
          datasetVersionId: 'dataset-fallback-current',
          publishedAt: '2026-03-15T13:00:00.000Z'
        };
      },
      getDatasetById(datasetVersionId) {
        return {
          datasetVersionId,
          publishedAt: '2026-03-15T13:00:00.000Z'
        };
      }
    },
    matchValidationBindingRepository: {
      createBinding(input) {
        return input;
      },
      findActiveBinding() {
        return {
          datasetVersionId: 'dataset-bound',
          matchId: 'match-bound'
        };
      }
    }
  });

  assert.equal(
    fallbackBindingService.getDatasetForRequest({
      matchId: 'match-bound',
      requestContext: 'new_match'
    }).datasetVersionId,
    'dataset-bound'
  );

  const auditService = createRefreshRunAuditService({
    clock,
    datasetVersionRepository: {
      getCurrentDatasetOrThrow() {
        return {
          datasetVersionId: 'dataset-audit-fallback'
        };
      },
      markCurrentDatasetAsLastKnownGood() {
        return {
          datasetVersionId: 'dataset-audit-fallback'
        };
      }
    },
    refreshRunRepository: {
      createRun(input) {
        return input;
      },
      findInProgressRun() {
        return null;
      },
      getRun() {
        return null;
      },
      hasOpenAlertForRunId() {
        return false;
      },
      updateRun(refreshRunId, update) {
        return {
          refreshRunId,
          ...update
        };
      }
    }
  });

  assert.equal(
    auditService.completeNoChangeRun('refresh-audit-fallback').activeDatasetVersionAfterRun,
    'dataset-audit-fallback'
  );
  assert.equal(
    auditService.createRun({
      scheduledStartAt: '2026-03-15T13:00:00.000Z',
      sourceCutoffAt: '2026-03-15T13:00:00.000Z',
      triggerType: 'scheduled_daily'
    }).activeDatasetVersionAfterRun,
    'dataset-audit-fallback'
  );
});

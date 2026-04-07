/* Purpose: Validate UC-09 chain DTO normalization, snapshot mapping, realtime publishing, and resync orchestration. */
import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import { errorHandler } from '../../src/api/error-handler.js';
import { createChainRoutes } from '../../src/api/chainRoutes.js';
import { createChainEventMapper } from '../../src/services/chain/chainEventMapper.js';
import { createChainRealtimeService } from '../../src/services/chain/chainRealtimeService.js';
import { createChainResyncService } from '../../src/services/chain/chainResyncService.js';
import { createChainSnapshotService } from '../../src/services/chain/chainSnapshotService.js';
import {
  createChainEntryDto,
  createChainStateDto
} from '../../src/services/chain/chainTypes.js';
import { getMatchChainSnapshot, startTestServer } from '../helpers/http.js';

test('chain type builders normalize fields and enforce required constraints', () => {
  const entry = createChainEntryDto({
    displayName: ' Connor McDavid ',
    entryId: ' chain-entry-0 ',
    orderIndex: 0,
    playerId: ' 8478402 ',
    submittedAt: '2026-03-20T18:00:00.000Z',
    submittedByParticipantId: ' participant-1 ',
    validationDetail: {
      gameType: 'regular_season',
      seasonRange: ' 2025-2026 ',
      source: ' source ',
      teamName: ' Edmonton Oilers '
    },
    validationDetailId: ' detail-1 '
  });

  assert.equal(entry.displayName, 'Connor McDavid');
  assert.equal(entry.playerId, '8478402');
  assert.equal(entry.validationDetail.teamName, 'Edmonton Oilers');
  assert.equal(entry.validationDetailId, 'detail-1');

  const state = createChainStateDto({
    entries: [
      {
        ...entry,
        entryId: 'chain-entry-2',
        orderIndex: 2
      },
      {
        ...entry,
        entryId: 'chain-entry-1',
        orderIndex: 1
      }
    ],
    lastUpdatedAt: '2026-03-20T18:10:00.000Z',
    matchId: 'match-09',
    version: 3
  });

  assert.deepEqual(state.entries.map((item) => item.orderIndex), [1, 2]);

  assert.throws(
    () => createChainEntryDto({
      displayName: '',
      entryId: 'chain-entry-0',
      orderIndex: 0,
      playerId: '8478402',
      submittedAt: '2026-03-20T18:00:00.000Z'
    }),
    /displayName must be a non-empty string/u
  );
  assert.throws(
    () => createChainStateDto({
      entries: null,
      lastUpdatedAt: '2026-03-20T18:10:00.000Z',
      matchId: 'match-09',
      version: 3
    }),
    /entries must be an array/u
  );
  assert.throws(
    () => createChainEntryDto({
      displayName: 'Connor McDavid',
      entryId: 'chain-entry-0',
      orderIndex: -1,
      playerId: '8478402',
      submittedAt: '2026-03-20T18:00:00.000Z'
    }),
    /orderIndex must be a non-negative integer/u
  );
  assert.throws(
    () => createChainStateDto({
      entries: [],
      lastUpdatedAt: '2026-03-20T18:10:00.000Z',
      matchId: 'match-09',
      version: -1
    }),
    /version must be a non-negative integer/u
  );

  const nullValidationDetailEntry = createChainEntryDto({
    displayName: 'Leon Draisaitl',
    entryId: 'chain-entry-1',
    orderIndex: 1,
    playerId: '8477934',
    submittedAt: '2026-03-20T18:01:00.000Z',
    validationDetail: {
      gameType: '   ',
      seasonRange: '',
      source: ' connection_metadata ',
      teamName: ' \t '
    },
    validationDetailId: ' detail-2 '
  });
  assert.equal(nullValidationDetailEntry.validationDetail, null);
  assert.equal(nullValidationDetailEntry.validationDetailId, null);

  const fallbackValidationDetailIdEntry = createChainEntryDto({
    displayName: 'Ryan Nugent-Hopkins',
    entryId: ' chain-entry-3 ',
    orderIndex: 3,
    playerId: '8476454',
    submittedAt: '2026-03-20T18:03:00.000Z',
    validationDetail: {
      gameType: 'regular_season'
    },
    validationDetailId: '   '
  });
  assert.equal(fallbackValidationDetailIdEntry.validationDetailId, 'chain-entry-3');

  const nullExplanationDetailEntry = createChainEntryDto({
    displayName: 'Zach Hyman',
    entryId: 'chain-entry-4',
    explanationDetail: {
      supportingRecords: [
        null,
        {
          explanationText: '   ',
          gameType: 'preseason',
          seasonLabel: ' ',
          teamDisplayName: '\t',
          teamId: ' '
        }
      ],
      transparencyWarning: '   '
    },
    orderIndex: 4,
    playerId: '8478403',
    submittedAt: '2026-03-20T18:04:00.000Z'
  });
  assert.equal(nullExplanationDetailEntry.explanationDetail, null);

  const warningOnlyExplanationDetailEntry = createChainEntryDto({
    displayName: 'Evan Bouchard',
    entryId: 'chain-entry-5',
    explanationDetail: {
      supportingRecords: 'not-an-array',
      transparencyWarning: 'Warning only'
    },
    orderIndex: 5,
    playerId: '8480012',
    submittedAt: '2026-03-20T18:05:00.000Z'
  });
  assert.deepEqual(warningOnlyExplanationDetailEntry.explanationDetail, {
    supportingRecords: [],
    transparencyWarning: 'Warning only'
  });
});

test('chain snapshot service maps authoritative entries and validates actor scope', () => {
  const authorized = [];
  const service = createChainSnapshotService({
    clock: {
      now: () => new Date('2026-03-20T18:11:00.000Z')
    },
    matchRuntimeService: {
      authorizeParticipantActor(options) {
        authorized.push(options);
      },
      getMatch(matchId) {
        if (matchId !== 'match-09') {
          return null;
        }

        return {
          chainPlayerIds: ['8478402', '8477934'],
          createdAt: '2026-03-20T18:00:00.000Z',
          submissions: {
            'submission-1': {
              outcome: 'accepted',
              participantId: 'participant-1',
              receivedAt: '2026-03-20T18:01:00.000Z',
              response: {
                body: {
                  canonicalPlayerId: '8477934',
                  chainEntryId: 'chain-entry-1',
                  connectionMetadata: {
                    primaryMetadata: {
                      gameType: 'regular_season',
                      seasonLabel: '2025-2026',
                      teamDisplayName: 'Edmonton Oilers'
                    }
                  }
                }
              },
              submissionId: 'submission-1'
            }
          },
          turnSequence: 2
        };
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer(canonicalPlayerId) {
        return {
          displayName: canonicalPlayerId === '8478402' ? 'Connor McDavid' : 'Leon Draisaitl'
        };
      }
    }
  });

  const snapshot = service.getSnapshot({
    actor: {
      role: 'registered_user'
    },
    matchId: 'match-09',
    participantId: 'participant-1'
  });

  assert.equal(snapshot.entries.length, 2);
  assert.equal(snapshot.entries[1].displayName, 'Leon Draisaitl');
  assert.equal(snapshot.entries[1].submittedByParticipantId, 'participant-1');
  assert.equal(snapshot.entries[1].validationDetail.teamName, 'Edmonton Oilers');
  assert.equal(snapshot.entries[1].validationDetailId, 'submission-1');
  assert.equal(snapshot.entries[1].explanationDetail, null);
  assert.equal(snapshot.lastUpdatedAt, '2026-03-20T18:01:00.000Z');
  assert.equal(snapshot.version, 2);
  assert.equal(authorized.length, 1);

  assert.throws(
    () => service.getSnapshot({ matchId: 'missing-match' }),
    /No authoritative chain exists/u
  );
});

test('chain snapshot service includes all stored UC-39 supporting explanation records inline', () => {
  const service = createChainSnapshotService({
    clock: {
      now: () => new Date('2026-03-20T18:11:00.000Z')
    },
    connectionExplanationService: {
      getStoredRecord(submissionId) {
        if (submissionId !== 'submission-explained') {
          return null;
        }

        return {
          supportingRecords: [
            null,
            {
              explanationText:
                'Connection accepted: both players were teammates on Edmonton Oilers during the 2025-2026 regular season.',
              gameType: 'regular_season',
              isPrimary: true,
              seasonLabel: '2025-2026',
              teamDisplayName: 'Edmonton Oilers',
              teamId: '22'
            },
            {
              explanationText:
                'Connection accepted: both players were teammates on Team Canada during the 2024-2025 playoff.',
              gameType: 'playoff',
              isPrimary: false,
              seasonLabel: '2024-2025',
              teamDisplayName: 'Team Canada',
              teamId: '90'
            }
          ],
          warningRecord: {
            warningText: 'Connection accepted. Explanation is incomplete because game type is unavailable.'
          }
        };
      }
    },
    matchRuntimeService: {
      authorizeParticipantActor() {},
      getMatch(matchId) {
        if (matchId !== 'match-09-explanations') {
          return null;
        }

        return {
          chainPlayerIds: ['8478402', '8477934'],
          createdAt: '2026-03-20T18:00:00.000Z',
          submissions: {
            'submission-explained': {
              outcome: 'accepted',
              participantId: 'participant-1',
              receivedAt: '2026-03-20T18:01:00.000Z',
              response: {
                body: {
                  canonicalPlayerId: '8477934',
                  chainEntryId: 'chain-entry-1'
                }
              },
              submissionId: 'submission-explained'
            }
          },
          turnSequence: 2
        };
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer(canonicalPlayerId) {
        return {
          displayName: canonicalPlayerId === '8478402' ? 'Connor McDavid' : 'Leon Draisaitl'
        };
      }
    }
  });

  const snapshot = service.getSnapshot({
    matchId: 'match-09-explanations'
  });

  assert.equal(snapshot.entries[1].explanationDetail.supportingRecords.length, 2);
  assert.equal(snapshot.entries[1].explanationDetail.supportingRecords[0].isPrimary, true);
  assert.equal(snapshot.entries[1].explanationDetail.supportingRecords[1].teamDisplayName, 'Team Canada');
  assert.match(snapshot.entries[1].explanationDetail.transparencyWarning, /incomplete/u);
});

test('chain snapshot service tolerates missing connection metadata records for accepted submissions', () => {
  const service = createChainSnapshotService({
    clock: {
      now: () => new Date('2026-03-20T18:12:00.000Z')
    },
    connectionMetadataService: {
      getStoredRecord() {
        return null;
      }
    },
    matchRuntimeService: {
      authorizeParticipantActor() {},
      getMatch(matchId) {
        if (matchId !== 'match-09-metadata-missing') {
          return null;
        }

        return {
          chainPlayerIds: ['8478402', '8477934'],
          createdAt: '2026-03-20T18:00:00.000Z',
          submissions: {
            'submission-without-metadata': {
              outcome: 'accepted',
              participantId: 'participant-1',
              receivedAt: '2026-03-20T18:01:00.000Z',
              response: {
                body: {
                  canonicalPlayerId: '8477934',
                  chainEntryId: 'chain-entry-1'
                }
              },
              submissionId: 'submission-without-metadata'
            }
          },
          turnSequence: 2
        };
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer(canonicalPlayerId) {
        return {
          displayName: canonicalPlayerId === '8478402' ? 'Connor McDavid' : 'Leon Draisaitl'
        };
      }
    }
  });

  const snapshot = service.getSnapshot({
    actor: {
      role: 'registered_user'
    },
    matchId: 'match-09-metadata-missing',
    participantId: 'participant-1'
  });

  assert.equal(snapshot.entries.length, 2);
  assert.equal(snapshot.entries[1].validationDetail, null);
});

test('chain snapshot service annotates supporting records with per-match connection strike counts', () => {
  const metadataRecords = new Map([
    [
      'submission-1',
      {
        alternateContexts: [],
        snapshot: {
          gameType: 'regular_season',
          seasonLabel: '2025-2026',
          teamDisplayName: 'Edmonton Oilers',
          teamId: '22'
        }
      }
    ],
    [
      'submission-2',
      {
        alternateContexts: [],
        snapshot: {
          gameType: 'regular_season',
          seasonLabel: '2025-2026',
          teamDisplayName: 'Edmonton Oilers',
          teamId: '22'
        }
      }
    ]
  ]);

  const service = createChainSnapshotService({
    clock: {
      now: () => new Date('2026-03-20T18:11:00.000Z')
    },
    connectionExplanationService: {
      getStoredRecord(submissionId) {
        if (submissionId !== 'submission-2') {
          return null;
        }

        return {
          supportingRecords: [
            {
              explanationText:
                'Connection accepted: both players were teammates on Edmonton Oilers during the 2025-2026 regular season.',
              gameType: 'regular_season',
              isPrimary: true,
              seasonLabel: '2025-2026',
              teamDisplayName: 'Edmonton Oilers',
              teamId: '22'
            }
          ]
        };
      }
    },
    connectionMetadataService: {
      getStoredRecord(submissionId) {
        return metadataRecords.get(submissionId) ?? null;
      }
    },
    matchRuntimeService: {
      getMatch() {
        return {
          chainPlayerIds: ['8478402', '8477934', '8476454'],
          createdAt: '2026-03-20T18:00:00.000Z',
          submissions: {
            'submission-1': {
              outcome: 'accepted',
              participantId: 'participant-1',
              receivedAt: '2026-03-20T18:01:00.000Z',
              response: {
                body: {
                  canonicalPlayerId: '8477934',
                  chainEntryId: 'chain-entry-1'
                }
              },
              submissionId: 'submission-1'
            },
            'submission-2': {
              outcome: 'accepted',
              participantId: 'participant-1',
              receivedAt: '2026-03-20T18:02:00.000Z',
              response: {
                body: {
                  canonicalPlayerId: '8476454',
                  chainEntryId: 'chain-entry-2'
                }
              },
              submissionId: 'submission-2'
            }
          },
          turnSequence: 3
        };
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer(canonicalPlayerId) {
        return {
          displayName: canonicalPlayerId
        };
      }
    }
  });

  const snapshot = service.getSnapshot({
    matchId: 'match-09'
  });

  assert.equal(snapshot.entries[2].explanationDetail.supportingRecords[0].numStrikes, 2);
});

test('chain snapshot service falls back to live explanation payload plus alternate metadata contexts', () => {
  const service = createChainSnapshotService({
    clock: {
      now: () => new Date('2026-03-20T18:11:00.000Z')
    },
    connectionMetadataService: {
      getStoredRecord(submissionId) {
        if (submissionId !== 'submission-live-fallback') {
          return null;
        }

        return {
          alternateContexts: [
            {
              gameType: 'playoff',
              seasonLabel: '2024-2025',
              teamDisplayName: 'Team Canada',
              teamId: '90'
            }
          ]
        };
      }
    },
    matchRuntimeService: {
      authorizeParticipantActor() {},
      getMatch(matchId) {
        if (matchId !== 'match-09-live-fallback') {
          return null;
        }

        return {
          chainPlayerIds: ['8478402', '8477934'],
          createdAt: '2026-03-20T18:00:00.000Z',
          submissions: {
            'submission-live-fallback': {
              outcome: 'accepted',
              participantId: 'participant-1',
              receivedAt: '2026-03-20T18:01:00.000Z',
              response: {
                body: {
                  canonicalPlayerId: '8477934',
                  chainEntryId: 'chain-entry-1',
                  connectionExplanation: {
                    primaryExplanation: {
                      explanationText:
                        'Connection accepted: both players were teammates on Edmonton Oilers during the 2025-2026 regular season.',
                      gameType: 'regular_season',
                      seasonLabel: '2025-2026',
                      teamDisplayName: 'Edmonton Oilers',
                      teamId: '22'
                    },
                    transparencyWarning:
                      'Connection accepted. Explanation is incomplete because detailed explanation text is unavailable.'
                  }
                }
              },
              submissionId: 'submission-live-fallback'
            }
          },
          turnSequence: 2
        };
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer(canonicalPlayerId) {
        return {
          displayName: canonicalPlayerId === '8478402' ? 'Connor McDavid' : 'Leon Draisaitl'
        };
      }
    }
  });

  const snapshot = service.getSnapshot({
    matchId: 'match-09-live-fallback'
  });

  assert.equal(snapshot.entries[1].explanationDetail.supportingRecords.length, 2);
  assert.equal(snapshot.entries[1].explanationDetail.supportingRecords[0].isPrimary, true);
  assert.equal(snapshot.entries[1].explanationDetail.supportingRecords[1].isPrimary, false);
  assert.equal(snapshot.entries[1].explanationDetail.supportingRecords[1].teamDisplayName, 'Team Canada');
  assert.match(snapshot.entries[1].explanationDetail.transparencyWarning, /incomplete/u);
});

test('chain snapshot service skips invalid order indices and keeps metadata optional when unavailable', () => {
  const service = createChainSnapshotService({
    clock: {
      now: () => new Date('2026-03-20T18:11:00.000Z')
    },
    matchRuntimeService: {
      authorizeParticipantActor() {
        throw new Error('authorization should not run for anonymous snapshots');
      },
      getMatch(matchId) {
        if (matchId !== 'match-09-fallbacks') {
          return null;
        }

        return {
          chainPlayerIds: ['8478402', '8477934', '9000000'],
          createdAt: '   ',
          submissions: {
            'submission-skip-zero': {
              outcome: 'accepted',
              participantId: 'participant-0',
              receivedAt: '2026-03-20T18:03:00.000Z',
              response: {
                body: {
                  canonicalPlayerId: '8478402',
                  chainEntryId: 'chain-entry-0',
                  connectionMetadata: {
                    primaryMetadata: {
                      gameType: 'regular_season',
                      teamDisplayName: 'Edmonton Oilers'
                    }
                  }
                }
              },
              submissionId: 'submission-skip-zero'
            },
            'submission-skip-invalid': {
              outcome: 'accepted',
              participantId: 'participant-invalid',
              receivedAt: '2026-03-20T18:04:00.000Z',
              response: {
                body: {
                  canonicalPlayerId: 'not-in-chain',
                  chainEntryId: 1234
                }
              },
              submissionId: 'submission-skip-invalid'
            },
            'submission-skip-invalid-pattern': {
              outcome: 'accepted',
              participantId: 'participant-invalid-pattern',
              receivedAt: '2026-03-20T18:04:30.000Z',
              response: {
                body: {
                  canonicalPlayerId: 'not-in-chain',
                  chainEntryId: 'not-a-chain-entry'
                }
              },
              submissionId: 'submission-skip-invalid-pattern'
            },
            'submission-null-validation': {
              outcome: 'accepted',
              participantId: 'participant-1',
              receivedAt: '2026-03-20T18:05:00.000Z',
              response: {
                body: {
                  canonicalPlayerId: '8477934',
                  chainEntryId: 'chain-entry-1',
                  connectionMetadata: {
                    primaryMetadata: {
                      gameType: 'preseason',
                      seasonLabel: ' ',
                      teamDisplayName: '\t'
                    }
                  }
                }
              },
              submissionId: 'submission-null-validation'
            },
            'submission-fallback-entry-id': {
              outcome: 'accepted',
              participantId: '   ',
              receivedAt: '2026-03-20T18:06:00.000Z',
              response: {
                body: {
                  canonicalPlayerId: '9000000',
                  chainEntryId: '   ',
                  connectionMetadata: null
                }
              },
              submissionId: 'submission-fallback-entry-id'
            }
          },
          turnSequence: null
        };
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer(canonicalPlayerId) {
        if (canonicalPlayerId === '8478402') {
          return { displayName: 'Connor McDavid' };
        }

        if (canonicalPlayerId === '8477934') {
          return { displayName: 'Leon Draisaitl' };
        }

        return { displayName: '   ' };
      }
    }
  });

  const snapshot = service.getSnapshot({
    matchId: 'match-09-fallbacks'
  });

  assert.deepEqual(snapshot.entries.map((entry) => entry.orderIndex), [0, 1, 2]);
  assert.equal(snapshot.entries[0].submittedByParticipantId, null);
  assert.equal(snapshot.entries[1].validationDetail, null);
  assert.equal(snapshot.entries[1].validationDetailId, null);
  assert.equal(snapshot.entries[2].entryId, 'chain-entry-2');
  assert.equal(snapshot.entries[2].displayName, '9000000');
  assert.equal(snapshot.entries[2].submittedByParticipantId, null);
  assert.equal(snapshot.entries[2].validationDetail, null);
  assert.equal(snapshot.entries[2].validationDetailId, null);
  assert.equal(snapshot.lastUpdatedAt, '2026-03-20T18:06:00.000Z');
  assert.equal(snapshot.version, 3);
});

test('chain snapshot service falls back to match createdAt when accepted submission timestamps are blank', () => {
  const service = createChainSnapshotService({
    clock: {
      now: () => new Date('2026-03-20T18:11:00.000Z')
    },
    matchRuntimeService: {
      authorizeParticipantActor() {},
      getMatch(matchId) {
        if (matchId !== 'match-09-created-at-fallback') {
          return null;
        }

        return {
          chainPlayerIds: ['8478402', '8477934'],
          createdAt: '2026-03-20T18:00:00.000Z',
          submissions: {
            'submission-non-string-canonical': {
              outcome: 'accepted',
              participantId: 'participant-x',
              receivedAt: '2026-03-20T18:02:00.000Z',
              response: {
                body: {
                  canonicalPlayerId: 8477934,
                  chainEntryId: 'not-a-chain-entry'
                }
              },
              submissionId: 'submission-non-string-canonical'
            },
            'submission-received-at-fallback': {
              outcome: 'accepted',
              participantId: 'participant-1',
              receivedAt: '   ',
              response: {
                body: {
                  canonicalPlayerId: '8477934',
                  chainEntryId: 'chain-entry-1',
                  connectionMetadata: {
                    primaryMetadata: {
                      gameType: 'regular_season',
                      seasonLabel: '2025-2026',
                      teamDisplayName: 'Edmonton Oilers'
                    }
                  }
                }
              },
              submissionId: 'submission-received-at-fallback'
            }
          },
          turnSequence: 2
        };
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer(canonicalPlayerId) {
        return {
          displayName: canonicalPlayerId === '8478402' ? 'Connor McDavid' : 'Leon Draisaitl'
        };
      }
    }
  });

  const snapshot = service.getSnapshot({
    matchId: 'match-09-created-at-fallback'
  });

  assert.equal(snapshot.entries[1].submittedAt, '2026-03-20T18:00:00.000Z');
  assert.equal(snapshot.entries[1].submittedByParticipantId, 'participant-1');
  assert.equal(snapshot.entries[1].validationDetail.teamName, 'Edmonton Oilers');
  assert.equal(snapshot.lastUpdatedAt, '2026-03-20T18:02:00.000Z');
});

test('chain snapshot service handles missing chain arrays by returning an empty normalized snapshot', () => {
  const service = createChainSnapshotService({
    clock: {
      now: () => new Date('2026-03-20T18:11:00.000Z')
    },
    matchRuntimeService: {
      authorizeParticipantActor() {},
      getMatch(matchId) {
        if (matchId !== 'match-09-empty-chain') {
          return null;
        }

        return {
          chainPlayerIds: null,
          createdAt: '2026-03-20T18:00:00.000Z',
          submissions: {},
          turnSequence: null
        };
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer() {
        return null;
      }
    }
  });

  const snapshot = service.getSnapshot({
    matchId: 'match-09-empty-chain'
  });

  assert.deepEqual(snapshot.entries, []);
  assert.equal(snapshot.lastUpdatedAt, '2026-03-20T18:00:00.000Z');
  assert.equal(snapshot.version, 0);
});

test('chain snapshot service handles matches without a submissions object', () => {
  const service = createChainSnapshotService({
    clock: {
      now: () => new Date('2026-03-20T18:11:00.000Z')
    },
    matchRuntimeService: {
      authorizeParticipantActor() {},
      getMatch(matchId) {
        if (matchId !== 'match-09-no-submissions') {
          return null;
        }

        return {
          chainPlayerIds: ['8478402'],
          createdAt: '2026-03-20T18:00:00.000Z',
          turnSequence: 1
        };
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer() {
        return {
          displayName: 'Connor McDavid'
        };
      }
    }
  });

  const snapshot = service.getSnapshot({
    matchId: 'match-09-no-submissions'
  });

  assert.equal(snapshot.entries.length, 1);
  assert.equal(snapshot.entries[0].displayName, 'Connor McDavid');
  assert.equal(snapshot.lastUpdatedAt, '2026-03-20T18:00:00.000Z');
  assert.equal(snapshot.version, 1);
});

test('chain snapshot service tolerates accepted submissions that omit response payloads', () => {
  const service = createChainSnapshotService({
    clock: {
      now: () => new Date('2026-03-20T18:11:00.000Z')
    },
    matchRuntimeService: {
      authorizeParticipantActor() {},
      getMatch(matchId) {
        if (matchId !== 'match-09-missing-response-payload') {
          return null;
        }

        return {
          chainPlayerIds: ['8478402', '8477934'],
          createdAt: '2026-03-20T18:00:00.000Z',
          submissions: {
            'submission-no-response': {
              outcome: 'accepted',
              participantId: 'participant-1',
              receivedAt: '2026-03-20T18:05:00.000Z',
              submissionId: 'submission-no-response'
            }
          },
          turnSequence: 2
        };
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer(canonicalPlayerId) {
        return {
          displayName: canonicalPlayerId === '8478402' ? 'Connor McDavid' : 'Leon Draisaitl'
        };
      }
    }
  });

  const snapshot = service.getSnapshot({
    matchId: 'match-09-missing-response-payload'
  });

  assert.deepEqual(snapshot.entries.map((entry) => entry.orderIndex), [0, 1]);
  assert.equal(snapshot.entries[1].submittedByParticipantId, null);
  assert.equal(snapshot.entries[1].validationDetail, null);
  assert.equal(snapshot.lastUpdatedAt, '2026-03-20T18:05:00.000Z');
});

test('chain snapshot service ignores empty stored explanations and tolerates explanation-store failures', () => {
  const service = createChainSnapshotService({
    clock: {
      now: () => new Date('2026-03-20T18:11:00.000Z')
    },
    connectionExplanationService: {
      getStoredRecord(submissionId) {
        if (submissionId === 'submission-empty-record') {
          return {
            supportingRecords: [
              {
                explanationText: ' ',
                gameType: 'preseason',
                seasonLabel: '',
                teamDisplayName: '\t',
                teamId: '  '
              }
            ],
            warningRecord: {
              warningText: ' '
            }
          };
        }

        if (submissionId === 'submission-store-error') {
          throw new Error('explanation store unavailable');
        }

        return null;
      }
    },
    matchRuntimeService: {
      authorizeParticipantActor() {},
      getMatch(matchId) {
        if (matchId !== 'match-09-explanation-store-fallbacks') {
          return null;
        }

        return {
          chainPlayerIds: ['8478402', '8477934', '9000000'],
          createdAt: '2026-03-20T18:00:00.000Z',
          submissions: {
            'submission-empty-record': {
              outcome: 'accepted',
              participantId: 'participant-1',
              receivedAt: '2026-03-20T18:01:00.000Z',
              response: {
                body: {
                  canonicalPlayerId: '8477934',
                  chainEntryId: 'chain-entry-1'
                }
              },
              submissionId: 'submission-empty-record'
            },
            'submission-store-error': {
              outcome: 'accepted',
              participantId: 'participant-2',
              receivedAt: '2026-03-20T18:02:00.000Z',
              response: {
                body: {
                  canonicalPlayerId: '9000000',
                  chainEntryId: 'chain-entry-2'
                }
              },
              submissionId: 'submission-store-error'
            }
          },
          turnSequence: 3
        };
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer(canonicalPlayerId) {
        if (canonicalPlayerId === '8478402') {
          return { displayName: 'Connor McDavid' };
        }

        if (canonicalPlayerId === '8477934') {
          return { displayName: 'Leon Draisaitl' };
        }

        return { displayName: 'Darnell Nurse' };
      }
    }
  });

  const snapshot = service.getSnapshot({
    matchId: 'match-09-explanation-store-fallbacks'
  });

  assert.equal(snapshot.entries[1].explanationDetail, null);
  assert.equal(snapshot.entries[2].explanationDetail, null);
  assert.equal(snapshot.lastUpdatedAt, '2026-03-20T18:02:00.000Z');
});

test('chain snapshot service supports generated explanation text fallbacks and warning-only stored records', () => {
  const service = createChainSnapshotService({
    clock: {
      now: () => new Date('2026-03-20T18:11:00.000Z')
    },
    connectionExplanationService: {
      getStoredRecord(submissionId) {
        if (submissionId === 'submission-team-id-fallback') {
          return {
            supportingRecords: [
              {
                explanationText: '  ',
                gameType: 'regular_season',
                isPrimary: true,
                seasonLabel: '2025-2026',
                teamDisplayName: ' ',
                teamId: '22'
              },
              {
                explanationText: null,
                gameType: 'regular_season',
                isPrimary: false,
                seasonLabel: '',
                teamDisplayName: '',
                teamId: '22'
              }
            ]
          };
        }

        if (submissionId === 'submission-warning-only') {
          return {
            supportingRecords: 'not-an-array',
            warningRecord: {
              warningText: 'Stored warning only'
            }
          };
        }

        return null;
      }
    },
    matchRuntimeService: {
      authorizeParticipantActor() {},
      getMatch(matchId) {
        if (matchId !== 'match-09-explanation-text-fallbacks') {
          return null;
        }

        return {
          chainPlayerIds: ['8478402', '8477934', '9000000'],
          createdAt: '2026-03-20T18:00:00.000Z',
          submissions: {
            'submission-team-id-fallback': {
              outcome: 'accepted',
              participantId: 'participant-1',
              receivedAt: '2026-03-20T18:01:00.000Z',
              response: {
                body: {
                  canonicalPlayerId: '8477934',
                  chainEntryId: 'chain-entry-1'
                }
              },
              submissionId: 'submission-team-id-fallback'
            },
            'submission-warning-only': {
              outcome: 'accepted',
              participantId: 'participant-2',
              receivedAt: '2026-03-20T18:02:00.000Z',
              response: {
                body: {
                  canonicalPlayerId: '9000000',
                  chainEntryId: 'chain-entry-2'
                }
              },
              submissionId: 'submission-warning-only'
            }
          },
          turnSequence: 3
        };
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer(canonicalPlayerId) {
        if (canonicalPlayerId === '8478402') {
          return { displayName: 'Connor McDavid' };
        }

        if (canonicalPlayerId === '8477934') {
          return { displayName: 'Leon Draisaitl' };
        }

        return { displayName: 'Darnell Nurse' };
      }
    }
  });

  const snapshot = service.getSnapshot({
    matchId: 'match-09-explanation-text-fallbacks'
  });

  assert.equal(snapshot.entries[1].explanationDetail.supportingRecords.length, 2);
  assert.match(
    snapshot.entries[1].explanationDetail.supportingRecords[0].explanationText,
    /during the 2025-2026 regular season/u
  );
  assert.match(snapshot.entries[1].explanationDetail.supportingRecords[0].explanationText, /on 22/u);
  assert.equal(snapshot.entries[2].explanationDetail.supportingRecords.length, 0);
  assert.equal(snapshot.entries[2].explanationDetail.transparencyWarning, 'Stored warning only');
});

test('chain realtime service publishes typed events and mapper fallback values', () => {
  const events = [];
  const mapper = createChainEventMapper();
  const realtimeService = createChainRealtimeService({
    chainEventMapper: mapper,
    chainSnapshotService: {
      getSnapshot() {
        return {
          entries: [],
          lastUpdatedAt: '2026-03-20T18:00:00.000Z',
          matchId: 'match-09',
          version: 1
        };
      }
    },
    turnChannel: {
      publishTurnGuessEvent(event) {
        events.push(event);
        return event;
      }
    }
  });

  realtimeService.publishChainUpdated({ matchId: 'match-09' });
  realtimeService.publishResyncRequired({
    matchId: 'match-09',
    reason: 'unexpected_reason'
  });
  realtimeService.publishResyncFailed({
    error: '',
    matchId: 'match-09'
  });

  assert.deepEqual(
    events.map((event) => event.eventType),
    ['chain.updated', 'chain.resync_required', 'chain.resync_failed']
  );
  assert.equal(events[1].payload.reason, 'mismatch');
  assert.equal(events[2].payload.error, 'Chain resync failed.');
});

test('chain resync service only emits realtime lifecycle events for resync contexts', () => {
  const published = [];
  const service = createChainResyncService({
    chainRealtimeService: {
      publishResyncFailed(payload) {
        published.push({
          payload,
          type: 'failed'
        });
      },
      publishResyncRequired(payload) {
        published.push({
          payload,
          type: 'required'
        });
      }
    },
    chainSnapshotService: {
      getSnapshot({ matchId }) {
        if (matchId === 'match-fail') {
          throw new Error('snapshot unavailable');
        }
        if (matchId === 'match-fail-string') {
          throw 'snapshot unavailable string';
        }

        return {
          entries: [],
          lastUpdatedAt: '2026-03-20T18:00:00.000Z',
          matchId,
          version: 1
        };
      }
    }
  });

  const snapshotResult = service.requestResync({
    matchId: 'match-09',
    requestContext: 'snapshot'
  });
  assert.equal(snapshotResult.status, 200);
  assert.equal(published.length, 0);

  const resyncResult = service.requestResync({
    matchId: 'match-10',
    reason: 'stale',
    requestContext: 'resync'
  });
  assert.equal(resyncResult.status, 200);
  assert.equal(published[0].type, 'required');

  assert.throws(
    () => service.requestResync({
      matchId: 'match-fail',
      requestContext: 'resync'
    }),
    /snapshot unavailable/u
  );
  assert.throws(
    () => service.requestResync({
      matchId: 'match-fail-string',
      requestContext: 'resync'
    }),
    /snapshot unavailable string/u
  );
  assert.deepEqual(
    published.map((event) => event.type),
    ['required', 'required', 'failed', 'required', 'failed']
  );
  assert.equal(
    published.filter((event) => event.type === 'failed')[1].payload.error,
    'snapshot unavailable string'
  );
});

test('chain routes forward unexpected resync errors to shared error middleware', async () => {
  const app = express();

  app.use('/api/matches', createChainRoutes({
    chainResyncService: {
      requestResync() {
        throw new Error('route failure');
      }
    },
    requireSession: {
      forChainHistoryRead() {
        return (request, _response, next) => {
          request.matchActor = {
            role: 'registered_user'
          };
          request.matchParticipant = {
            participantId: 'participant-1'
          };
          next();
        };
      }
    }
  }));
  app.use(errorHandler);

  const server = await startTestServer(app);

  try {
    const response = await getMatchChainSnapshot(
      server.baseUrl,
      'match-09',
      {
        reason: 'stale',
        requestContext: 'resync'
      }
    );

    assert.equal(response.status, 500);
    assert.deepEqual(response.body, {
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'The server could not complete the request.'
    });
  } finally {
    await server.close();
  }
});

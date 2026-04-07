/* Purpose: Cover spectator-chain access, policy, snapshot, realtime, and retry helpers for UC-22. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createMockRequest, createMockResponse } from '../helpers/mock-http.js';
import { createSpectatorAccessGuard } from '../../src/auth/spectatorAccess.js';
import { createSpectatorChainEvidenceController } from '../../src/api/spectatorChainEvidence.js';
import { createSpectatorChainHttpController } from '../../src/api/spectatorChainHttp.js';
import { createSpectatorPowerupFeedController } from '../../src/api/spectatorPowerupFeed.js';
import { createSpectatorTurnStateController } from '../../src/api/controllers/spectatorTurnStateController.js';
import { createSpectatorChainWs } from '../../src/realtime/spectatorChainWs.js';
import {
  createSpectatorChainPolicy,
  SPECTATOR_CHAIN_RESTRICTED_MESSAGE
} from '../../src/services/spectatorChainPolicy.js';
import { createSpectatorChainMetrics } from '../../src/services/spectatorChainMetrics.js';
import { createSpectatorChainResyncService } from '../../src/services/spectatorChainResync.js';
import {
  createSpectatorChainRetryPolicy,
  SPECTATOR_CHAIN_MAX_AUTOMATIC_RETRIES
} from '../../src/services/spectatorChainRetry.js';
import { createSpectatorChainOrdering } from '../../src/services/spectatorChainOrdering.js';
import { createSpectatorChainSnapshotService } from '../../src/services/spectatorChainSnapshot.js';
import { postMatchSubmission } from '../helpers/http.js';
import { createTestApp } from '../helpers/test-app.js';
import {
  createUc22Harness,
  createUc22SubmissionPayload
} from '../../../tests/helpers/uc22-test-harness.js';

function createNoopResponse() {
  return createMockResponse();
}

test('spectator access guard authorizes registered and guest spectators and rejects invalid access', async () => {
  const authenticatedSessionModel = {
    findById(sessionId) {
      if (sessionId === 'session-good') {
        return {
          accountId: 'account-spectator',
          role: 'registered_user',
          status: 'active'
        };
      }

      return null;
    }
  };
  const guestSessionModel = {
    findById(sessionId) {
      if (sessionId === 'guest-good') {
        return {
          role: 'guest_user',
          status: 'active'
        };
      }

      return null;
    }
  };
  const spectateInviteRepository = {
    findActiveSpectatorSession({ matchId, spectatorUserId }) {
      if (
        matchId === 'match-1' &&
        (spectatorUserId === 'account-spectator' || spectatorUserId === 'guest-good')
      ) {
        return {
          matchId: 'match-1',
          spectatorUserId,
          status: 'active'
        };
      }

      return null;
    }
  };
  const guard = createSpectatorAccessGuard({
    authenticatedSessionModel,
    guestSessionModel,
    spectateInviteRepository
  });

  const registeredRequest = createMockRequest({
    headers: {
      'x-session-id': 'session-good'
    },
    url: '/api/matches/match-1/spectator/chain'
  });
  registeredRequest.params = {
    matchId: 'match-1'
  };
  await new Promise((resolve) => {
    guard.requireSpectator()(registeredRequest, createNoopResponse(), (error) => {
      assert.equal(error, undefined);
      assert.equal(registeredRequest.spectatorActor.accountId, 'account-spectator');
      resolve();
    });
  });

  const guestRequest = createMockRequest({
    headers: {
      'x-guest-session-id': 'guest-good',
      'x-player-role': 'guest_user'
    },
    url: '/api/matches/match-1/spectator/chain'
  });
  guestRequest.params = {
    matchId: 'match-1'
  };
  await new Promise((resolve) => {
    guard.requireSpectator()(guestRequest, createNoopResponse(), (error) => {
      assert.equal(error, undefined);
      assert.equal(guestRequest.spectatorActor.guestSessionId, 'guest-good');
      resolve();
    });
  });

  const invalidRequest = createMockRequest({
    headers: {
      'x-session-id': 'session-missing'
    },
    url: '/api/matches/match-1/spectator/chain'
  });
  invalidRequest.params = {
    matchId: 'match-1'
  };
  await new Promise((resolve) => {
    guard.requireSpectator()(invalidRequest, createNoopResponse(), (error) => {
      assert.equal(error.errorCode, 'spectator_session_invalid');
      resolve();
    });
  });

  const forbiddenRequest = createMockRequest({
    headers: {
      'x-session-id': 'session-good'
    },
    url: '/api/matches/match-2/spectator/chain'
  });
  forbiddenRequest.params = {
    matchId: 'match-2'
  };
  await new Promise((resolve) => {
    guard.requireSpectator()(forbiddenRequest, createNoopResponse(), (error) => {
      assert.equal(error.errorCode, 'spectator_access_forbidden');
      resolve();
    });
  });
});

test('spectator access guard forwards missing-header, guest-session, and identity-free failures', async () => {
  const guard = createSpectatorAccessGuard({
    authenticatedSessionModel: {
      findById() {
        return null;
      }
    },
    guestSessionModel: {
      findById() {
        return null;
      }
    },
    spectateInviteRepository: {
      findActiveSpectatorSession() {
        return null;
      }
    }
  });

  const missingHeadersRequest = createMockRequest({
    headers: {},
    url: '/api/matches/match-1/spectator/chain'
  });
  missingHeadersRequest.params = {
    matchId: 'match-1'
  };
  await new Promise((resolve) => {
    guard.requireSpectator()(missingHeadersRequest, createNoopResponse(), (error) => {
      assert.equal(error.errorCode, 'spectator_session_invalid');
      resolve();
    });
  });

  const invalidGuestRequest = createMockRequest({
    headers: {
      'x-player-role': 'guest_user'
    },
    url: '/api/matches/match-1/spectator/chain'
  });
  invalidGuestRequest.params = {
    matchId: 'match-1'
  };
  await new Promise((resolve) => {
    guard.requireSpectator()(invalidGuestRequest, createNoopResponse(), (error) => {
      assert.equal(error.errorCode, 'spectator_session_invalid');
      assert.match(error.message, /guest spectator session/i);
      resolve();
    });
  });

  assert.throws(
    () =>
      guard.authorizeSpectator({
        actor: {
          role: 'registered_user'
        },
        matchId: 'match-1'
      }),
    /spectator access/i
  );
});

test('spectator chain policy, metrics, retry policy, and ordering helpers cover edge branches', () => {
  const policy = createSpectatorChainPolicy();
  assert.equal(policy.resolveVisibility({ match: null }).visibilityStatus, 'unavailable');
  assert.equal(
    policy.resolveVisibility({
      match: {
        spectatorModeEnabled: false
      }
    }).visibilityStatus,
    'unavailable'
  );
  assert.equal(
    policy.resolveVisibility({
      match: {
        spectatorChainVisibility: 'restricted_live',
        spectatorModeEnabled: true,
        status: 'active'
      }
    }).message,
    SPECTATOR_CHAIN_RESTRICTED_MESSAGE
  );
  assert.equal(
    policy.resolveVisibility({
      match: {
        spectatorChainVisibility: 'restricted_live',
        spectatorModeEnabled: true,
        status: 'completed'
      }
    }).visibilityStatus,
    'available'
  );

  const metrics = createSpectatorChainMetrics();
  metrics.recordLoadDuration({
    durationMs: 12,
    matchId: 'match-1',
    visibilityStatus: 'available'
  });
  metrics.recordUpdateDuration({
    durationMs: 4,
    entryIndex: 2,
    matchId: 'match-1'
  });
  metrics.recordResyncDuration({
    durationMs: 8,
    matchId: 'match-1',
    reason: 'out_of_order_update'
  });
  assert.equal(metrics.listLoadRecords().length, 1);
  assert.equal(metrics.listUpdateRecords().length, 1);
  assert.equal(metrics.listResyncRecords().length, 1);
  metrics.clear();
  assert.deepEqual(metrics.listLoadRecords(), []);

  const retryPolicy = createSpectatorChainRetryPolicy();
  assert.equal(retryPolicy.getRetryState().retryMode, 'auto_retry');
  assert.equal(
    retryPolicy.getRetryState(SPECTATOR_CHAIN_MAX_AUTOMATIC_RETRIES).retryMode,
    'manual_retry_required'
  );

  const ordering = createSpectatorChainOrdering();
  assert.deepEqual(
    ordering.applyUpdate({
      currentEntries: [],
      entry: {
        entryIndex: 0,
        playerName: 'Connor McDavid'
      }
    }),
    {
      nextEntries: [
        {
          entryIndex: 0,
          playerName: 'Connor McDavid'
        }
      ],
      shouldResync: false
    }
  );
  assert.equal(
    ordering.applyUpdate({
      currentEntries: [
        {
          entryIndex: 0,
          playerName: 'Connor McDavid'
        }
      ],
      entry: {
        entryIndex: 0,
        playerName: 'Connor McDavid'
      }
    }).shouldResync,
    false
  );
  assert.equal(
    ordering.applyUpdate({
      currentEntries: [
        {
          entryIndex: 0,
          playerName: 'Connor McDavid'
        }
      ],
      entry: {
        entryIndex: 2,
        playerName: 'Leon Draisaitl'
      }
    }).shouldResync,
    true
  );
  assert.equal(
    ordering.applyUpdate({
      currentEntries: [],
      entry: null
    }).shouldResync,
    true
  );
  assert.equal(
    ordering.applyUpdate({
      currentEntries: [null],
      entry: {
        entryIndex: 0,
        playerName: 'Connor McDavid'
      }
    }).shouldResync,
    true
  );
});

test('spectator controllers forward explicit limit parsing and service failures', () => {
  let nextError = null;
  let observedRecentLimit = null;
  const spectatorTurnStateController = createSpectatorTurnStateController({
    matchTurnStateService: {
      getSpectatorTurnState({ recentLimit }) {
        observedRecentLimit = recentLimit;
        return {
          turnId: 'turn-2'
        };
      }
    }
  });
  const turnStateRequest = createMockRequest({
    url: '/api/matches/match-1/spectator/turn-state?recentLimit=7'
  });
  turnStateRequest.params = {
    matchId: 'match-1'
  };
  turnStateRequest.query = {
    recentLimit: '7'
  };
  const turnStateResponse = createMockResponse();
  spectatorTurnStateController.get(turnStateRequest, turnStateResponse, (error) => {
    nextError = error ?? null;
  });
  assert.equal(nextError, null);
  assert.equal(observedRecentLimit, 7);
  assert.equal(turnStateResponse._getJSONData().turnId, 'turn-2');

  const failingTurnStateController = createSpectatorTurnStateController({
    matchTurnStateService: {
      getSpectatorTurnState() {
        throw new Error('turn-state failure');
      }
    }
  });
  failingTurnStateController.get(turnStateRequest, createMockResponse(), (error) => {
    nextError = error;
  });
  assert.match(nextError.message, /turn-state failure/i);

  const snapshotController = createSpectatorChainHttpController({
    spectatorChainSnapshotService: {
      getSnapshot() {
        throw new Error('snapshot failure');
      }
    }
  });
  const snapshotRequest = createMockRequest({
    url: '/api/matches/match-1/spectator/chain'
  });
  snapshotRequest.params = {
    matchId: 'match-1'
  };
  snapshotController.get(snapshotRequest, createMockResponse(), (error) => {
    nextError = error;
  });
  assert.match(nextError.message, /snapshot failure/i);

  const evidenceController = createSpectatorChainEvidenceController({
    spectatorChainSnapshotService: {
      getEvidence() {
        throw new Error('evidence failure');
      }
    }
  });
  const evidenceRequest = createMockRequest({
    url: '/api/matches/match-1/spectator/chain/links/1/evidence'
  });
  evidenceRequest.params = {
    entryIndex: '1',
    matchId: 'match-1'
  };
  evidenceController.get(evidenceRequest, createMockResponse(), (error) => {
    nextError = error;
  });
  assert.match(nextError.message, /evidence failure/i);

  const powerupFeedController = createSpectatorPowerupFeedController({
    matchRuntimeService: {
      getMatch(matchId) {
        return matchId === 'match-1'
          ? {
              matchId
            }
          : null;
      }
    },
    opponentPowerupUsageService: {
      getReviewRecords() {
        return [
          {
            reviewRecordId: 'review-1'
          }
        ];
      }
    },
    powerupFeedbackService: {
      getHistory() {
        return [
          {
            historyEntryId: 'history-1'
          }
        ];
      }
    }
  });
  const powerupFeedRequest = createMockRequest({
    url: '/api/matches/match-1/spectator/powerups/feed'
  });
  powerupFeedRequest.params = {
    matchId: 'match-1'
  };
  const powerupFeedResponse = createMockResponse();
  nextError = null;
  powerupFeedController.get(powerupFeedRequest, powerupFeedResponse, (error) => {
    nextError = error ?? null;
  });
  assert.equal(nextError, null);
  assert.deepEqual(powerupFeedResponse._getJSONData(), {
    feedbackHistory: [
      {
        historyEntryId: 'history-1'
      }
    ],
    matchId: 'match-1',
    opponentUsageReviewRecords: [
      {
        reviewRecordId: 'review-1'
      }
    ]
  });

  powerupFeedRequest.params = {
    matchId: 'match-missing'
  };
  powerupFeedController.get(powerupFeedRequest, createMockResponse(), (error) => {
    nextError = error;
  });
  assert.match(nextError.message, /No active match exists/i);
});

test('spectator snapshot and resync helpers cover fallback evidence and error branches', () => {
  const spectatorChainSnapshotService = createSpectatorChainSnapshotService({
    matchRuntimeService: {
      getMatch() {
        return {
          chainPlayerIds: ['unknown-player', '8477934', '8478402'],
          currentPlayerId: '8478402',
          matchId: 'match-1',
          spectatorModeEnabled: true,
          status: 'active'
        };
      },
      listSubmissions() {
        return [
          {
            outcome: 'accepted',
            receivedAt: '2026-03-15T18:00:00.000Z',
            response: {
              body: {
                canonicalPlayerId: '8477934',
                chainEntryId: 'chain-entry-bad',
                validationStatus: 'accepted'
              }
            },
            submissionId: 'submission-ignored'
          },
          {
            outcome: 'accepted',
            receivedAt: '2026-03-15T18:01:00.000Z',
            response: {
              body: {
                canonicalPlayerId: '8477934',
                chainEntryId: 'chain-entry-1',
                evidenceSummary: null,
                validationStatus: 'accepted'
              }
            },
            submissionId: 'submission-no-evidence'
          },
          {
            outcome: 'accepted',
            receivedAt: '2026-03-15T18:02:00.000Z',
            response: {
              body: {
                canonicalPlayerId: '8478402',
                chainEntryId: 'chain-entry-2',
                evidenceSummary: {
                  seasonLabel: null,
                  teamDisplayName: null,
                  teamId: null
                },
                validationStatus: 'accepted'
              }
            },
            submissionId: 'submission-empty-team'
          }
        ];
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer(canonicalPlayerId) {
        if (canonicalPlayerId === '8477934') {
          return {
            displayName: 'Leon Draisaitl'
          };
        }

        return null;
      }
    },
    spectatorChainPolicy: {
      resolveVisibility() {
        return {
          message: null,
          visibilityStatus: 'available'
        };
      }
    }
  });

  const entries = spectatorChainSnapshotService.buildEntries('match-1');
  assert.equal(entries[0].playerName, 'unknown-player');
  assert.equal(entries[1].playerName, 'Leon Draisaitl');

  const blankNameSnapshotService = createSpectatorChainSnapshotService({
    matchRuntimeService: {
      getMatch() {
        return {
          chainPlayerIds: ['  '],
          currentPlayerId: '8478402',
          matchId: 'match-blank-name',
          spectatorModeEnabled: true,
          status: 'active'
        };
      },
      listSubmissions() {
        return [];
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer() {
        throw new Error('should not resolve blank canonical player ids');
      }
    },
    spectatorChainPolicy: {
      resolveVisibility() {
        return {
          message: null,
          visibilityStatus: 'available'
        };
      }
    }
  });
  assert.equal(blankNameSnapshotService.buildEntries('match-blank-name')[0].playerName, '');

  const nullFallbackSnapshotService = createSpectatorChainSnapshotService({
    matchRuntimeService: {
      getMatch() {
        return {
          chainPlayerIds: null,
          currentPlayerId: '8478402',
          matchId: 'match-null-fallbacks',
          spectatorModeEnabled: true,
          status: 'active'
        };
      },
      listSubmissions() {
        return [
          {
            outcome: 'accepted',
            receivedAt: '2026-03-15T18:00:00.000Z',
            response: null,
            submissionId: 'submission-missing-body'
          },
          {
            outcome: 'accepted',
            receivedAt: null,
            response: {
              body: {
                canonicalPlayerId: '8478402',
                chainEntryId: 'chain-entry-1',
                validationStatus: 'accepted'
              }
            },
            snapshotAfter: {
              capturedAt: '2026-03-15T18:04:00.000Z'
            },
            submissionId: 'submission-snapshot-timestamp'
          },
          {
            outcome: 'accepted',
            receivedAt: null,
            response: {
              body: {
                canonicalPlayerId: '8477934',
                chainEntryId: 'chain-entry-2',
                validationStatus: 'accepted'
              }
            },
            snapshotAfter: null,
            submissionId: 'submission-null-timestamp'
          }
        ];
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer() {
        return null;
      }
    },
    spectatorChainPolicy: {
      resolveVisibility() {
        return {
          message: null,
          visibilityStatus: 'available'
        };
      }
    }
  });
  assert.deepEqual(
    nullFallbackSnapshotService.listAcceptedSubmissions('match-null-fallbacks'),
    [
      {
        canonicalPlayerId: '8478402',
        evidenceSummary: null,
        entryIndex: 1,
        submissionId: 'submission-snapshot-timestamp',
        timestamp: '2026-03-15T18:04:00.000Z'
      },
      {
        canonicalPlayerId: '8477934',
        evidenceSummary: null,
        entryIndex: 2,
        submissionId: 'submission-null-timestamp',
        timestamp: null
      }
    ]
  );
  assert.deepEqual(nullFallbackSnapshotService.buildEntries('match-null-fallbacks'), []);
  assert.equal(
    nullFallbackSnapshotService.getSnapshot({
      matchId: 'match-null-fallbacks'
    }).snapshotVersion,
    0
  );

  assert.throws(
    () =>
      spectatorChainSnapshotService.getEvidence({
        entryIndex: 1,
        matchId: 'match-1'
      }),
    /Evidence is unavailable/i
  );
  assert.throws(
    () =>
      spectatorChainSnapshotService.getEvidence({
        entryIndex: 5,
        matchId: 'match-1'
      }),
    /No chain entry exists/i
  );
  assert.throws(
    () =>
      spectatorChainSnapshotService.getEvidence({
        entryIndex: -1,
        matchId: 'match-1'
      }),
    /No chain entry exists/i
  );
  assert.deepEqual(
    spectatorChainSnapshotService.getEvidence({
      entryIndex: 2,
      matchId: 'match-1'
    }),
    {
      entryIndex: 2,
      season: '',
      teamName: ''
    }
  );

  const spectatorChainWs = createSpectatorChainWs();
  const spectatorChainMetrics = createSpectatorChainMetrics();
  let shouldThrowFallbackError = false;
  const resyncService = createSpectatorChainResyncService({
    clock: {
      now() {
        return new Date('2026-03-15T18:03:00.000Z');
      }
    },
    spectatorChainMetrics,
    spectatorChainSnapshotService: {
      getSnapshot() {
        if (shouldThrowFallbackError) {
          throw {
            retryAfterSeconds: 7,
            retryable: false
          };
        }

        return {
          entries: [
            {
              entryIndex: 0,
              playerName: 'Connor McDavid'
            }
          ],
          matchId: 'match-2',
          snapshotVersion: 0,
          visibilityStatus: 'available'
        };
      }
    },
    spectatorChainWs
  });

  const availableSnapshotEvent = resyncService.publishSnapshot({
    matchId: 'match-2'
  });
  assert.equal(availableSnapshotEvent.payload.correlationId, undefined);

  shouldThrowFallbackError = true;
  assert.throws(
    () =>
      resyncService.publishSnapshot({
        matchId: 'match-2'
      })
  );
  assert.deepEqual(spectatorChainWs.listPublishedEvents('match-2').at(-1).payload, {
    errorCode: 'spectator_chain_unavailable',
    matchId: 'match-2',
    message: 'The spectator chain is temporarily unavailable.',
    retryAfterSeconds: 7,
    retryable: false
  });

  const restrictedSnapshotService = createSpectatorChainSnapshotService({
    matchRuntimeService: {
      getMatch() {
        return {
          chainPlayerIds: ['8478402'],
          currentPlayerId: '8478402',
          matchId: 'match-3',
          spectatorModeEnabled: true,
          status: 'active'
        };
      },
      listSubmissions() {
        return [];
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer() {
        return null;
      }
    },
    spectatorChainPolicy: {
      resolveVisibility() {
        return {
          message: 'Hidden until the match is over.',
          visibilityStatus: 'restricted_live'
        };
      }
    }
  });
  assert.throws(
    () =>
      restrictedSnapshotService.getEvidence({
        entryIndex: 1,
        matchId: 'match-3'
      }),
    /Evidence is unavailable/i
  );

  const retryableResyncService = createSpectatorChainResyncService({
    clock: {
      now() {
        return new Date('2026-03-15T18:03:00.000Z');
      }
    },
    spectatorChainMetrics: createSpectatorChainMetrics(),
    spectatorChainSnapshotService: {
      getSnapshot() {
        throw {
          errorCode: '',
          message: '',
          retryable: true,
          status: 400
        };
      }
    },
    spectatorChainWs: createSpectatorChainWs()
  });
  assert.throws(
    () =>
      retryableResyncService.publishSnapshot({
        matchId: 'match-4'
      })
  );

  const nonRetryableStatusResyncService = createSpectatorChainResyncService({
    clock: {
      now() {
        return new Date('2026-03-15T18:03:00.000Z');
      }
    },
    spectatorChainMetrics: createSpectatorChainMetrics(),
    spectatorChainSnapshotService: {
      getSnapshot() {
        throw {
          status: 400
        };
      }
    },
    spectatorChainWs: createSpectatorChainWs()
  });
  assert.throws(
    () =>
      nonRetryableStatusResyncService.publishSnapshot({
        matchId: 'match-5'
      })
  );
});

test('spectator chain update publisher returns null for restricted, empty, and single-entry snapshots', () => {
  const { context } = createTestApp();
  const spectatorChainUpdatePublisher = context.spectate.services.spectatorChainUpdatePublisher;
  const spectatorChainSnapshotService = context.spectate.services.spectatorChainSnapshotService;
  const matchRuntimeService = context.validation.services.matchRuntimeService;

  matchRuntimeService.createMatch({
    currentPlayerId: '8478402',
    matchId: 'match-restricted',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    spectatorChainVisibility: 'restricted_live',
    turnId: 'turn-1'
  });
  assert.equal(
    spectatorChainUpdatePublisher.publishAcceptedUpdate({
      matchId: 'match-restricted'
    }),
    null
  );

  const originalGetSnapshot = spectatorChainSnapshotService.getSnapshot;
  spectatorChainSnapshotService.getSnapshot = () => ({
    entries: [],
    matchId: 'match-empty-chain',
    snapshotVersion: 0,
    visibilityStatus: 'available'
  });
  try {
    assert.equal(
      spectatorChainUpdatePublisher.publishAcceptedUpdate({
        matchId: 'match-empty-chain'
      }),
      null
    );
  } finally {
    spectatorChainSnapshotService.getSnapshot = originalGetSnapshot;
  }

  matchRuntimeService.createMatch({
    currentPlayerId: '8478402',
    matchId: 'match-single-entry',
    participants: [
      {
        accountId: 'account-2',
        participantId: 'participant-2',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });
  assert.equal(
    spectatorChainUpdatePublisher.publishAcceptedUpdate({
      matchId: 'match-single-entry'
    }),
    null
  );
});

test('spectator chain evidence uses authoritative validation-detail season and team fallbacks when primary records are missing', () => {
  const spectatorChainSnapshotService = createSpectatorChainSnapshotService({
    chainSnapshotService: {
      getSnapshot() {
        return {
          entries: [
            {
              entryId: 'chain-entry-0',
              orderIndex: 0
            },
            {
              entryId: 'chain-entry-1',
              orderIndex: 1,
              validationDetail: {
                seasonRange: '2021-2022',
                teamName: 'Calgary Flames'
              }
            }
          ],
          matchId: 'match-authoritative-fallback',
          snapshotVersion: 1,
          visibilityStatus: 'available'
        };
      }
    },
    matchRuntimeService: {
      getMatch() {
        return {
          chainPlayerIds: ['8478402', '8477934'],
          currentPlayerId: '8477934',
          matchId: 'match-authoritative-fallback',
          spectatorModeEnabled: true,
          status: 'active'
        };
      },
      listSubmissions() {
        return [
          {
            outcome: 'accepted',
            receivedAt: '2026-03-15T18:00:00.000Z',
            response: {
              body: {
                canonicalPlayerId: '8477934',
                chainEntryId: 'chain-entry-1',
                validationStatus: 'accepted'
              }
            },
            submissionId: 'submission-authoritative-fallback'
          }
        ];
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer() {
        return null;
      }
    },
    spectatorChainPolicy: {
      resolveVisibility() {
        return {
          message: null,
          visibilityStatus: 'available'
        };
      }
    }
  });

  assert.deepEqual(
    spectatorChainSnapshotService.getEvidence({
      entryIndex: 1,
      matchId: 'match-authoritative-fallback'
    }),
    {
      entryIndex: 1,
      season: '2021-2022',
      teamName: 'Calgary Flames'
    }
  );
});

test('spectator chain evidence derives team and season from primary-record fallbacks when one side is missing', () => {
  const makeService = (primaryRecord) =>
    createSpectatorChainSnapshotService({
      chainSnapshotService: {
        getSnapshot() {
          return {
            entries: [
              {
                entryId: 'chain-entry-0',
                orderIndex: 0
              },
              {
                entryId: 'chain-entry-1',
                explanationDetail: {
                  supportingRecords: [primaryRecord]
                },
                orderIndex: 1
              }
            ],
            matchId: 'match-authoritative-primary-fallbacks',
            snapshotVersion: 1,
            visibilityStatus: 'available'
          };
        }
      },
      matchRuntimeService: {
        getMatch() {
          return {
            chainPlayerIds: ['8478402', '8477934'],
            currentPlayerId: '8477934',
            matchId: 'match-authoritative-primary-fallbacks',
            spectatorModeEnabled: true,
            status: 'active'
          };
        },
        listSubmissions() {
          return [
            {
              outcome: 'accepted',
              receivedAt: '2026-03-15T18:00:00.000Z',
              response: {
                body: {
                  canonicalPlayerId: '8477934',
                  chainEntryId: 'chain-entry-1',
                  validationStatus: 'accepted'
                }
              },
              submissionId: 'submission-authoritative-primary-fallbacks'
            }
          ];
        }
      },
      playerRelationshipRepository: {
        findCanonicalPlayer() {
          return null;
        }
      },
      spectatorChainPolicy: {
        resolveVisibility() {
          return {
            message: null,
            visibilityStatus: 'available'
          };
        }
      }
    });

  const teamOnlyService = makeService({
    isPrimary: true,
    seasonLabel: '   ',
    teamId: 'ANA',
    teamDisplayName: '   '
  });
  assert.deepEqual(
    teamOnlyService.getEvidence({
      entryIndex: 1,
      matchId: 'match-authoritative-primary-fallbacks'
    }),
    {
      entryIndex: 1,
      season: '',
      teamName: 'ANA'
    }
  );

  const seasonOnlyService = makeService({
    isPrimary: true,
    seasonLabel: '2022-2023',
    teamId: '   ',
    teamDisplayName: '   '
  });
  assert.deepEqual(
    seasonOnlyService.getEvidence({
      entryIndex: 1,
      matchId: 'match-authoritative-primary-fallbacks'
    }),
    {
      entryIndex: 1,
      season: '2022-2023',
      teamName: ''
    }
  );
});

test('spectator chain snapshot, resync, realtime, and controllers expose authoritative read-only data', async () => {
  const harness = await createUc22Harness();

  try {
    const acceptedResponse = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc22SubmissionPayload(),
      harness.submitterHeaders
    );
    assert.equal(acceptedResponse.status, 202);

    const snapshotService = harness.context.spectate.services.spectatorChainSnapshotService;
    const snapshot = snapshotService.getSnapshot({
      matchId: harness.matchId
    });
    assert.equal(snapshot.visibilityStatus, 'available');
    assert.equal(snapshot.entries[0].playerId, '8478402');
    assert.equal(snapshot.entries[1].playerId, '8477934');
    assert.equal(snapshot.entries[0].playerName, 'Connor McDavid');
    assert.equal(snapshot.entries[1].playerName, 'Leon Draisaitl');
    assert.equal(
      snapshot.entries[1].explanationDetail.supportingRecords[0].teamDisplayName,
      'Edmonton Oilers'
    );
    assert.equal(
      snapshot.entries[1].validationDetail.teamName,
      'Edmonton Oilers'
    );
    assert.equal(snapshot.lastEntryIndex, 1);

    const evidence = snapshotService.getEvidence({
      entryIndex: 1,
      matchId: harness.matchId
    });
    assert.equal(evidence.entryIndex, 1);
    assert.equal(evidence.teamName, 'Edmonton Oilers');
    assert.equal(evidence.season, '2025-2026');

    assert.throws(
      () =>
        snapshotService.getEvidence({
          entryIndex: 0,
          matchId: harness.matchId
        }),
      /Evidence is unavailable/
    );

    const resyncService = harness.context.spectate.services.spectatorChainResyncService;
    const resyncSnapshot = resyncService.publishSnapshot({
      correlationId: 'corr-1',
      matchId: harness.matchId
    });
    assert.equal(resyncSnapshot.eventType, 'chain.snapshot');
    assert.equal(resyncSnapshot.payload.correlationId, 'corr-1');

    const resyncReplay = resyncService.requestAuthoritativeResync({
      correlationId: 'corr-2',
      matchId: harness.matchId,
      reason: 'out_of_order_update'
    });
    assert.equal(resyncReplay.eventType, 'chain.snapshot');
    assert.deepEqual(
      harness.context.spectate.realtime.spectatorChainWs
        .listPublishedEvents(harness.matchId)
        .map((event) => event.eventType),
      ['chain.update', 'chain.snapshot', 'chain.resync_required', 'chain.snapshot']
    );
    assert.equal(harness.context.spectate.services.spectatorChainMetrics.listUpdateRecords().length, 1);
    assert.equal(harness.context.spectate.services.spectatorChainMetrics.listResyncRecords().length, 1);

    const channel = createSpectatorChainWs();
    const deliveredEvents = [];
    const unsubscribe = channel.subscribe('match-live', (event) => {
      deliveredEvents.push(event);
    });
    channel.publishChainSnapshot({
      matchId: 'match-live',
      payload: {
        entries: [],
        matchId: 'match-live',
        snapshotVersion: 0,
        visibilityStatus: 'available'
      }
    });
    unsubscribe();
    channel.publishChainError({
      matchId: 'match-live',
      payload: {
        errorCode: 'oops',
        matchId: 'match-live',
        message: 'Oops.',
        retryable: true
      }
    });
    assert.equal(deliveredEvents.length, 1);
    assert.equal(channel.listPublishedEvents('match-live').length, 2);
    channel.clear();
    assert.deepEqual(channel.listPublishedEvents('match-live'), []);

    const spectatorTurnStateController = createSpectatorTurnStateController({
      matchTurnStateService: harness.context.validation.services.matchTurnStateService
    });
    const turnStateRequest = createMockRequest({
      headers: harness.spectatorHeaders,
      url: `/api/matches/${harness.matchId}/spectator/turn-state`
    });
    turnStateRequest.params = {
      matchId: harness.matchId
    };
    turnStateRequest.query = {};
    const turnStateResponse = createMockResponse();
    let nextError = null;
    spectatorTurnStateController.get(turnStateRequest, turnStateResponse, (error) => {
      nextError = error ?? null;
    });
    assert.equal(nextError, null);
    assert.equal(turnStateResponse.statusCode, 200);
    assert.equal(turnStateResponse._getJSONData().isCurrentUsersTurn, false);

    const spectatorChainHttpController = createSpectatorChainHttpController({
      spectatorChainSnapshotService: snapshotService
    });
    const snapshotRequest = createMockRequest({
      headers: harness.spectatorHeaders,
      url: `/api/matches/${harness.matchId}/spectator/chain`
    });
    snapshotRequest.params = {
      matchId: harness.matchId
    };
    const snapshotResponse = createMockResponse();
    spectatorChainHttpController.get(snapshotRequest, snapshotResponse, (error) => {
      nextError = error ?? null;
    });
    assert.equal(nextError, null);
    assert.equal(snapshotResponse._getJSONData().entries.length, 2);

    const spectatorChainEvidenceController = createSpectatorChainEvidenceController({
      spectatorChainSnapshotService: snapshotService
    });
    const evidenceRequest = createMockRequest({
      headers: harness.spectatorHeaders,
      url: `/api/matches/${harness.matchId}/spectator/chain/links/1/evidence`
    });
    evidenceRequest.params = {
      entryIndex: '1',
      matchId: harness.matchId
    };
    const evidenceResponse = createMockResponse();
    spectatorChainEvidenceController.get(evidenceRequest, evidenceResponse, (error) => {
      nextError = error ?? null;
    });
    assert.equal(nextError, null);
    assert.equal(evidenceResponse._getJSONData().teamName, 'Edmonton Oilers');

    const restrictedHarness = await createUc22Harness({
      restrictedLive: true
    });
    try {
      const restrictedEvent = restrictedHarness.context.spectate.services.spectatorChainResyncService.publishSnapshot({
        matchId: restrictedHarness.matchId
      });
      assert.equal(restrictedEvent.eventType, 'chain.restricted');
    } finally {
      await restrictedHarness.close();
    }

    const missingMatchHarness = await createUc22Harness();
    try {
      assert.throws(
        () =>
          missingMatchHarness.context.spectate.services.spectatorChainResyncService.publishSnapshot({
            matchId: 'match-missing'
          }),
        /No active match exists/
      );
      const errorEvent =
        missingMatchHarness.context.spectate.realtime.spectatorChainWs.listPublishedEvents(
          'match-missing'
        )[0];
      assert.equal(errorEvent.eventType, 'chain.error');
    } finally {
      await missingMatchHarness.close();
    }
  } finally {
    await harness.close();
  }
});

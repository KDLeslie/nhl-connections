/* Purpose: Close remaining UC-42 sync/realtime and related branch coverage gaps with deterministic unit tests. */
import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import { ApiError, errorHandler } from '../../src/api/error-handler.js';
import { createSyncAccessControl } from '../../src/api/middleware/sync-access-control.js';
import { createSyncDiagnosticsRoutes } from '../../src/api/routes/sync-diagnostics-routes.js';
import { validateConnectionSubmissionRequest } from '../../src/api/schemas/connectionValidationSchemas.js';
import { createSyncChannelRouter } from '../../src/api/websocket/sync-channel-router.js';
import { createPlayerRelationshipRepository } from '../../src/graph/player-relationship-repository.js';
import { createTeammateRelationshipRecord, TEAMMATE_RELATIONSHIP_STATUSES } from '../../src/models/teammate-relationship-record.js';
import { createDesynchronizationIncident } from '../../src/models/sync/desynchronization-incident.js';
import { createMatchSynchronizationState } from '../../src/models/sync/match-synchronization-state.js';
import { createParticipantConnectionSession } from '../../src/models/sync/participant-connection-session.js';
import { createReconnectAttemptRecord } from '../../src/models/sync/reconnect-attempt-record.js';
import { createSynchronizationUpdateEvent, SYNC_EVENT_TYPES } from '../../src/models/sync/synchronization-update-event.js';
import { createMatchTurnWebSocketServer } from '../../src/realtime/matchTurnWebSocketServer.js';
import { createRankedMatchmakingWebSocketServer } from '../../src/realtime/rankedMatchmakingWebSocketServer.js';
import { ROLES } from '../../src/security/roles.js';
import { createConnectionPolicyService } from '../../src/services/sync/connection-policy-service.js';
import { createDesyncDetectionService } from '../../src/services/sync/desync-detection-service.js';
import { createReconnectOrchestratorService } from '../../src/services/sync/reconnect-orchestrator-service.js';
import { createResyncSnapshotService } from '../../src/services/sync/resync-snapshot-service.js';
import { createSyncDiagnosticsRepository } from '../../src/services/sync/sync-diagnostics-repository.js';
import { createTurnTimeoutOutcomeService } from '../../src/services/sync/turn-timeout-outcome-service.js';
import { createTurnTimerBroadcastService } from '../../src/services/sync/turn-timer-broadcast-service.js';
import { createVersionOrderingService } from '../../src/services/sync/version-ordering-service.js';
import { createMockRequest } from '../helpers/mock-http.js';
import { getJson } from '../helpers/http.js';

function createFakeSocket({ destroyAfterWriteCount = null } = {}) {
  const handlers = new Map();
  const writes = [];
  let writeCount = 0;

  return {
    destroyed: false,
    writes,
    destroy() {
      this.destroyed = true;
    },
    emit(eventName, value) {
      handlers.get(eventName)?.(value);
    },
    on(eventName, handler) {
      handlers.set(eventName, handler);
    },
    write(chunk) {
      writes.push(chunk);
      writeCount += 1;
      if (Number.isInteger(destroyAfterWriteCount) && writeCount >= destroyAfterWriteCount) {
        this.destroyed = true;
      }
    }
  };
}

function decodeFramePayload(frame) {
  const buffer = Buffer.isBuffer(frame) ? frame : Buffer.from(frame, 'utf8');
  const lengthTag = buffer[1] & 0x7f;
  let payloadOffset = 2;
  let payloadLength = lengthTag;

  if (lengthTag === 126) {
    payloadLength = buffer.readUInt16BE(2);
    payloadOffset = 4;
  } else if (lengthTag === 127) {
    payloadLength = Number(buffer.readBigUInt64BE(2));
    payloadOffset = 10;
  }

  return buffer.subarray(payloadOffset, payloadOffset + payloadLength).toString('utf8');
}

function runMiddleware(middleware, request) {
  return new Promise((resolve) => {
    middleware(request, {}, (error) => {
      resolve(error ?? null);
    });
  });
}

function seedRelationshipRecord({
  playerAId,
  playerBId,
  relationshipStatus = TEAMMATE_RELATIONSHIP_STATUSES.ACTIVE
}) {
  return createTeammateRelationshipRecord({
    batchId: 'batch-sync-last-mile',
    lastValidatedFromSourceAt: '2026-03-25T18:00:00.000Z',
    playerAId,
    playerBId,
    relationshipStatus,
    sourceSnapshotId: 'snapshot-sync-last-mile',
    supportingGameId: `${playerAId}-${playerBId}-game`,
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '2025-2026',
    supportingTeamId: '22'
  });
}

test('sync access control supports guest subscription and blocks unauthorized admin diagnostics review', async () => {
  const syncAccessControl = createSyncAccessControl({
    guestSessionModel: {
      findById(sessionId) {
        if (sessionId !== 'guest-session-1') {
          return null;
        }

        return {
          guestSessionId: sessionId,
          status: 'active'
        };
      }
    },
    participantLookup: {
      isParticipant() {
        return true;
      }
    },
    reviewLookup: {
      canReview() {
        return false;
      }
    }
  });

  const guestRequest = createMockRequest({
    headers: {
      'x-guest-session-id': 'guest-session-1',
      'x-match-participant-id': 'participant-1',
      'x-player-role': ROLES.GUEST_USER
    },
    method: 'GET',
    url: '/api/matches/match-1/sync'
  });
  guestRequest.params = {
    matchId: 'match-1'
  };
  guestRequest.query = {};

  await new Promise((resolve, reject) => {
    syncAccessControl.requireMatchSubscription()(guestRequest, {}, (error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(null);
    });
  });
  assert.equal(guestRequest.syncActor.role, ROLES.GUEST_USER);
  assert.equal(guestRequest.syncActor.guestSessionId, 'guest-session-1');

  const adminDiagnosticsRequest = createMockRequest({
    headers: {
      'x-player-role': ROLES.ADMIN
    },
    method: 'GET',
    url: '/api/matches/match-1/sync-diagnostics'
  });
  adminDiagnosticsRequest.params = {
    matchId: 'match-1'
  };
  adminDiagnosticsRequest.query = {};

  const deniedError = await new Promise((resolve) => {
    syncAccessControl.requireDiagnosticsAccess()(adminDiagnosticsRequest, {}, (error) => {
      resolve(error);
    });
  });

  assert.equal(deniedError instanceof ApiError, true);
  assert.equal(deniedError.errorCode, 'sync_access_forbidden');
  assert.equal(deniedError.status, 403);
});

test('sync diagnostics routes return summary and incident payloads with query filters', async () => {
  const summaryCalls = [];
  const incidentCalls = [];
  const app = express();
  app.use(
    createSyncDiagnosticsRoutes({
      diagnosticsRepository: {
        getSummary(matchId, thresholdMs) {
          summaryCalls.push({
            matchId,
            thresholdMs
          });
          return {
            desyncIncidentCount: 1,
            matchId,
            persistentDesyncThresholdMs: thresholdMs,
            reconnectAttemptCount: 2
          };
        },
        listIncidents(filters) {
          incidentCalls.push(filters);
          return [
            {
              incidentId: 'incident-1',
              matchId: filters.matchId,
              playerId: filters.playerId ?? 'participant-1'
            }
          ];
        }
      },
      syncAccessControl: {
        requireDiagnosticsAccess() {
          return (request, _response, next) => {
            request.syncActor = {
              role: ROLES.ADMIN
            };
            next();
          };
        }
      }
    })
  );
  app.use(errorHandler);

  const diagnosticsResponse = await getJson(app, '/api/matches/match-routes/sync-diagnostics');
  const incidentsResponse = await getJson(
    app,
    '/api/matches/match-routes/sync-incidents?from=2026-03-25T18:00:00.000Z&to=2026-03-25T18:05:00.000Z&playerId=participant-9'
  );

  assert.equal(diagnosticsResponse.status, 200);
  assert.equal(diagnosticsResponse.body.matchId, 'match-routes');
  assert.equal(summaryCalls.length, 1);
  assert.equal(summaryCalls[0].matchId, 'match-routes');

  assert.equal(incidentsResponse.status, 200);
  assert.equal(incidentsResponse.body.matchId, 'match-routes');
  assert.equal(incidentsResponse.body.incidents.length, 1);
  assert.equal(incidentCalls.length, 1);
  assert.deepEqual(incidentCalls[0], {
    from: '2026-03-25T18:00:00.000Z',
    matchId: 'match-routes',
    playerId: 'participant-9',
    to: '2026-03-25T18:05:00.000Z'
  });
});

test('connection submission schema handles omitted canonical ids and rejects non-string canonical ids', () => {
  const blankCanonicalIdResult = validateConnectionSubmissionRequest({
    submissionId: 'submission-blank-id',
    submittedCanonicalPlayerId: '   ',
    submittedPlayerText: 'Connor McDavid',
    turnId: 'turn-1'
  });
  const invalidCanonicalTypeResult = validateConnectionSubmissionRequest({
    submissionId: 'submission-invalid-id',
    submittedCanonicalPlayerId: 8478402,
    submittedPlayerText: 'Connor McDavid',
    turnId: 'turn-1'
  });

  assert.equal(blankCanonicalIdResult.isValid, true);
  assert.equal('submittedCanonicalPlayerId' in blankCanonicalIdResult.input, false);

  assert.equal(invalidCanonicalTypeResult.isValid, false);
  assert.equal(
    invalidCanonicalTypeResult.fieldErrors.some(
      (error) => error.field === 'submittedCanonicalPlayerId' && error.reason === 'invalid_field_type'
    ),
    true
  );
});

test('sync channel router delegates sync-event listing to the broadcast service', () => {
  const expectedEvents = [
    {
      eventId: 'sync-event-1'
    }
  ];
  const router = createSyncChannelRouter({
    broadcastService: {
      listPublishedEvents(matchId) {
        return matchId === 'match-sync-router' ? expectedEvents : [];
      }
    }
  });

  assert.deepEqual(router.listSyncEvents('match-sync-router'), expectedEvents);
  assert.deepEqual(router.listSyncEvents('other-match'), []);
});

test('player relationship repository excludes inactive teammate edges unless explicitly requested', () => {
  const repository = createPlayerRelationshipRepository();

  repository.upsertTeammateRelationship(
    seedRelationshipRecord({
      playerAId: 'player-a',
      playerBId: 'player-b'
    })
  );
  repository.upsertTeammateRelationship(
    seedRelationshipRecord({
      playerAId: 'player-a',
      playerBId: 'player-c',
      relationshipStatus: TEAMMATE_RELATIONSHIP_STATUSES.REMOVED_FROM_ACTIVE_USE
    })
  );

  assert.deepEqual(repository.listTeammateIdsForPlayer({ playerId: '   ' }), []);
  assert.deepEqual(repository.listTeammateIdsForPlayer({ playerId: 'player-a' }), ['player-b']);
  assert.deepEqual(
    repository.listTeammateIdsForPlayer({
      includeInactive: true,
      playerId: 'player-a'
    }),
    ['player-b', 'player-c']
  );
});

test('sync models enforce input invariants for desync incidents, state transitions, and event payloads', () => {
  assert.throws(
    () =>
      createDesynchronizationIncident({
        authoritativeVersion: 4,
        detectedAt: '2026-03-25T18:00:00.000Z',
        detectedClientVersion: 2,
        matchId: 'match-models',
        playerId: 'participant-1',
        resolutionOutcome: 'resynced'
      }),
    /timeToResyncMs is required/i
  );
  assert.equal(
    createDesynchronizationIncident({
      authoritativeVersion: 4,
      detectedAt: '2026-03-25T18:00:00.000Z',
      detectedClientVersion: 2,
      matchId: 'match-models',
      playerId: 'participant-1'
    }).isPersistent(new Date('2026-03-25T18:10:00.000Z')),
    false
  );
  assert.equal(
    createDesynchronizationIncident({
      authoritativeVersion: 4,
      detectedAt: '2026-03-25T18:00:00.000Z',
      detectedClientVersion: 2,
      matchId: 'match-models',
      newerAuthoritativeUpdateReceivedAt: '2026-03-25T18:00:01.000Z',
      playerId: 'participant-1',
      resolvedAt: '2026-03-25T18:00:02.000Z'
    }).isPersistent(new Date('2026-03-25T18:10:00.000Z')),
    false
  );

  assert.throws(
    () =>
      createMatchSynchronizationState({
        currentTurnOwnerId: 'participant-1',
        matchId: '',
        timerRemainingMs: 10_000
      }),
    /matchId must be a non-empty string/i
  );
  assert.throws(
    () =>
      createMatchSynchronizationState({
        currentTurnOwnerId: 'participant-1',
        matchId: 'match-models',
        timerRemainingMs: 'invalid'
      }),
    /timerRemainingMs must be an integer/i
  );
  assert.throws(
    () =>
      createMatchSynchronizationState({
        currentTurnOwnerId: 'participant-1',
        matchId: 'match-models',
        timerRemainingMs: -1
      }),
    /cannot be negative/i
  );

  assert.throws(
    () =>
      createParticipantConnectionSession({
        lastAppliedVersion: -1,
        matchId: 'match-models',
        playerId: 'participant-1'
      }),
    /non-negative integer/i
  );
  const connectionSession = createParticipantConnectionSession({
    lastAppliedVersion: 3,
    matchId: 'match-models',
    playerId: 'participant-1'
  });
  assert.throws(
    () =>
      connectionSession.markReconnectSucceeded({
        appliedVersion: 2,
        reconnectedAt: '2026-03-25T18:00:01.000Z'
      }),
    /must never decrease/i
  );
  assert.throws(
    () => connectionSession.withAppliedVersion(2),
    /must never decrease/i
  );

  assert.throws(
    () =>
      createReconnectAttemptRecord({
        attemptNumber: 0,
        attemptedAt: '2026-03-25T18:00:00.000Z',
        backoffDelayMs: 0,
        matchId: 'match-models',
        outcome: 'failed',
        playerId: 'participant-1'
      }),
    /positive integer/i
  );
  assert.throws(
    () =>
      createReconnectAttemptRecord({
        attemptNumber: 1,
        attemptedAt: '2026-03-25T18:00:00.000Z',
        backoffDelayMs: -1,
        matchId: 'match-models',
        outcome: 'failed',
        playerId: 'participant-1'
      }),
    /non-negative integer/i
  );
  assert.throws(
    () =>
      createReconnectAttemptRecord({
        attemptNumber: 1,
        attemptedAt: '2026-03-25T18:00:00.000Z',
        backoffDelayMs: 0,
        matchId: 'match-models',
        outcome: 'unknown',
        playerId: 'participant-1'
      }),
    /must be supported/i
  );

  assert.throws(
    () =>
      createSynchronizationUpdateEvent({
        eventType: SYNC_EVENT_TYPES.TIMER_UPDATED,
        matchId: '',
        payload: {}
      }),
    /matchId must be a non-empty string/i
  );
  assert.throws(
    () =>
      createSynchronizationUpdateEvent({
        eventType: SYNC_EVENT_TYPES.TIMER_UPDATED,
        fromVersion: 3,
        matchId: 'match-models',
        payload: {},
        toVersion: 2
      }),
    /must be monotonic/i
  );
  assert.throws(
    () =>
      createSynchronizationUpdateEvent({
        eventType: SYNC_EVENT_TYPES.TIMER_UPDATED,
        matchId: 'match-models',
        payload: {},
        timerRemainingMs: -10
      }),
    /non-negative integer/i
  );
});

test('sync services cover reconnect policy, diagnostics summaries, ordering validation, and listener lifecycle', () => {
  const policyService = createConnectionPolicyService();
  assert.equal(policyService.getReconnectWindowSeconds() > 0, true);
  assert.throws(
    () => policyService.getBackoffDelayMs(0),
    /positive integer/i
  );
  assert.equal(
    policyService.isWithinReconnectWindow({
      deadlineAt: '2026-03-25T18:00:00.000Z',
      now: '2026-03-25T18:00:01.000Z'
    }),
    false
  );

  const versionOrderingService = createVersionOrderingService();
  assert.equal(versionOrderingService.compareVersions(1, 2), -1);
  assert.throws(
    () =>
      versionOrderingService.assertNextVersion({
        currentVersion: 1,
        nextVersion: '2'
      }),
    /must be integers/i
  );
  assert.throws(
    () =>
      versionOrderingService.shouldApplyUpdate({
        incomingVersion: '2',
        lastAppliedVersion: 1
      }),
    /must be integers/i
  );

  const diagnosticsRepository = createSyncDiagnosticsRepository();
  const incidentDetectedAt = '2026-03-25T18:00:00.000Z';
  const incident = createDesynchronizationIncident({
    authoritativeVersion: 3,
    detectedAt: incidentDetectedAt,
    detectedClientVersion: 1,
    matchId: 'match-services',
    playerId: 'participant-1'
  });
  diagnosticsRepository.recordIncident(incident);
  diagnosticsRepository.recordReconnectAttempt(
    createReconnectAttemptRecord({
      attemptNumber: 1,
      attemptedAt: '2026-03-25T18:00:01.000Z',
      backoffDelayMs: 1_000,
      matchId: 'match-services',
      outcome: 'failed',
      playerId: 'participant-1'
    })
  );
  diagnosticsRepository.recordReconnectAttempt(
    createReconnectAttemptRecord({
      attemptNumber: 2,
      attemptedAt: '2026-03-25T18:00:02.000Z',
      backoffDelayMs: 2_000,
      matchId: 'match-services',
      outcome: 'success',
      playerId: 'participant-1'
    })
  );
  diagnosticsRepository.updateIncident(
    incident.resolve({
      outcome: 'resynced',
      resolvedAt: '2026-03-25T18:00:05.000Z'
    })
  );
  diagnosticsRepository.updateIncident({
    incidentId: 'missing-incident-id',
    matchId: 'match-services'
  });
  assert.equal(
    diagnosticsRepository.listIncidents({
      from: '2026-03-25T17:59:00.000Z',
      matchId: 'match-services',
      playerId: 'participant-1',
      to: '2026-03-25T18:01:00.000Z'
    }).length,
    1
  );
  assert.equal(
    diagnosticsRepository.getSummary('match-services', 3000).averageResyncTimeMs,
    5000
  );

  const fakeClock = {
    now() {
      return new Date('2026-03-25T18:00:00.000Z');
    }
  };
  const desyncDetectionService = createDesyncDetectionService({
    clock: fakeClock,
    diagnosticsRepository,
    versionOrderingService
  });
  assert.deepEqual(
    desyncDetectionService.classifyIncident('missing-match', 'missing-player'),
    {
      incident: null,
      persistent: false
    }
  );
  assert.equal(
    desyncDetectionService.reconcileIncomingEvent({
      lastAppliedVersion: 1,
      matchId: 'match-services',
      playerId: 'participant-1',
      toVersion: 2
    }).applied,
    true
  );
  assert.equal(
    desyncDetectionService.resolveIncident({
      matchId: 'missing-match',
      playerId: 'missing-player'
    }),
    null
  );

  const resyncSnapshotService = createResyncSnapshotService();
  const matchState = createMatchSynchronizationState({
    currentTurnOwnerId: 'participant-1',
    matchId: 'match-services',
    stateVersion: 2,
    timerRemainingMs: 15_000,
    turnIndex: 2
  });
  assert.equal(resyncSnapshotService.createSnapshot(matchState).eventType, SYNC_EVENT_TYPES.RESYNC_SNAPSHOT);

  const reconnectOrchestratorService = createReconnectOrchestratorService({
    clock: fakeClock,
    connectionPolicyService: policyService,
    diagnosticsRepository,
    resyncSnapshotService
  });
  assert.equal(reconnectOrchestratorService.getSession('match-services', 'participant-1'), null);
  assert.equal(
    reconnectOrchestratorService.finalizeReconnect({
      matchState,
      playerId: 'participant-1'
    }).session.connectionState,
    'connected'
  );
  assert.equal(
    reconnectOrchestratorService.expireReconnectWindow({
      matchId: 'missing-match',
      playerId: 'missing-player'
    }),
    null
  );

  const timeoutService = createTurnTimeoutOutcomeService();
  timeoutService.resolveOutcome({
    matchId: 'match-services',
    playerId: 'participant-1',
    timerExpiredAt: '2026-03-25T18:00:10.000Z',
    turnIndex: 3,
    wasConnectedAtExpiry: false
  });
  assert.equal(timeoutService.listDecisions('match-services').length, 1);

  const turnTimerBroadcastService = createTurnTimerBroadcastService({
    clock: fakeClock,
    versionOrderingService
  });
  const observedEvents = [];
  const unsubscribe = turnTimerBroadcastService.subscribe('match-services', (event) => {
    observedEvents.push(event);
  });

  turnTimerBroadcastService.publishTimerUpdated(matchState);
  unsubscribe();
  turnTimerBroadcastService.publishTurnChanged(
    matchState,
    matchState.applyAuthoritativeUpdate({
      nextTurnOwnerId: 'participant-2',
      timerRemainingMs: 14_000
    })
  );
  assert.equal(observedEvents.length, 1);
});

test('match turn websocket server handles invalid upgrades, unauthorized requests, and successful subscriptions', async () => {
  const unauthorizedSocket = createFakeSocket();
  const unauthorizedServer = createMatchTurnWebSocketServer({
    app: {
      locals: {
        validationContext: {
          realtime: {
            turnChannel: {
              subscribe() {
                return () => {};
              }
            }
          },
          services: {
            matchSubmissionAuthGuard: {
              requireActiveParticipant() {
                return (_request, _response, next) => {
                  next({
                    message: 'Forbidden',
                    status: 403
                  });
                };
              }
            },
            matchTurnStateService: {
              getTurnState() {
                throw new Error('should not run on unauthorized requests');
              }
            }
          }
        }
      }
    }
  });

  assert.equal(
    await unauthorizedServer.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          'sec-websocket-key': 'unauthorized-key',
          upgrade: 'websocket'
        },
        url: '/ws/matches/match-1/turn-state?sessionId=session-1&participantId=participant-1'
      },
      unauthorizedSocket
    ),
    true
  );
  assert.equal(String(unauthorizedSocket.writes[0]).includes('403 Forbidden'), true);
  assert.equal(unauthorizedSocket.destroyed, true);

  const invalidUpgradeSocket = createFakeSocket();
  const invalidUpgradeServer = createMatchTurnWebSocketServer({
    app: {
      locals: {
        validationContext: {
          realtime: {
            turnChannel: {
              subscribe() {
                return () => {};
              }
            }
          },
          services: {
            matchSubmissionAuthGuard: {
              requireActiveParticipant() {
                return (_request, _response, next) => next();
              }
            },
            matchTurnStateService: {
              getTurnState() {
                return {};
              }
            }
          }
        }
      }
    }
  });
  assert.equal(
    await invalidUpgradeServer.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          upgrade: 'http'
        },
        url: '/ws/matches/match-1/turn-state'
      },
      invalidUpgradeSocket
    ),
    true
  );
  assert.equal(String(invalidUpgradeSocket.writes[0]).includes('400 Invalid WebSocket upgrade request'), true);

  let subscribedListener = null;
  let unsubscribeCalls = 0;
  const successfulSocket = createFakeSocket();
  const successfulServer = createMatchTurnWebSocketServer({
    app: {
      locals: {
        validationContext: {
          realtime: {
            turnChannel: {
              subscribe(_matchId, listener) {
                subscribedListener = listener;
                return () => {
                  unsubscribeCalls += 1;
                };
              }
            }
          },
          services: {
            matchSubmissionAuthGuard: {
              requireActiveParticipant() {
                return (requestLike, _response, next) => {
                  requestLike.matchActor = {
                    accountId: 'account-1'
                  };
                  requestLike.matchParticipant = {
                    participantId: 'participant-1'
                  };
                  next();
                };
              }
            },
            matchTurnStateService: {
              getTurnState() {
                return {
                  activePlayerId: '8478402',
                  activePlayerName: 'Connor McDavid',
                  currentParticipantId: 'participant-1',
                  matchId: 'match-1',
                  remainingMs: 25_000,
                  serverTimestamp: '2026-03-25T18:00:00.000Z',
                  turnId: 'turn-1'
                };
              }
            }
          }
        }
      }
    }
  });

  assert.equal(
    await successfulServer.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          'sec-websocket-key': 'success-key',
          upgrade: 'websocket'
        },
        url: '/ws/matches/match-1/turn-state?sessionId=session-1&participantId=participant-1'
      },
      successfulSocket
    ),
    true
  );

  assert.equal(String(successfulSocket.writes[0]).includes('101 Switching Protocols'), true);
  assert.equal(decodeFramePayload(successfulSocket.writes[1]).includes('"eventType":"match.turn.state"'), true);
  subscribedListener({
    eventType: 'match.turn.state',
    payload: {
      turnId: 'turn-2'
    }
  });
  assert.equal(decodeFramePayload(successfulSocket.writes[2]).includes('"turnId":"turn-2"'), true);
  successfulSocket.emit('close');
  successfulSocket.emit('error');
  assert.equal(unsubscribeCalls > 0, true);

  assert.equal(
    await successfulServer.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          'sec-websocket-key': 'wrong-path-key',
          upgrade: 'websocket'
        },
        url: '/ws/other/path'
      },
      createFakeSocket()
    ),
    false
  );
});

test('match turn websocket server keeps subscriptions when snapshot retrieval fails', async () => {
  let unsubscribeCalls = 0;
  const socket = createFakeSocket();
  const server = createMatchTurnWebSocketServer({
    app: {
      locals: {
        validationContext: {
          realtime: {
            turnChannel: {
              subscribe() {
                return () => {
                  unsubscribeCalls += 1;
                };
              }
            }
          },
          services: {
            matchSubmissionAuthGuard: {
              requireActiveParticipant() {
                return (requestLike, _response, next) => {
                  requestLike.matchActor = {
                    accountId: 'account-1'
                  };
                  requestLike.matchParticipant = {
                    participantId: 'participant-1'
                  };
                  next();
                };
              }
            },
            matchTurnStateService: {
              getTurnState() {
                throw new Error('snapshot unavailable');
              }
            }
          }
        }
      }
    }
  });

  assert.equal(
    await server.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          'sec-websocket-key': 'snapshot-failure-key',
          upgrade: 'websocket'
        },
        url: '/ws/matches/match-1/turn-state?sessionId=session-1&participantId=participant-1'
      },
      socket
    ),
    true
  );

  assert.equal(String(socket.writes[0]).includes('101 Switching Protocols'), true);
  assert.equal(socket.writes.length, 1);
  socket.emit('close');
  assert.equal(unsubscribeCalls, 1);
});

test('match turn websocket server ignores malformed or non-deliverable powerup events', async () => {
  let turnListener = null;
  let powerupListener = null;
  const socket = createFakeSocket();
  const server = createMatchTurnWebSocketServer({
    app: {
      locals: {
        matchPowerupContext: {
          realtime: {
            matchPowerupGateway: {
              subscribeMatchUpdates(_matchId, listener) {
                powerupListener = listener;
                return () => {};
              }
            }
          }
        },
        validationContext: {
          realtime: {
            turnChannel: {
              subscribe(_matchId, listener) {
                turnListener = listener;
                return () => {};
              }
            }
          },
          services: {
            matchSubmissionAuthGuard: {
              requireActiveParticipant() {
                return (requestLike, _response, next) => {
                  requestLike.matchActor = {
                    accountId: 'account-1'
                  };
                  requestLike.matchParticipant = {
                    participantId: 'participant-1'
                  };
                  next();
                };
              }
            },
            matchTurnStateService: {
              getTurnState() {
                return {
                  matchId: 'match-1',
                  remainingMs: 25_000,
                  serverTimestamp: '2026-03-25T18:00:00.000Z',
                  turnId: 'turn-1'
                };
              }
            }
          }
        }
      }
    }
  });

  assert.equal(
    await server.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          'sec-websocket-key': 'malformed-events-key',
          upgrade: 'websocket'
        },
        url: '/ws/matches/match-1/turn-state?sessionId=session-1&participantId=participant-1'
      },
      socket
    ),
    true
  );

  const writeCountBefore = socket.writes.length;
  turnListener({
    eventType: 'match.turn.state',
    payload: {
      turnId: 'turn-2'
    }
  });
  const writeCountAfterTurnEvent = socket.writes.length;
  powerupListener(null);
  powerupListener({
    eventType: 'powerup_activation_rejected',
    payload: null
  });
  powerupListener({
    eventType: 'unknown_event_type',
    payload: {
      participantId: 'participant-1'
    }
  });
  assert.equal(writeCountAfterTurnEvent, writeCountBefore + 1);
  assert.equal(socket.writes.length, writeCountAfterTurnEvent);
});

test('ranked matchmaking websocket server handles invalid upgrades, unauthorized requests, and event replay', async () => {
  const wrongPathSocket = createFakeSocket();
  const wrongPathServer = createRankedMatchmakingWebSocketServer({
    app: {
      locals: {
        authContext: {
          models: {
            authenticatedSessionModel: {
              findById() {
                return null;
              }
            }
          }
        },
        rankedMatchmakingContext: {
          realtime: {
            rankedMatchmakingEventPublisher: {
              listEventsForPlayer() {
                return [];
              },
              subscribe() {
                return () => {};
              }
            }
          }
        }
      }
    }
  });
  assert.equal(
    await wrongPathServer.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          'sec-websocket-key': 'wrong-path',
          upgrade: 'websocket'
        },
        url: '/ws/not-ranked'
      },
      wrongPathSocket
    ),
    false
  );

  const invalidUpgradeSocket = createFakeSocket();
  assert.equal(
    await wrongPathServer.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          upgrade: 'http'
        },
        url: '/ws/matchmaking/ranked/events?sessionId=session-1'
      },
      invalidUpgradeSocket
    ),
    true
  );
  assert.equal(String(invalidUpgradeSocket.writes[0]).includes('400 Invalid WebSocket upgrade request'), true);

  const unauthorizedSocket = createFakeSocket();
  assert.equal(
    await wrongPathServer.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          'sec-websocket-key': 'unauthorized',
          upgrade: 'websocket'
        },
        url: '/ws/matchmaking/ranked/events?sessionId='
      },
      unauthorizedSocket
    ),
    true
  );
  assert.equal(String(unauthorizedSocket.writes[0]).includes('401 Unauthorized'), true);

  let publishedCallback = null;
  let unsubscribeCalls = 0;
  const successfulSocket = createFakeSocket();
  const successfulServer = createRankedMatchmakingWebSocketServer({
    app: {
      locals: {
        authContext: {
          models: {
            authenticatedSessionModel: {
              findById(sessionId) {
                if (sessionId !== 'session-1') {
                  return null;
                }

                return {
                  accountId: 'account-1',
                  role: ROLES.REGISTERED_USER,
                  status: 'active'
                };
              }
            }
          }
        },
        rankedMatchmakingContext: {
          realtime: {
            rankedMatchmakingEventPublisher: {
              listEventsForPlayer(playerId) {
                if (playerId !== 'account:account-1') {
                  return [];
                }

                return [
                  {
                    eventType: 'ranked.queue_entered',
                    payload: {
                      requestId: 'request-1'
                    }
                  },
                  {
                    eventType: 'ranked.queue_matched',
                    payload: {
                      matchId: 'match-1'
                    }
                  }
                ];
              },
              subscribe(_playerId, callback) {
                publishedCallback = callback;
                return () => {
                  unsubscribeCalls += 1;
                };
              }
            }
          }
        }
      }
    }
  });

  assert.equal(
    await successfulServer.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          'sec-websocket-key': 'success-ranked',
          upgrade: 'websocket'
        },
        url: '/ws/matchmaking/ranked/events?sessionId=session-1'
      },
      successfulSocket
    ),
    true
  );

  assert.equal(String(successfulSocket.writes[0]).includes('101 Switching Protocols'), true);
  assert.equal(decodeFramePayload(successfulSocket.writes[1]).includes('ranked.queue_entered'), true);
  assert.equal(decodeFramePayload(successfulSocket.writes[2]).includes('ranked.queue_matched'), true);
  publishedCallback({
    eventType: 'ranked.queue_status',
    payload: {
      position: 2
    }
  });
  assert.equal(decodeFramePayload(successfulSocket.writes[3]).includes('"position":2'), true);
  successfulSocket.emit('close');
  successfulSocket.emit('error');
  assert.equal(unsubscribeCalls > 0, true);
});

test('ranked matchmaking websocket server stops replay when the socket closes during buffered sends', async () => {
  const server = createRankedMatchmakingWebSocketServer({
    app: {
      locals: {
        authContext: {
          models: {
            authenticatedSessionModel: {
              findById() {
                return {
                  accountId: 'account-1',
                  role: ROLES.REGISTERED_USER,
                  status: 'active'
                };
              }
            }
          }
        },
        rankedMatchmakingContext: {
          realtime: {
            rankedMatchmakingEventPublisher: {
              listEventsForPlayer() {
                return [
                  {
                    eventType: 'ranked.queue_entered',
                    payload: {
                      requestId: 'request-1'
                    }
                  },
                  {
                    eventType: 'ranked.queue_matched',
                    payload: {
                      matchId: 'match-1'
                    }
                  }
                ];
              },
              subscribe() {
                return () => {};
              }
            }
          }
        }
      }
    }
  });

  const socket = createFakeSocket({
    destroyAfterWriteCount: 1
  });
  assert.equal(
    await server.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          'sec-websocket-key': 'ranked-replay-break',
          upgrade: 'websocket'
        },
        url: '/ws/matchmaking/ranked/events?sessionId=session-1'
      },
      socket
    ),
    true
  );

  assert.equal(socket.writes.length, 1);
});

test('sync access control default review path and invalid registered or guest sessions return authentication errors', async () => {
  const defaultAccessControl = createSyncAccessControl();
  const adminDiagnosticsRequest = createMockRequest({
    headers: {
      'x-player-role': ROLES.ADMIN
    },
    method: 'GET',
    url: '/api/matches/match-admin/sync-diagnostics'
  });
  adminDiagnosticsRequest.params = {
    matchId: 'match-admin'
  };
  adminDiagnosticsRequest.query = {};
  assert.equal(
    await runMiddleware(defaultAccessControl.requireDiagnosticsAccess(), adminDiagnosticsRequest),
    null
  );
  assert.equal(adminDiagnosticsRequest.syncActor.role, ROLES.ADMIN);

  const registeredAccessControl = createSyncAccessControl({
    authenticatedSessionModel: {
      findById(sessionId) {
        if (sessionId !== 'session-inactive') {
          return null;
        }

        return {
          accountId: 'account-1',
          role: ROLES.REGISTERED_USER,
          status: 'revoked'
        };
      }
    },
    participantLookup: {
      isParticipant() {
        return true;
      }
    }
  });
  const inactiveRegisteredRequest = createMockRequest({
    headers: {
      'x-match-participant-id': 'participant-1',
      'x-session-id': 'session-inactive'
    },
    method: 'GET',
    url: '/api/matches/match-auth/sync'
  });
  inactiveRegisteredRequest.params = {
    matchId: 'match-auth'
  };
  inactiveRegisteredRequest.query = {};
  const inactiveRegisteredError = await runMiddleware(
    registeredAccessControl.requireMatchSubscription(),
    inactiveRegisteredRequest
  );
  assert.equal(inactiveRegisteredError instanceof ApiError, true);
  assert.equal(inactiveRegisteredError.errorCode, 'sync_authentication_required');
  assert.equal(inactiveRegisteredError.status, 401);

  const guestAccessControl = createSyncAccessControl({
    guestSessionModel: {
      findById(sessionId) {
        if (sessionId !== 'guest-inactive') {
          return null;
        }

        return {
          guestSessionId: sessionId,
          status: 'terminated'
        };
      }
    },
    participantLookup: {
      isParticipant() {
        return true;
      }
    }
  });
  const inactiveGuestRequest = createMockRequest({
    headers: {
      'x-guest-session-id': 'guest-inactive',
      'x-match-participant-id': 'participant-1',
      'x-player-role': ROLES.GUEST_USER
    },
    method: 'GET',
    url: '/api/matches/match-auth/sync'
  });
  inactiveGuestRequest.params = {
    matchId: 'match-auth'
  };
  inactiveGuestRequest.query = {};
  const inactiveGuestError = await runMiddleware(
    guestAccessControl.requireMatchSubscription(),
    inactiveGuestRequest
  );
  assert.equal(inactiveGuestError instanceof ApiError, true);
  assert.equal(inactiveGuestError.errorCode, 'sync_authentication_required');
  assert.equal(inactiveGuestError.status, 401);
});

test('sync channel router clones connection events and returns null when a sync event is absent', () => {
  const router = createSyncChannelRouter({
    broadcastService: {
      listPublishedEvents() {
        return [];
      }
    }
  });

  router.publishConnectionState('match-router-gap', {
    nested: {
      connected: true
    }
  });

  const firstRead = router.listConnectionEvents('match-router-gap');
  assert.equal(firstRead.length, 1);
  firstRead[0].payload.nested.connected = false;
  const secondRead = router.listConnectionEvents('match-router-gap');
  assert.equal(secondRead[0].payload.nested.connected, true);

  assert.equal(
    router.routeSyncEvent('match-router-gap', {
      eventId: 'missing-sync-event'
    }),
    null
  );
});

test('sync models cover unsupported event, invalid timestamp, non-monotonic incident input, and no-turn-change updates', () => {
  assert.throws(
    () =>
      createDesynchronizationIncident({
        authoritativeVersion: 2,
        detectedAt: '2026-03-25T18:00:00.000Z',
        detectedClientVersion: 3,
        matchId: 'match-model-branches',
        playerId: 'participant-1'
      }),
    /greater than or equal to detectedClientVersion/i
  );

  const unchangedTurnState = createMatchSynchronizationState({
    currentTurnOwnerId: 'participant-1',
    matchId: 'match-model-branches',
    stateVersion: 2,
    timerRemainingMs: 15_000,
    turnIndex: 7
  }).applyAuthoritativeUpdate({
    nextTurnOwnerId: 'participant-1',
    timerRemainingMs: 14_000,
    updatedAt: '2026-03-25T18:00:01.000Z'
  });
  assert.equal(unchangedTurnState.turnIndex, 7);

  const upgradedSession = createParticipantConnectionSession({
    lastAppliedVersion: 2,
    matchId: 'match-model-branches',
    playerId: 'participant-1'
  }).withAppliedVersion(4);
  assert.equal(upgradedSession.lastAppliedVersion, 4);

  assert.throws(
    () =>
      createSynchronizationUpdateEvent({
        eventType: 'unsupported_event_type',
        matchId: 'match-model-branches',
        payload: {}
      }),
    /supported synchronization event/i
  );
  assert.throws(
    () =>
      createSynchronizationUpdateEvent({
        eventType: SYNC_EVENT_TYPES.TIMER_UPDATED,
        matchId: 'match-model-branches',
        payload: {},
        publishedAt: 'not-a-timestamp'
      }),
    /ISO-8601 timestamp string/i
  );
});

test('match turn websocket server encodes large payload frames using 64-bit websocket lengths', async () => {
  let subscribedListener = null;
  const socket = createFakeSocket();
  const server = createMatchTurnWebSocketServer({
    app: {
      locals: {
        validationContext: {
          realtime: {
            turnChannel: {
              subscribe(_matchId, listener) {
                subscribedListener = listener;
                return () => {};
              }
            }
          },
          services: {
            matchSubmissionAuthGuard: {
              requireActiveParticipant() {
                return (requestLike, _response, next) => {
                  requestLike.matchActor = {
                    accountId: 'account-1'
                  };
                  requestLike.matchParticipant = {
                    participantId: 'participant-1'
                  };
                  next();
                };
              }
            },
            matchTurnStateService: {
              getTurnState() {
                throw new Error('snapshot unavailable');
              }
            }
          }
        }
      }
    }
  });

  assert.equal(
    await server.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          'sec-websocket-key': 'match-large-frame-key',
          upgrade: 'websocket'
        },
        url: '/ws/matches/match-large-frame/turn-state?sessionId=session-1&participantId=participant-1'
      },
      socket
    ),
    true
  );
  assert.equal(typeof subscribedListener, 'function');

  subscribedListener({
    eventType: 'match.turn.state',
    payload: {
      blob: 'x'.repeat(70_000)
    }
  });

  const lastFrame = socket.writes.at(-1);
  assert.equal(Buffer.isBuffer(lastFrame), true);
  assert.equal(lastFrame[1], 127);
});

test('ranked matchmaking websocket server rejects non-registered sessions and encodes medium plus large replay frames', async () => {
  const unauthorizedSocket = createFakeSocket();
  const unauthorizedServer = createRankedMatchmakingWebSocketServer({
    app: {
      locals: {
        authContext: {
          models: {
            authenticatedSessionModel: {
              findById(sessionId) {
                if (sessionId !== 'session-unauthorized') {
                  return null;
                }

                return {
                  accountId: 'account-unauthorized',
                  role: ROLES.GUEST_USER,
                  status: 'active'
                };
              }
            }
          }
        },
        rankedMatchmakingContext: {
          realtime: {
            rankedMatchmakingEventPublisher: {
              listEventsForPlayer() {
                return [];
              },
              subscribe() {
                return () => {};
              }
            }
          }
        }
      }
    }
  });
  assert.equal(
    await unauthorizedServer.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          'sec-websocket-key': 'ranked-unauthorized-key',
          upgrade: 'websocket'
        },
        url: '/ws/matchmaking/ranked/events?sessionId=session-unauthorized'
      },
      unauthorizedSocket
    ),
    true
  );
  assert.equal(String(unauthorizedSocket.writes[0]).includes('401 Unauthorized'), true);

  const replaySocket = createFakeSocket();
  const replayServer = createRankedMatchmakingWebSocketServer({
    app: {
      locals: {
        authContext: {
          models: {
            authenticatedSessionModel: {
              findById() {
                return {
                  accountId: 'account-1',
                  role: ROLES.REGISTERED_USER,
                  status: 'active'
                };
              }
            }
          }
        },
        rankedMatchmakingContext: {
          realtime: {
            rankedMatchmakingEventPublisher: {
              listEventsForPlayer() {
                return [
                  {
                    eventType: 'ranked.queue_status',
                    payload: {
                      message: 'm'.repeat(256)
                    }
                  },
                  {
                    eventType: 'ranked.queue_status',
                    payload: {
                      message: 'l'.repeat(70_000)
                    }
                  }
                ];
              },
              subscribe() {
                return () => {};
              }
            }
          }
        }
      }
    }
  });
  assert.equal(
    await replayServer.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          'sec-websocket-key': 'ranked-large-frames-key',
          upgrade: 'websocket'
        },
        url: '/ws/matchmaking/ranked/events?sessionId=session-1'
      },
      replaySocket
    ),
    true
  );
  assert.equal(Buffer.isBuffer(replaySocket.writes[1]), true);
  assert.equal(replaySocket.writes[1][1], 126);
  assert.equal(replaySocket.writes[2][1], 127);
});

test('sync services cover default clock branches, snapshot fallback nulls, connected timeout outcomes, and diagnostics filtering windows', () => {
  const defaultDesyncService = createDesyncDetectionService();
  const staleOutcome = defaultDesyncService.reconcileIncomingEvent({
    lastAppliedVersion: 8,
    matchId: 'match-default-services',
    playerId: 'participant-1',
    toVersion: 6
  });
  assert.equal(staleOutcome.applied, false);
  assert.equal(staleOutcome.ignoredAsStale, true);
  assert.equal(
    defaultDesyncService.classifyIncident('match-default-services', 'participant-1').incident
      .persistentDesyncThresholdMs > 0,
    true
  );

  const reconnectServiceWithoutSnapshot = createReconnectOrchestratorService({
    clock: {
      now() {
        return new Date('2026-03-25T18:00:00.000Z');
      }
    }
  });
  const reconnectResult = reconnectServiceWithoutSnapshot.finalizeReconnect({
    matchState: createMatchSynchronizationState({
      currentTurnOwnerId: 'participant-1',
      matchId: 'match-default-services',
      stateVersion: 1,
      timerRemainingMs: 10_000
    }),
    playerId: 'participant-1'
  });
  assert.equal(reconnectResult.snapshot, null);

  const timeoutService = createTurnTimeoutOutcomeService();
  assert.equal(
    timeoutService.resolveOutcome({
      matchId: 'match-default-services',
      playerId: 'participant-1',
      timerExpiredAt: '2026-03-25T18:00:05.000Z',
      turnIndex: 1,
      wasConnectedAtExpiry: true
    }).outcome,
    'turn_completed'
  );

  const broadcastService = createTurnTimerBroadcastService();
  assert.equal(
    broadcastService.publishTimerUpdated(
      createMatchSynchronizationState({
        currentTurnOwnerId: 'participant-1',
        matchId: 'match-default-services',
        stateVersion: 1,
        timerRemainingMs: 9_000
      })
    ).eventType,
    SYNC_EVENT_TYPES.TIMER_UPDATED
  );

  const versionOrderingService = createVersionOrderingService();
  assert.equal(versionOrderingService.compareVersions(9, 4), 1);

  const diagnosticsRepository = createSyncDiagnosticsRepository();
  const storedReconnect = diagnosticsRepository.recordReconnectAttempt({
    attemptNumber: 1,
    attemptedAt: '2026-03-25T18:00:01.000Z',
    backoffDelayMs: 500,
    helper() {
      return 'ignore';
    },
    matchId: 'match-default-services',
    outcome: 'failed',
    playerId: 'participant-1'
  });
  const storedIncident = diagnosticsRepository.recordIncident({
    authoritativeVersion: 5,
    detectedAt: '2026-03-25T18:00:01.000Z',
    detectedClientVersion: 3,
    helper() {
      return 'ignore';
    },
    incidentId: 'incident-filter-1',
    matchId: 'match-default-services',
    playerId: 'participant-1'
  });
  diagnosticsRepository.recordIncident({
    authoritativeVersion: 6,
    detectedAt: '2026-03-25T18:00:03.000Z',
    detectedClientVersion: 4,
    incidentId: 'incident-filter-2',
    matchId: 'match-default-services',
    playerId: 'participant-2'
  });
  assert.equal('helper' in storedReconnect, false);
  assert.equal('helper' in storedIncident, false);
  assert.equal(
    diagnosticsRepository.listIncidents({
      matchId: 'match-default-services',
      playerId: 'participant-missing'
    }).length,
    0
  );
  assert.equal(
    diagnosticsRepository.listIncidents({
      from: '2026-03-25T18:00:02.000Z',
      matchId: 'match-default-services'
    }).some((incident) => incident.incidentId === 'incident-filter-1'),
    false
  );
  assert.equal(
    diagnosticsRepository.listIncidents({
      matchId: 'match-default-services',
      to: '2026-03-25T18:00:02.000Z'
    }).some((incident) => incident.incidentId === 'incident-filter-2'),
    false
  );
});

test('sync access control default branches cover registered fallback, guest fallback, and participant denial', async () => {
  const defaultAccessControl = createSyncAccessControl();

  const missingRegisteredSessionRequest = createMockRequest({
    headers: {
      'x-match-participant-id': 'participant-1',
      'x-session-id': 'missing-session'
    },
    method: 'GET',
    url: '/api/matches/match-default-auth/sync'
  });
  missingRegisteredSessionRequest.params = {
    matchId: 'match-default-auth'
  };
  missingRegisteredSessionRequest.query = {};
  const missingRegisteredSessionError = await runMiddleware(
    defaultAccessControl.requireMatchSubscription(),
    missingRegisteredSessionRequest
  );
  assert.equal(missingRegisteredSessionError instanceof ApiError, true);
  assert.equal(missingRegisteredSessionError.errorCode, 'sync_authentication_required');

  const missingGuestSessionRequest = createMockRequest({
    headers: {
      'x-guest-session-id': 'missing-guest-session',
      'x-match-participant-id': 'participant-1',
      'x-player-role': ROLES.GUEST_USER
    },
    method: 'GET',
    url: '/api/matches/match-default-auth/sync'
  });
  missingGuestSessionRequest.params = {
    matchId: 'match-default-auth'
  };
  missingGuestSessionRequest.query = {};
  const missingGuestSessionError = await runMiddleware(
    defaultAccessControl.requireMatchSubscription(),
    missingGuestSessionRequest
  );
  assert.equal(missingGuestSessionError instanceof ApiError, true);
  assert.equal(missingGuestSessionError.errorCode, 'sync_authentication_required');

  const accessControlWithDefaultParticipantLookup = createSyncAccessControl({
    authenticatedSessionModel: {
      findById(sessionId) {
        if (sessionId !== 'session-allowed') {
          return null;
        }

        return {
          accountId: 'account-1',
          role: ROLES.REGISTERED_USER,
          status: 'active'
        };
      }
    }
  });
  const participantDeniedRequest = createMockRequest({
    headers: {
      'x-match-participant-id': 'participant-1',
      'x-session-id': 'session-allowed'
    },
    method: 'GET',
    url: '/api/matches/match-default-auth/sync'
  });
  participantDeniedRequest.params = {
    matchId: 'match-default-auth'
  };
  participantDeniedRequest.query = {};
  const participantDeniedError = await runMiddleware(
    accessControlWithDefaultParticipantLookup.requireMatchSubscription(),
    participantDeniedRequest
  );
  assert.equal(participantDeniedError instanceof ApiError, true);
  assert.equal(participantDeniedError.errorCode, 'sync_access_forbidden');
  assert.equal(participantDeniedError.status, 403);
});

test('sync channel router returns an empty connection event list when no connection history exists', () => {
  const router = createSyncChannelRouter({
    broadcastService: {
      listPublishedEvents() {
        return [];
      }
    }
  });

  assert.deepEqual(router.listConnectionEvents('missing-match-id'), []);
});

test('match turn websocket server covers medium frame encoding and authorization fallback responses', async () => {
  let subscribedListener = null;
  const mediumFrameSocket = createFakeSocket();
  const mediumFrameServer = createMatchTurnWebSocketServer({
    app: {
      locals: {
        validationContext: {
          realtime: {
            turnChannel: {
              subscribe(_matchId, listener) {
                subscribedListener = listener;
                return () => {};
              }
            }
          },
          services: {
            matchSubmissionAuthGuard: {
              requireActiveParticipant() {
                return (requestLike, _response, next) => {
                  requestLike.matchActor = {
                    accountId: 'account-1'
                  };
                  requestLike.matchParticipant = {
                    participantId: 'participant-1'
                  };
                  next();
                };
              }
            },
            matchTurnStateService: {
              getTurnState() {
                return {
                  currentParticipantId: 'participant-1',
                  matchId: 'match-medium-frame',
                  remainingMs: 10_000,
                  serverTimestamp: '2026-03-25T18:00:00.000Z',
                  turnId: 'turn-1'
                };
              }
            }
          }
        }
      }
    }
  });
  assert.equal(
    await mediumFrameServer.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          'sec-websocket-key': 'medium-frame-key',
          upgrade: 'websocket'
        },
        url: '/ws/matches/match-medium-frame/turn-state?sessionId=session-1&participantId=participant-1'
      },
      mediumFrameSocket
    ),
    true
  );
  assert.equal(typeof subscribedListener, 'function');
  subscribedListener({
    eventType: 'match.turn.state',
    payload: {
      message: 'm'.repeat(256)
    }
  });
  assert.equal(mediumFrameSocket.writes.at(-1)[1], 126);

  const missingUpgradeSocket = createFakeSocket();
  assert.equal(
    await mediumFrameServer.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          'sec-websocket-key': 'missing-upgrade-header-key'
        },
        url: '/ws/matches/match-medium-frame/turn-state'
      },
      missingUpgradeSocket
    ),
    true
  );
  assert.equal(String(missingUpgradeSocket.writes[0]).includes('400 Invalid WebSocket upgrade request'), true);

  const authFallbackSocket = createFakeSocket();
  const authFallbackServer = createMatchTurnWebSocketServer({
    app: {
      locals: {
        validationContext: {
          realtime: {
            turnChannel: {
              subscribe() {
                return () => {};
              }
            }
          },
          services: {
            matchSubmissionAuthGuard: {
              requireActiveParticipant() {
                return (_request, _response, next) => {
                  next({});
                };
              }
            },
            matchTurnStateService: {
              getTurnState() {
                return null;
              }
            }
          }
        }
      }
    }
  });
  assert.equal(
    await authFallbackServer.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          'sec-websocket-key': 'auth-fallback-key',
          upgrade: 'websocket'
        },
        url: '/ws/matches/match-auth-fallback/turn-state?sessionId=session-1&participantId=participant-1'
      },
      authFallbackSocket
    ),
    true
  );
  assert.equal(String(authFallbackSocket.writes[0]).includes('401 Unauthorized'), true);
});

test('ranked matchmaking websocket server covers host and url fallbacks, missing upgrade header, and missing session id', async () => {
  const server = createRankedMatchmakingWebSocketServer({
    app: {
      locals: {
        authContext: {
          models: {
            authenticatedSessionModel: {
              findById() {
                return null;
              }
            }
          }
        },
        rankedMatchmakingContext: {
          realtime: {
            rankedMatchmakingEventPublisher: {
              listEventsForPlayer() {
                return [];
              },
              subscribe() {
                return () => {};
              }
            }
          }
        }
      }
    }
  });

  const fallbackRequestSocket = createFakeSocket();
  assert.equal(
    await server.handleUpgrade(
      {
        headers: {
          'sec-websocket-key': 'fallback-url-key',
          upgrade: 'websocket'
        }
      },
      fallbackRequestSocket
    ),
    false
  );
  assert.equal(fallbackRequestSocket.writes.length, 0);

  const missingUpgradeSocket = createFakeSocket();
  assert.equal(
    await server.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          'sec-websocket-key': 'missing-upgrade-key'
        },
        url: '/ws/matchmaking/ranked/events?sessionId=session-1'
      },
      missingUpgradeSocket
    ),
    true
  );
  assert.equal(String(missingUpgradeSocket.writes[0]).includes('400 Invalid WebSocket upgrade request'), true);

  const missingSessionSocket = createFakeSocket();
  assert.equal(
    await server.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          'sec-websocket-key': 'missing-session-key',
          upgrade: 'websocket'
        },
        url: '/ws/matchmaking/ranked/events'
      },
      missingSessionSocket
    ),
    true
  );
  assert.equal(String(missingSessionSocket.writes[0]).includes('401 Unauthorized'), true);
});

test('sync diagnostics repository handles non-object reconnect records and match-id reconnect plus incident filtering', () => {
  const repository = createSyncDiagnosticsRepository();

  repository.recordReconnectAttempt({
    attemptNumber: 1,
    attemptedAt: '2026-03-25T18:00:00.000Z',
    backoffDelayMs: 1000,
    matchId: 'match-diagnostics-a',
    outcome: 'failed',
    playerId: 'participant-1'
  });
  repository.recordReconnectAttempt('primitive-reconnect-record');

  repository.recordIncident({
    detectedAt: '2026-03-25T18:00:00.000Z',
    incidentId: 'incident-a',
    matchId: 'match-diagnostics-a',
    playerId: 'participant-1'
  });
  repository.recordIncident({
    detectedAt: '2026-03-25T18:00:01.000Z',
    incidentId: 'incident-b',
    matchId: 'match-diagnostics-b',
    playerId: 'participant-2'
  });

  assert.equal(repository.listReconnectAttempts('match-diagnostics-a').length, 1);
  assert.deepEqual(
    repository.listIncidents({
      matchId: 'match-diagnostics-a'
    }).map((incident) => incident.incidentId),
    ['incident-a']
  );

  const emptySummary = repository.getSummary('match-diagnostics-missing', 3_000);
  assert.equal(emptySummary.averageResyncTimeMs, null);
  assert.equal(emptySummary.latestIncidentAt, null);
  assert.equal(emptySummary.reconnectAttemptCount, 0);
});

test('reconnect orchestrator executes the default clock when no clock override is supplied', () => {
  const diagnosticsRepository = createSyncDiagnosticsRepository();
  const reconnectOrchestrator = createReconnectOrchestratorService({
    diagnosticsRepository
  });

  const reconnectAttempt = reconnectOrchestrator.recordReconnectAttempt({
    attemptNumber: 1,
    matchId: 'match-default-clock',
    playerId: 'participant-1'
  });

  assert.equal(
    Number.isFinite(Date.parse(reconnectAttempt.attemptedAt)),
    true
  );
});

test('match turn websocket server covers guest query-header mapping plus snapshot and request fallbacks', async () => {
  const observedHeaders = [];
  const socket = createFakeSocket();
  const server = createMatchTurnWebSocketServer({
    app: {
      locals: {
        validationContext: {
          realtime: {
            turnChannel: {
              subscribe() {
                return () => {};
              }
            }
          },
          services: {
            matchSubmissionAuthGuard: {
              requireActiveParticipant() {
                return (requestLike, _response, next) => {
                  observedHeaders.push(requestLike.headers);
                  requestLike.matchActor = {
                    role: ROLES.GUEST_USER
                  };
                  requestLike.matchParticipant = {
                    participantId: 'participant-fallback'
                  };
                  next();
                };
              }
            },
            matchTurnStateService: {
              getTurnState() {
                return {
                  currentParticipantId: 'participant-fallback',
                  currentPlayer: {
                    canonicalPlayerId: '8471675',
                    displayName: 'Auston Matthews'
                  },
                  matchId: 'match-fallback-branches',
                  turnId: 'turn-fallback'
                };
              }
            }
          }
        }
      }
    }
  });

  assert.equal(
    await server.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          'sec-websocket-key': 'fallback-coverage-key',
          upgrade: 'websocket'
        },
        url: `/ws/matches/match-fallback-branches/turn-state?guestSessionId=guest-session-42&playerRole=${ROLES.GUEST_USER}`
      },
      socket
    ),
    true
  );

  assert.deepEqual(observedHeaders, [
    {
      'x-guest-session-id': 'guest-session-42',
      'x-match-participant-id': undefined,
      'x-player-role': ROLES.GUEST_USER,
      'x-session-id': undefined
    }
  ]);

  const snapshotEvent = JSON.parse(decodeFramePayload(socket.writes[1]));
  assert.equal(snapshotEvent.payload.activePlayerId, '8471675');
  assert.equal(snapshotEvent.payload.activePlayerName, 'Auston Matthews');
  assert.equal(snapshotEvent.payload.remainingMs, 0);
  assert.equal(Number.isFinite(Date.parse(snapshotEvent.payload.serverTimestamp)), true);

  const fallbackRequestSocket = createFakeSocket();
  assert.equal(
    await server.handleUpgrade(
      {
        headers: {
          'sec-websocket-key': 'fallback-host-and-url-key',
          upgrade: 'websocket'
        }
      },
      fallbackRequestSocket
    ),
    false
  );
  assert.equal(fallbackRequestSocket.writes.length, 0);
});

test('sync access control covers guest session lookup defaults and participant query-null branches', async () => {
  const observedGuestLookupIds = [];
  const observedParticipantIds = [];
  const accessControl = createSyncAccessControl({
    authenticatedSessionModel: {
      findById(sessionId) {
        if (sessionId === 'session-from-query' || sessionId === 'session-without-participant') {
          return {
            accountId: 'account-1',
            role: ROLES.REGISTERED_USER,
            status: 'active'
          };
        }

        return null;
      }
    },
    guestSessionModel: {
      findById(sessionId) {
        observedGuestLookupIds.push(sessionId);
        return null;
      }
    },
    participantLookup: {
      isParticipant({ participantId }) {
        observedParticipantIds.push(participantId);
        return participantId === 'participant-query-1' || participantId === null;
      }
    }
  });

  const guestRoleWithoutGuestSessionRequest = createMockRequest({
    headers: {
      'x-player-role': ROLES.GUEST_USER
    },
    method: 'GET',
    url: '/api/matches/match-auth-branches/sync'
  });
  guestRoleWithoutGuestSessionRequest.params = {
    matchId: 'match-auth-branches'
  };
  guestRoleWithoutGuestSessionRequest.query = {};
  const guestRoleWithoutGuestSessionError = await runMiddleware(
    accessControl.requireMatchSubscription(),
    guestRoleWithoutGuestSessionRequest
  );
  assert.equal(guestRoleWithoutGuestSessionError instanceof ApiError, true);
  assert.equal(guestRoleWithoutGuestSessionError.errorCode, 'sync_authentication_required');
  assert.equal(guestRoleWithoutGuestSessionError.status, 401);
  assert.deepEqual(observedGuestLookupIds, ['']);

  const participantFromQueryRequest = createMockRequest({
    headers: {
      'x-session-id': 'session-from-query'
    },
    method: 'GET',
    url: '/api/matches/match-auth-branches/sync'
  });
  participantFromQueryRequest.params = {
    matchId: 'match-auth-branches'
  };
  participantFromQueryRequest.query = {
    participantId: 'participant-query-1'
  };
  assert.equal(
    await runMiddleware(accessControl.requireMatchSubscription(), participantFromQueryRequest),
    null
  );
  assert.equal(participantFromQueryRequest.syncParticipant.participantId, 'participant-query-1');

  const nullParticipantRequest = createMockRequest({
    headers: {
      'x-session-id': 'session-without-participant'
    },
    method: 'GET',
    url: '/api/matches/match-auth-branches/sync'
  });
  nullParticipantRequest.params = {
    matchId: 'match-auth-branches'
  };
  nullParticipantRequest.query = {};
  assert.equal(
    await runMiddleware(accessControl.requireMatchSubscription(), nullParticipantRequest),
    null
  );
  assert.equal(nullParticipantRequest.syncParticipant, null);
  assert.deepEqual(observedParticipantIds, ['participant-query-1', null]);
});

test('sync access control falls back to the original registered session when presence refresh returns null', async () => {
  const accessControl = createSyncAccessControl({
    authenticatedSessionModel: {
      findById(sessionId) {
        return {
          accountId: 'account-sync-presence-fallback',
          role: ROLES.REGISTERED_USER,
          sessionId,
          status: 'active'
        };
      }
    },
    participantLookup: {
      isParticipant({ actor, participantId }) {
        assert.deepEqual(actor, {
          accountId: 'account-sync-presence-fallback',
          role: ROLES.REGISTERED_USER,
          sessionId: 'session-sync-presence-fallback'
        });
        return participantId === 'participant-sync-fallback';
      }
    },
    sessionPresenceService: {
      touchSession() {
        return null;
      }
    }
  });
  const request = createMockRequest({
    headers: {
      'x-match-participant-id': 'participant-sync-fallback',
      'x-session-id': 'session-sync-presence-fallback'
    },
    method: 'GET',
    url: '/api/matches/match-sync-fallback/sync'
  });
  request.params = {
    matchId: 'match-sync-fallback'
  };
  request.query = {};

  assert.equal(
    await runMiddleware(accessControl.requireMatchSubscription(), request),
    null
  );
  assert.deepEqual(request.syncActor, {
    accountId: 'account-sync-presence-fallback',
    role: ROLES.REGISTERED_USER,
    sessionId: 'session-sync-presence-fallback'
  });
});

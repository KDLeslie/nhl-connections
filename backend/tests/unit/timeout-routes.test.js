/* Purpose: Cover timeout route branches for scoped reads, not-found paths, and resync error handling. */
import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import { createTimeoutRoutes } from '../../src/api/timeoutRoutes.js';
import { createMockRequest, createMockResponse } from '../helpers/mock-http.js';

async function sendRequest({ app, body = {}, headers = {}, method, url }) {
  const request = createMockRequest({
    body,
    headers,
    method,
    url
  });
  const response = createMockResponse();
  request.res = response;
  response.req = request;

  await new Promise((resolve, reject) => {
    response.on('finish', resolve);
    response.on('error', reject);
    app.handle(request, response, reject);
  });

  return {
    body: response._isJSON() ? response._getJSONData() : {},
    status: response.statusCode
  };
}

function createApp({ timerResyncService, timeoutRealtimeService, timeoutResolutionService }) {
  const app = express();
  app.use(express.json());
  app.use('/api/matches', createTimeoutRoutes({
    timeoutAuthz: {
      requireResolutionPermission() {
        return (_request, _response, next) => next();
      },
      requireVisibility() {
        return (_request, _response, next) => next();
      }
    },
    timeoutRealtimeService,
    timeoutResolutionService,
    timerResyncService
  }));
  app.use((error, _request, response, next) => {
    void next;
    response.status(error.status ?? 500).json({
      errorCode: error.errorCode ?? 'internal_error',
      message: error.message
    });
  });

  return app;
}

test('GET /api/matches/:matchId/timeout returns turn-scoped timeout results when turnId is provided', async () => {
  const seenTurnIds = [];
  const app = createApp({
    timerResyncService: {
      createResyncSnapshot() {
        return {
          activeParticipantId: 'participant-1',
          expiresAt: '2026-03-24T00:00:10.000Z',
          matchId: 'match-1',
          remainingMs: 0,
          serverTimestamp: '2026-03-24T00:00:10.000Z',
          timeoutResult: null,
          turnId: 'turn-1',
          version: 1
        };
      }
    },
    timeoutRealtimeService: {
      publishResolved() {
        return null;
      }
    },
    timeoutResolutionService: {
      getForMatch() {
        return null;
      },
      getForMatchTurn({ turnId }) {
        seenTurnIds.push(turnId);
        return {
          matchId: 'match-1',
          outcome: 'eliminated',
          participantId: 'participant-1',
          reason: 'timeout',
          resolvedAt: '2026-03-24T00:00:10.000Z',
          winnerParticipantId: null
        };
      },
      resolveTimeout() {
        return {
          idempotencyKey: 'match-1::turn-1::2026-03-24T00:00:10.000Z',
          timeoutResult: {
            matchId: 'match-1',
            outcome: 'eliminated',
            participantId: 'participant-1',
            reason: 'timeout',
            resolvedAt: '2026-03-24T00:00:10.000Z',
            winnerParticipantId: null
          },
          wasDuplicate: false
        };
      }
    }
  });

  const response = await sendRequest({
    app,
    method: 'GET',
    url: '/api/matches/match-1/timeout?turnId=%20turn-1%20'
  });

  assert.equal(response.status, 200);
  assert.equal(response.body.reason, 'timeout');
  assert.deepEqual(seenTurnIds, ['turn-1']);
});

test('GET /api/matches/:matchId/timeout returns latest timeout result when turnId is omitted', async () => {
  let latestLookupCount = 0;
  let scopedLookupCount = 0;
  const app = createApp({
    timerResyncService: {
      createResyncSnapshot() {
        return {
          activeParticipantId: 'participant-1',
          expiresAt: '2026-03-24T00:00:10.000Z',
          matchId: 'match-1',
          remainingMs: 0,
          serverTimestamp: '2026-03-24T00:00:10.000Z',
          timeoutResult: null,
          turnId: 'turn-1',
          version: 1
        };
      }
    },
    timeoutRealtimeService: {
      publishResolved() {
        return null;
      }
    },
    timeoutResolutionService: {
      getForMatch() {
        latestLookupCount += 1;
        return {
          matchId: 'match-1',
          outcome: 'eliminated',
          participantId: 'participant-1',
          reason: 'timeout',
          resolvedAt: '2026-03-24T00:00:10.000Z',
          winnerParticipantId: null
        };
      },
      getForMatchTurn() {
        scopedLookupCount += 1;
        return null;
      },
      resolveTimeout() {
        return {
          idempotencyKey: 'match-1::turn-1::2026-03-24T00:00:10.000Z',
          timeoutResult: {
            matchId: 'match-1',
            outcome: 'eliminated',
            participantId: 'participant-1',
            reason: 'timeout',
            resolvedAt: '2026-03-24T00:00:10.000Z',
            winnerParticipantId: null
          },
          wasDuplicate: false
        };
      }
    }
  });

  const response = await sendRequest({
    app,
    method: 'GET',
    url: '/api/matches/match-1/timeout'
  });

  assert.equal(response.status, 200);
  assert.equal(response.body.reason, 'timeout');
  assert.equal(latestLookupCount, 1);
  assert.equal(scopedLookupCount, 0);
});

test('GET /api/matches/:matchId/timeout returns timeout_result_not_found when no timeout exists', async () => {
  const app = createApp({
    timerResyncService: {
      createResyncSnapshot() {
        return {
          activeParticipantId: 'participant-1',
          expiresAt: '2026-03-24T00:00:10.000Z',
          matchId: 'match-1',
          remainingMs: 0,
          serverTimestamp: '2026-03-24T00:00:10.000Z',
          timeoutResult: null,
          turnId: 'turn-1',
          version: 1
        };
      }
    },
    timeoutRealtimeService: {
      publishResolved() {
        return null;
      }
    },
    timeoutResolutionService: {
      getForMatch() {
        return null;
      },
      getForMatchTurn() {
        return null;
      },
      resolveTimeout() {
        return {
          idempotencyKey: 'match-1::turn-1::2026-03-24T00:00:10.000Z',
          timeoutResult: {
            matchId: 'match-1',
            outcome: 'eliminated',
            participantId: 'participant-1',
            reason: 'timeout',
            resolvedAt: '2026-03-24T00:00:10.000Z',
            winnerParticipantId: null
          },
          wasDuplicate: false
        };
      }
    }
  });

  const response = await sendRequest({
    app,
    method: 'GET',
    url: '/api/matches/match-1/timeout'
  });

  assert.equal(response.status, 404);
  assert.equal(response.body.errorCode, 'timeout_result_not_found');
});

test('GET /api/matches/:matchId/timeout/resync returns match_not_found when snapshot creation fails', async () => {
  const app = createApp({
    timerResyncService: {
      createResyncSnapshot() {
        return null;
      }
    },
    timeoutRealtimeService: {
      publishResolved() {
        return null;
      }
    },
    timeoutResolutionService: {
      getForMatch() {
        return null;
      },
      getForMatchTurn() {
        return null;
      },
      resolveTimeout() {
        return {
          idempotencyKey: 'match-1::turn-1::2026-03-24T00:00:10.000Z',
          timeoutResult: {
            matchId: 'match-1',
            outcome: 'eliminated',
            participantId: 'participant-1',
            reason: 'timeout',
            resolvedAt: '2026-03-24T00:00:10.000Z',
            winnerParticipantId: null
          },
          wasDuplicate: false
        };
      }
    }
  });

  const response = await sendRequest({
    app,
    method: 'GET',
    url: '/api/matches/match-404/timeout/resync'
  });

  assert.equal(response.status, 404);
  assert.equal(response.body.errorCode, 'match_not_found');
});

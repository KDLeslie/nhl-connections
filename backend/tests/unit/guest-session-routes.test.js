/* Purpose: Cover guest-session router fallback error branches with isolated Express apps. */
import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import { errorHandler } from '../../src/api/error-handler.js';
import { createGuestAuthzGuard } from '../../src/api/guest/guestAuthzGuard.js';
import { createGuestSessionRouter } from '../../src/api/guest/guestSessionRoutes.js';
import {
  deleteGuestSession,
  postGuestSession,
  startTestServer
} from '../helpers/http.js';

function createGuestRouterApp(overrides = {}) {
  const app = express();
  app.use(express.json());
  app.use('/api/guest', createGuestSessionRouter({
    cooldownPolicy: {
      assertCreationAllowed() {},
      clearFailureState() {},
      recordCreationFailure() {
        return null;
      },
      ...overrides.cooldownPolicy
    },
    guestAuthzGuard: overrides.guestAuthzGuard ?? createGuestAuthzGuard(),
    guestOperationalEventService: {
      record() {},
      ...overrides.guestOperationalEventService
    },
    guestRealtimeIntegrityService: {
      endGameSession() {
        return null;
      },
      ...overrides.guestRealtimeIntegrityService
    },
    guestSessionManager: {
      getRequiredSession() {
        return {
          currentGameSessionId: 'game-1',
          guestSessionId: 'guest-1'
        };
      },
      terminateSession() {
        return null;
      },
      ...overrides.guestSessionManager
    },
    guestStartFlowService: {
      retryGuestPlay() {
        return {
          gameSession: {
            gameSessionId: 'game-1',
            status: 'active'
          },
          session: {
            guestSessionId: 'guest-1'
          }
        };
      },
      startGuestPlay() {
        return {
          gameSession: {
            gameSessionId: 'game-1',
            status: 'active'
          },
          kind: 'success',
          session: {
            guestSessionId: 'guest-1',
            modeAccess: ['casual'],
            role: 'guest_user'
          }
        };
      },
      ...overrides.guestStartFlowService
    }
  }));
  app.use(errorHandler);

  return app;
}

test('guest session router forwards unexpected create failures to the error handler', async () => {
  const app = createGuestRouterApp({
    guestStartFlowService: {
      startGuestPlay() {
        throw new Error('unexpected create failure');
      }
    }
  });
  const server = await startTestServer(app);

  try {
    const response = await postGuestSession(server.baseUrl, {
      mode: 'casual'
    });

    assert.equal(response.status, 500);
    assert.equal(response.body.errorCode, 'INTERNAL_SERVER_ERROR');
  } finally {
    await server.close();
  }
});

test('guest session router forwards unexpected delete failures to the error handler', async () => {
  const app = createGuestRouterApp({
    guestSessionManager: {
      getRequiredSession() {
        throw new Error('unexpected delete failure');
      }
    }
  });
  const server = await startTestServer(app);

  try {
    const response = await deleteGuestSession(server.baseUrl, 'guest-1', {
      'x-guest-session-id': 'guest-1',
      'x-player-role': 'guest_user'
    });

    assert.equal(response.status, 500);
    assert.equal(response.body.errorCode, 'INTERNAL_SERVER_ERROR');
  } finally {
    await server.close();
  }
});

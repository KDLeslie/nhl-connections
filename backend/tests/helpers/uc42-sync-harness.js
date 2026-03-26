/* Purpose: Assemble a minimal UC-42 sync test app with deterministic fixtures, guards, and in-memory observability. */
import express from 'express';
import { createSyncDiagnosticsRoutes } from '../../src/api/routes/sync-diagnostics-routes.js';
import { errorHandler } from '../../src/api/error-handler.js';
import { createSyncAccessControl } from '../../src/api/middleware/sync-access-control.js';
import { createSyncChannelRouter } from '../../src/api/websocket/sync-channel-router.js';
import { createGuestSessionModel } from '../../src/models/guest/guestSessionModel.js';
import { createMatchSynchronizationState } from '../../src/models/sync/match-synchronization-state.js';
import { createConnectionPolicyService } from '../../src/services/sync/connection-policy-service.js';
import { createDesyncDetectionService } from '../../src/services/sync/desync-detection-service.js';
import { createMatchIsolationGuard } from '../../src/services/sync/match-isolation-guard.js';
import { createReconnectOrchestratorService } from '../../src/services/sync/reconnect-orchestrator-service.js';
import { createResyncSnapshotService } from '../../src/services/sync/resync-snapshot-service.js';
import { createSyncDiagnosticsRepository } from '../../src/services/sync/sync-diagnostics-repository.js';
import { createTurnTimeoutOutcomeService } from '../../src/services/sync/turn-timeout-outcome-service.js';
import { createTurnTimerBroadcastService } from '../../src/services/sync/turn-timer-broadcast-service.js';
import { createVersionOrderingService } from '../../src/services/sync/version-ordering-service.js';
import { createUc42Fixture } from '../fixtures/uc42-sync-fixtures.js';

function createAuthenticatedSessionModel(session) {
  return {
    findById(sessionId) {
      return sessionId === session.sessionId ? structuredClone(session) : null;
    }
  };
}

function createParticipantLookup(fixture) {
  return {
    isParticipant({ actor, matchId, participantId }) {
      if (matchId !== fixture.matchId) {
        return false;
      }

      if (actor.role === 'guest_user') {
        return participantId === fixture.participantId;
      }

      return actor.accountId === fixture.sessions.registered.accountId && participantId === fixture.participantId;
    }
  };
}

function createReviewLookup(fixture) {
  return {
    canReview({ actor, matchId, participantId }) {
      if (matchId !== fixture.matchId) {
        return false;
      }

      return actor.role === 'admin' || participantId === fixture.participantId;
    }
  };
}

export function createUc42SyncHarness(overrides = {}) {
  const fixture = createUc42Fixture(overrides);
  const app = express();
  const clock = {
    now: () => new Date(overrides.now ?? '2026-03-25T18:00:00.000Z')
  };
  const guestSessionModel = createGuestSessionModel();
  guestSessionModel.create({
    createdAt: '2026-03-25T17:59:00.000Z',
    guestSessionId: fixture.sessions.guest.guestSessionId,
    modeAccess: ['multiplayer'],
    preferredMode: 'multiplayer',
    role: 'guest_user'
  });

  const authenticatedSessionModel = createAuthenticatedSessionModel(fixture.sessions.registered);
  const versionOrderingService = createVersionOrderingService();
  const diagnosticsRepository = createSyncDiagnosticsRepository();
  const turnTimerBroadcastService = createTurnTimerBroadcastService({
    clock,
    versionOrderingService
  });
  const resyncSnapshotService = createResyncSnapshotService({
    clock
  });
  const reconnectOrchestratorService = createReconnectOrchestratorService({
    clock,
    connectionPolicyService: createConnectionPolicyService(),
    diagnosticsRepository,
    resyncSnapshotService
  });
  const desyncDetectionService = createDesyncDetectionService({
    clock,
    diagnosticsRepository,
    versionOrderingService
  });
  const turnTimeoutOutcomeService = createTurnTimeoutOutcomeService();
  const syncAccessControl = createSyncAccessControl({
    authenticatedSessionModel,
    guestSessionModel,
    participantLookup: createParticipantLookup(fixture),
    reviewLookup: createReviewLookup(fixture)
  });
  const syncChannelRouter = createSyncChannelRouter({
    accessControl: syncAccessControl,
    broadcastService: turnTimerBroadcastService,
    isolationGuard: createMatchIsolationGuard()
  });
  const state = createMatchSynchronizationState(fixture.state);

  app.use(express.json());
  app.use(
    createSyncDiagnosticsRoutes({
      diagnosticsRepository,
      syncAccessControl
    })
  );
  app.use(errorHandler);

  return {
    app,
    diagnosticsRepository,
    fixture,
    services: {
      desyncDetectionService,
      reconnectOrchestratorService,
      resyncSnapshotService,
      syncAccessControl,
      syncChannelRouter,
      turnTimeoutOutcomeService,
      turnTimerBroadcastService,
      versionOrderingService
    },
    state
  };
}

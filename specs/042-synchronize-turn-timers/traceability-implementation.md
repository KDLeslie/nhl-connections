# UC-42 Implementation Traceability

## Requirement to implementation mapping

- **US1 / FR-001 to FR-005 / AT-42-02, AT-42-03, AT-42-04, AT-42-08**
  - Backend authoritative state and event flow:
    - `backend/src/models/sync/match-synchronization-state.js`
    - `backend/src/models/sync/synchronization-update-event.js`
    - `backend/src/services/sync/turn-timer-broadcast-service.js`
    - `backend/src/services/sync/match-isolation-guard.js`
  - Frontend apply/render flow:
    - `frontend/src/services/sync/live-sync-client.ts`
    - `frontend/src/components/turn-timer-sync-panel/turn-timer-sync-panel.tsx`
  - Automated validation:
    - `backend/tests/contract/uc42/turn-timer-events.contract.test.js`
    - `backend/tests/integration/uc42/turn-timer-broadcast.integration.test.js`

- **US2 / FR-006 to FR-008c / AT-42-05**
  - Backend reconnect, resync, and timeout-precedence flow:
    - `backend/src/models/sync/participant-connection-session.js`
    - `backend/src/models/sync/reconnect-attempt-record.js`
    - `backend/src/services/sync/connection-policy-service.js`
    - `backend/src/services/sync/reconnect-orchestrator-service.js`
    - `backend/src/services/sync/resync-snapshot-service.js`
    - `backend/src/services/sync/turn-timeout-outcome-service.js`
    - `backend/src/api/middleware/sync-access-control.js`
    - `backend/src/api/websocket/sync-channel-router.js`
  - Frontend reconnect UX:
    - `frontend/src/components/connection-status-banner/connection-status-banner.tsx`
  - Automated validation:
    - `backend/tests/contract/uc42/reconnect-resync.contract.test.js`
    - `backend/tests/contract/uc42/connection-state-feedback.contract.test.js`
    - `backend/tests/integration/uc42/reconnect-resync.integration.test.js`
    - `backend/tests/integration/uc42/reconnect-timer-overlap.integration.test.js`
    - `backend/tests/integration/uc42/loss-of-sync-feedback.integration.test.js`

- **US3 / FR-009 to FR-011 / AT-42-06, AT-42-07**
  - Backend stale-update and diagnostics flow:
    - `backend/src/models/sync/desynchronization-incident.js`
    - `backend/src/models/sync/turn-outcome-decision.js`
    - `backend/src/services/sync/version-ordering-service.js`
    - `backend/src/services/sync/desync-detection-service.js`
    - `backend/src/services/sync/sync-diagnostics-repository.js`
    - `backend/src/api/routes/sync-diagnostics-routes.js`
  - Frontend degraded-network feedback:
    - `frontend/src/components/desync-warning-panel/desync-warning-panel.tsx`
  - Automated validation:
    - `backend/tests/contract/uc42/sync-diagnostics.contract.test.js`
    - `backend/tests/contract/uc42/sync-rbac-access.contract.test.js`
    - `backend/tests/integration/uc42/latency-desync.integration.test.js`

## Support coverage

- Shared fixture and harness support:
  - `backend/tests/fixtures/uc42-sync-fixtures.js`
  - `backend/tests/helpers/uc42-sync-harness.js`
- Source-level branch coverage support:
  - `backend/tests/unit/uc42-sync-services.test.js`
  - `frontend/src/services/sync/live-sync-client.test.ts`
  - `frontend/src/components/turn-timer-sync-panel/turn-timer-sync-panel.test.tsx`
  - `frontend/src/components/connection-status-banner/connection-status-banner.test.tsx`
  - `frontend/src/components/desync-warning-panel/desync-warning-panel.test.tsx`

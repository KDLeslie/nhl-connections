# Implementation Tasks: Turn Timeout Loss

**Feature**: Turn Timeout Loss
**Branch**: `010-turn-timeout-loss`
**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\010-turn-timeout-loss\spec.md`
**Plan**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\010-turn-timeout-loss\plan.md`

## Phase 1: Setup

- [ ] T001 Create backend and frontend base folders if missing: `backend/`, `frontend/` per plan
- [ ] T002 Create timer/timeout component folder for updates in `frontend/src/components/timeout/` (component, tests, storybook)

## Phase 2: Foundational

- [ ] T003 Define timeout result DTO/schema in `backend/src/services/timeout/timeoutTypes.js`
- [ ] T004 Define timer/resync view state in `frontend/src/services/timeout/timeoutViewState.ts`
- [ ] T005 Add realtime event constants for timeout resolution in `backend/src/services/realtime/eventTypes.js`
- [ ] T006 Add API route stub for timeout resolution in `backend/src/api/timeoutRoutes.js`
- [ ] T007 Add authz middleware for timeout visibility in `backend/src/middleware/timeoutAuthz.js`
- [ ] T008 Wire authz middleware into timeout routes and realtime subscription guards in `backend/src/api/timeoutRoutes.js`

## Phase 3: User Story 1 (P1) — Lose on Turn Timeout

**Story Goal**: Apply server-authoritative timeout loss, broadcast results, and update match state deterministically.

**Independent Test**: Let a timer expire, verify timeout broadcast, verify state update, and confirm idempotent resolution under duplicate events.

### Tests (only if requested)

- [ ] T009 [US1] [P] Add integration test for timeout resolution result in `backend/tests/integration/timeout-resolution.test.js`
- [ ] T010 [US1] [P] Add integration test for near-deadline submission boundary in `backend/tests/integration/timeout-boundary.test.js`
- [ ] T011 [US1] [P] Add integration test for client timer resync in `backend/tests/integration/timeout-resync.test.js`
- [ ] T012 [US1] [P] Add frontend integration test for timeout outcome display in `frontend/tests/integration/timeout-ui.test.tsx`

### Implementation Tasks

- [ ] T013 [US1] Implement authoritative timer tracking in `backend/src/services/timer/timerService.js`
- [ ] T014 [US1] Implement timeout resolution service with idempotency key (matchId + turnId + expiry timestamp) in `backend/src/services/timeout/timeoutResolutionService.js`
- [ ] T015 [US1] Implement timeout resolution API in `backend/src/api/timeoutRoutes.js`
- [ ] T016 [US1] Implement timeout realtime broadcaster in `backend/src/services/timeout/timeoutRealtimeService.js`
- [ ] T017 [US1] Implement timeout result event payload mapping in `backend/src/services/timeout/timeoutEventMapper.js`
- [ ] T018 [US1] Implement resync handler for timer drift in `backend/src/services/timer/timerResyncService.js`
- [ ] T019 [US1] Implement timeout result fetch in `frontend/src/services/timeout/timeoutApi.ts`
- [ ] T020 [US1] Implement realtime timeout subscription in `frontend/src/services/timeout/timeoutRealtime.ts`
- [ ] T021 [US1] Implement timeout resync workflow in `frontend/src/services/timeout/timeoutResync.ts`
- [ ] T022 [US1] Implement timeout banner/result UI in `frontend/src/components/timeout/TimeoutResultBanner.tsx`
- [ ] T023 [US1] Implement timer expiry display updates in `frontend/src/components/timeout/TimeoutTimerDisplay.tsx`
- [ ] T024 [US1] Implement participant elimination state update in `frontend/src/components/timeout/TimeoutResultBanner.tsx`
- [ ] T025 [US1] Implement post-timeout submission blocking in `frontend/src/components/timeout/TimeoutResultBanner.tsx`
- [ ] T026 [US1] Implement client timer resync display state in `frontend/src/components/timeout/TimeoutTimerDisplay.tsx`
- [ ] T027 [US1] Update Storybook story for timeout result banner in `frontend/src/components/timeout/TimeoutResultBanner.stories.tsx`
- [ ] T028 [US1] Add Storybook story for timer display in `frontend/src/components/timeout/TimeoutTimerDisplay.stories.tsx`
- [ ] T029 [US1] Add component tests for timer display in `frontend/src/components/timeout/TimeoutTimerDisplay.test.tsx`

## Phase 4: Polish & Cross-Cutting Concerns

- [ ] T030 Add contract tests for timeout resolution endpoint in `backend/tests/contract/timeout-resolution.contract.test.js`
- [ ] T031 Add contract tests for `timeout.resolved` realtime event in `backend/tests/contract/timeout-realtime.contract.test.js`
- [ ] T032 Add documentation updates for timeout messaging and behavior in `frontend/src/components/timeout/README.md`
- [ ] T033 Add traceability notes in `specs/010-turn-timeout-loss/quickstart.md`
- [ ] T034 Add measurement test for SC-001 broadcast latency in `backend/tests/integration/timeout-latency.test.js`
- [ ] T035 Add measurement test for SC-002 timestamp authority consistency in `backend/tests/integration/timeout-authority-metrics.test.js`
- [ ] T036 Add measurement test for SC-003 idempotency rate in `backend/tests/integration/timeout-idempotency-metrics.test.js`
- [ ] T037 Add measurement test for SC-004 resync timing in `backend/tests/integration/timeout-resync-metrics.test.js`
- [ ] T038 Add CI workflow updates to run timeout contract/integration tests on push/PR in `.github/workflows/ci.yml`

## Phase 5: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [ ] T042 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`
- [ ] T043 [P] Add component-level test coverage for TimeoutResultBanner in `frontend/src/components/timeout/TimeoutResultBanner.test.tsx`

## Dependencies

- User Story 1 depends on foundational timeout types, authz middleware, and route stubs (T003-T008).

## Parallel Execution Examples

- [ ] T039 [P] T009 + T010 + T011 can run in parallel after T003-T008
- [ ] T040 [P] T014 + T016 + T018 can run in parallel after T003-T008
- [ ] T041 [P] T022 + T023 + T024 can run in parallel after T019-T021

## Implementation Strategy

- MVP: Deliver timeout resolution, broadcast, and UI display (T013-T025).
- Incremental: Add resync display, tests, and documentation/CI/metrics (T026-T038).

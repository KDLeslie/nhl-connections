# Tasks: Handle Many Concurrent Matches

**Input**: Design documents from `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/041-concurrent-match-handling/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/

**Tests**: Tests are REQUIRED. Each user story includes integration tests, and contract tests are included for API/notification contract changes.

**Organization**: Tasks are grouped by user story so each story can be implemented and tested independently.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize backend/frontend feature scaffolding and shared test harness setup.

- [ ] T001 Create matchmaking feature folders in backend/frontend/test structure in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/modules/matchmaking/ and /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/features/matchmaking/
- [ ] T002 Create base route registration for matchmaking module in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/routes/matchmaking.routes.js
- [ ] T003 [P] Create backend test directories for UC-41 integration/contract tests in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/matchmaking/ and /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/matchmaking/
- [ ] T004 [P] Create frontend matchmaking component scaffolding in per-component subfolders with colocated test + Storybook files (start with MatchmakingStatusBanner) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/features/matchmaking/components/MatchmakingStatusBanner/

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core policy/state primitives used by all user stories.

**⚠️ CRITICAL**: No user story implementation should begin until this phase is complete.

- [ ] T005 Implement shared matchmaking policy constants (envelope, thresholds, expiry, retry window, precedence) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/modules/matchmaking/policy/matchmakingPolicy.js
- [ ] T006 [P] Implement shared request state types and terminal/active guards in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/modules/matchmaking/domain/requestState.js
- [ ] T007 [P] Implement shared availability mode evaluator with hysteresis window helpers in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/modules/matchmaking/domain/availabilityPolicy.js
- [ ] T008 Implement shared precedence-rule evaluator for duplicate, expiry-vs-assignment, and retry eligibility in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/modules/matchmaking/domain/precedencePolicy.js
- [ ] T009 Implement persistence models/repositories for MatchmakingRequest, CapacityQueueEntry, and DuplicateResolutionRecord in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/modules/matchmaking/repositories/requestRepository.js
- [ ] T010 [P] Implement persistence models/repositories for MatchmakingAvailabilityState, MatchmakingNotification, and MatchmakingReliabilitySnapshot in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/modules/matchmaking/repositories/operationalRepository.js
- [ ] T011 Implement module-level audit/logging helpers for queue and policy transitions in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/modules/matchmaking/observability/matchmakingAuditLogger.js
- [ ] T012 Define FR-to-UC/SC/AT traceability map for UC-41 implementation tasks in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/041-concurrent-match-handling/traceability-implementation.md

**Checkpoint**: Foundation ready - user stories can now proceed independently.

---

## Phase 3: User Story 1 - Fast Parallel Match Assignment (Priority: P1) 🎯 MVP

**Goal**: Deliver high-concurrency request intake and fast parallel assignment with deterministic idempotency/terminal duplicate behavior.

**Independent Test**: Submit concurrent bursts (2-20, then 20/50/100) and verify assignment SLA, match isolation, idempotent duplicate handling, and no cross-match leakage.

### Tests for User Story 1 (REQUIRED)

- [ ] T013 [P] [US1] Add contract test for `POST /api/matchmaking/requests` active + terminal duplicate semantics in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/matchmaking/post-requests.contract.test.js
- [ ] T014 [P] [US1] Add contract test for `GET /api/matchmaking/requests/{requestId}` lifecycle states in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/matchmaking/get-request-status.contract.test.js
- [ ] T015 [P] [US1] Add integration test for staged concurrent assignment throughput and isolation in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/matchmaking/concurrent-assignment.integration.test.js
- [ ] T016 [P] [US1] Add integration test for terminal-transition duplicate reflection behavior (FR-001b) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/matchmaking/terminal-duplicate.integration.test.js
- [ ] T051 [P] [US1] Add high-concurrency soak/stability integration test asserting zero crash incidents and bounded error behavior (FR-011) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/matchmaking/concurrency-stability.integration.test.js

### Implementation for User Story 1

- [ ] T017 [P] [US1] Implement request intake service with idempotent active-request resolution in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/modules/matchmaking/services/requestIntakeService.js
- [ ] T018 [US1] Implement terminal duplicate reflection semantics using precedence policy in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/modules/matchmaking/services/duplicateResolutionService.js
- [ ] T019 [P] [US1] Implement parallel match assignment orchestrator for normal/burst demand in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/modules/matchmaking/services/assignmentOrchestrator.js
- [ ] T020 [US1] Implement API handlers for request submission/status endpoints in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/modules/matchmaking/controllers/requestController.js
- [ ] T021 [US1] Implement frontend request submission + status polling flow in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/features/matchmaking/services/requestClient.ts
- [ ] T022 [US1] Implement frontend assignment status UI states for pending/queued/matched in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/features/matchmaking/components/MatchmakingStatusBanner/MatchmakingStatusBanner.tsx (with colocated test + story updates)

**Checkpoint**: US1 is independently functional and testable (MVP).

---

## Phase 4: User Story 2 - Graceful Capacity Handling (Priority: P2)

**Goal**: Deliver deterministic capacity-control behavior with quantified threshold/hysteresis, FIFO queueing, expiry handling, and policy visibility.

**Independent Test**: Drive utilization across entry/exit boundaries and verify queue/throttle transitions, FIFO processing, same-cycle expiry/assignment precedence, and envelope/failure-rate policy outputs.

### Tests for User Story 2 (REQUIRED)

- [ ] T023 [P] [US2] Add contract test for `GET /api/matchmaking/policy-profile` threshold/hysteresis/envelope policy output in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/matchmaking/get-policy-profile.contract.test.js
- [ ] T024 [P] [US2] Add contract test for `GET /api/matchmaking/operational-summary` failure-rate quality fields in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/matchmaking/get-operational-summary.contract.test.js
- [ ] T025 [P] [US2] Add integration test for capacity-mode entry/exit hysteresis (FR-005b/FR-005c) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/matchmaking/capacity-hysteresis.integration.test.js
- [ ] T026 [P] [US2] Add integration test for same-cycle expiry-vs-assignment precedence (FR-008b) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/matchmaking/expiry-assignment-precedence.integration.test.js
- [ ] T027 [P] [US2] Add integration test for FIFO queue drain and expiry behavior under constrained mode in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/matchmaking/fifo-queue-drain.integration.test.js
- [ ] T052 [P] [US2] Add contract test for throttled-request response schema (`throttled` status, reason, retry-after hint) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/matchmaking/throttle-response.contract.test.js

### Implementation for User Story 2

- [ ] T028 [US2] Implement capacity mode transition service with 85/70 hysteresis window logic in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/modules/matchmaking/services/capacityModeService.js
- [ ] T029 [US2] Implement FIFO queue manager with expiry timer and precedence-aware dequeue in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/modules/matchmaking/services/queueManagerService.js
- [ ] T053 [US2] Implement throttle decision + retry-after hint generation aligned with policy profile in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/modules/matchmaking/services/throttlePolicyService.js
- [ ] T030 [US2] Implement policy profile endpoint and serializer in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/modules/matchmaking/controllers/policyController.js
- [ ] T031 [US2] Implement operational summary endpoint with normal-load failure-rate compliance output in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/modules/matchmaking/controllers/operationalSummaryController.js
- [ ] T032 [US2] Implement frontend queue-delay, throttle, and expiry feedback rendering in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/features/matchmaking/components/QueueStatusPanel/QueueStatusPanel.tsx (with colocated test + story updates)

**Checkpoint**: US2 is independently functional and testable with US1 intact.

---

## Phase 5: User Story 3 - Matchmaking Outage Recovery (Priority: P3)

**Goal**: Deliver explicit outage messaging, constrained retry guidance payloads, non-retry closure after 5 minutes, and retry eligibility precedence rules.

**Independent Test**: Simulate outage/recovery, verify required retry-prompt fields, verify retry endpoint behavior for eligible/non-eligible requests, and verify non-retry closure path.

### Tests for User Story 3 (REQUIRED)

- [ ] T033 [P] [US3] Add contract test for retry-prompt event payload requirements (FR-010b) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/matchmaking/retry-prompt-event.contract.test.js
- [ ] T034 [P] [US3] Add contract test for `POST /api/matchmaking/requests/{requestId}/retry` eligibility and `410` closure behavior in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/matchmaking/post-retry.contract.test.js
- [ ] T035 [P] [US3] Add integration test for outage recovery with explicit retry required in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/matchmaking/outage-recovery-retry.integration.test.js
- [ ] T036 [P] [US3] Add integration test for non-retry timeout closure and fresh-request requirement (FR-010c) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/matchmaking/non-retry-closure.integration.test.js
- [ ] T054 [P] [US3] Add integration test for deterministic disconnect/reconnect handling and timeout boundary outcomes (FR-015) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/matchmaking/disconnect-reconnect.integration.test.js

### Implementation for User Story 3

- [ ] T037 [US3] Implement outage recovery coordinator with retry window scheduling in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/modules/matchmaking/services/recoveryCoordinatorService.js
- [ ] T055 [US3] Implement disconnect/reconnect lifecycle service with 60-second reconnect window and explicit timeout closure semantics in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/modules/matchmaking/services/disconnectLifecycleService.js
- [ ] T038 [US3] Implement retry endpoint controller enforcing non-terminal-only eligibility in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/modules/matchmaking/controllers/retryController.js
- [ ] T039 [US3] Implement notification event publisher for retry prompt and retry-window-closed events in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/modules/matchmaking/services/notificationPublisherService.js
- [ ] T040 [US3] Implement frontend recovery prompt UI with explicit required action and eligibility state in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/features/matchmaking/components/RecoveryRetryPrompt/RecoveryRetryPrompt.tsx (with colocated test + story updates)
- [ ] T041 [US3] Implement frontend handling for closed-no-retry state and fresh-request instruction in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/features/matchmaking/components/RetryWindowClosedNotice/RetryWindowClosedNotice.tsx (with colocated test + story updates)

**Checkpoint**: US3 is independently functional and testable with US1/US2 unaffected.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Cross-story hardening, traceability closure, and release-readiness checks.

- [ ] T042 [P] Update API contract documentation comments and examples in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/041-concurrent-match-handling/contracts/matchmaking-concurrency-api.md
- [ ] T043 [P] Update developer validation runbook with task-to-AT mapping in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/041-concurrent-match-handling/quickstart.md
- [ ] T044 Run end-to-end UC-41 checklist/plan/spec validation and record evidence in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/validations/plans.md
- [ ] T045 Run required test suites for UC-41 and capture outputs in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/041-concurrent-match-handling/test-evidence.md
- [ ] T046 [P] Implement RBAC authorization guard for matchmaking endpoints/events in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/modules/matchmaking/middleware/matchmakingAccessControl.js
- [ ] T047 [P] Add contract test for role-based access control on matchmaking APIs in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/matchmaking/rbac-access.contract.test.js
- [ ] T048 [P] Add integration test ensuring existing active matches remain unaffected during matchmaking outage/capacity disruption in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/matchmaking/active-match-continuity.integration.test.js
- [ ] T049 [P] Audit and enforce constitution compliance for all matchmaking frontend component folders (component + test + Storybook colocated) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/features/matchmaking/components/
- [ ] T050 [P] Add/update per-component Storybook stories for MatchmakingStatusBanner, QueueStatusPanel, RecoveryRetryPrompt, and RetryWindowClosedNotice in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/features/matchmaking/components/

---

## Phase 7: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [ ] T056 [P] Add CI workflow coverage for this feature's required build, lint, contract, and integration checks on `push` and `pull_request` in `.github/workflows/ci.yml`
- [ ] T057 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`
- [ ] T058 [P] Validate the feature's success-criteria thresholds and record results in `specs/041-concurrent-match-handling/quickstart.md`

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies.
- **Phase 2 (Foundational)**: Depends on Phase 1; blocks all user stories.
- **Phase 3 (US1)**: Depends on Phase 2; MVP slice.
- **Phase 4 (US2)**: Depends on Phase 2; can run in parallel with US1 if staffing allows, but recommended after US1 for MVP-first delivery.
- **Phase 5 (US3)**: Depends on Phase 2; can run in parallel with US2 once foundational pieces are stable.
- **Phase 6 (Polish)**: Depends on completion of selected user stories.

### User Story Dependencies

- **US1 (P1)**: No dependency on other user stories.
- **US2 (P2)**: No hard dependency on US1, but shares repositories/services from foundational phase.
- **US3 (P3)**: No hard dependency on US1/US2 for implementation, but validates smoother with US2 queue and policy outputs in place.

### Within Each User Story

- Contract + integration tests first (must fail initially).
- Service/domain implementation before controller wiring.
- Backend behavior before frontend UX integration.
- Story-specific checkpoint before advancing priority.

---

## Parallel Execution Examples

### User Story 1 Parallel Block

```bash
Task: "T013 [US1] Contract test for POST /api/matchmaking/requests"
Task: "T014 [US1] Contract test for GET /api/matchmaking/requests/{requestId}"
Task: "T015 [US1] Integration test for staged concurrent assignment"
Task: "T016 [US1] Integration test for terminal duplicate reflection"
Task: "T051 [US1] Integration test for high-concurrency crash-free stability"
```

### User Story 2 Parallel Block

```bash
Task: "T023 [US2] Contract test for GET /api/matchmaking/policy-profile"
Task: "T024 [US2] Contract test for GET /api/matchmaking/operational-summary"
Task: "T025 [US2] Integration test for capacity hysteresis"
Task: "T026 [US2] Integration test for expiry-vs-assignment precedence"
Task: "T027 [US2] Integration test for FIFO queue drain"
Task: "T052 [US2] Contract test for throttled-request response schema"
```

### User Story 3 Parallel Block

```bash
Task: "T033 [US3] Contract test for retry-prompt event payload"
Task: "T034 [US3] Contract test for retry endpoint eligibility/closure"
Task: "T035 [US3] Integration test for outage recovery with explicit retry"
Task: "T036 [US3] Integration test for non-retry timeout closure"
Task: "T054 [US3] Integration test for disconnect/reconnect deterministic outcomes"
```

---

## Implementation Strategy

### MVP First (US1)

1. Complete Phase 1 and Phase 2.
2. Deliver Phase 3 (US1) fully.
3. Validate US1 independently using T013-T016 and T051 + checkpoint.
4. Demo/deploy MVP behavior.

### Incremental Delivery

1. Add US2 for capacity-control and policy visibility.
2. Validate US2 independently using T023-T027 and T052.
3. Add US3 for outage recovery, retry/closure semantics, and deterministic disconnect/reconnect handling.
4. Validate US3 independently using T033-T036 and T054.
5. Execute Phase 6 cross-cutting validation.

### Suggested MVP Scope

- **MVP**: User Story 1 only (Phase 3) after Setup + Foundational phases.

---

## Notes

- `[P]` tasks target separate files with no unresolved dependency conflicts.
- All user-story tasks include `[US#]` labels for traceability to spec priorities.
- Task paths follow plan structure (`backend/src`, `frontend/src`, `backend/tests`).
- Each story remains independently testable and deliverable.

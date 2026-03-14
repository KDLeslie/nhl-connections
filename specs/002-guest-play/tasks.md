# Tasks: Guest Play Session

**Input**: Design documents from `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/002-guest-play/`
**Prerequisites**: `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/002-guest-play/plan.md`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/002-guest-play/spec.md`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/002-guest-play/research.md`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/002-guest-play/data-model.md`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/002-guest-play/contracts/guest-session-api.md`

**Tests**: Tests are REQUIRED. Include integration tests for UC-02 flows and contract tests for guest-session API behavior.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Establish frontend/backend folder layout and test harness structure used by this feature.

- [X] T001 Create backend and frontend base folders per plan in `backend/src/`, `backend/tests/`, `frontend/src/`, and `frontend/tests/`
- [X] T002 Create backend subfolders for this feature in `backend/src/api/guest/`, `backend/src/services/guest/`, and `backend/src/models/guest/`
- [X] T003 [P] Create backend test folders in `backend/tests/contract/guest/` and `backend/tests/integration/guest/`
- [X] T004 [P] Create frontend guest UI folders in `frontend/src/pages/guest/` and `frontend/src/services/guest/`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Implement shared lifecycle and policy foundations required before user-story completion.

**⚠️ CRITICAL**: No user-story completion before this phase is done.

- [X] T005 Create guest session lifecycle state model in `backend/src/models/guest/guestSessionModel.js`
- [X] T006 [P] Create guest session throttle policy model in `backend/src/models/guest/guestThrottlePolicyModel.js`
- [X] T007 [P] Create operational event model with secret-safe metadata rules in `backend/src/models/guest/guestOperationalEventModel.js`
- [X] T008 Implement shared guest session manager (create/terminate/non-reuse) in `backend/src/services/guest/guestSessionManager.js`
- [X] T009 Implement retry-window policy helper (one attempt, 3-minute expiry) in `backend/src/services/guest/retryWindowPolicy.js`
- [X] T010 Implement cooldown policy helper (3 failures/5 minutes, 2-minute cooldown) in `backend/src/services/guest/cooldownPolicy.js`
- [X] T011 Implement guest observability event logger in `backend/src/services/guest/guestOperationalEventService.js`
- [X] T012 Define guest API route skeleton and error schema constants in `backend/src/api/guest/guestSessionRoutes.js`
- [X] T013 [P] Add traceability mapping note for UC/SC/AT to feature docs in `specs/002-guest-play/quickstart.md`

**Checkpoint**: Foundational lifecycle, policy, and route scaffolding is ready.

---

## Phase 3: User Story 1 - Start Game as Guest (Priority: P1) 🎯 MVP

**Goal**: Player starts as guest, enters gameplay, handles creation/start failures, retries safely, and exits with session termination.

**Independent Test**: Validate AT-02-01..AT-02-05 behavior using only guest-entry flow and related endpoints.

### Tests for User Story 1 (REQUIRED) ⚠️

- [X] T014 [P] [US1] Add contract test for `POST /api/guest/sessions` success, creation failure, throttling, and game-start-failure safe retry state in `backend/tests/contract/guest/test_post_guest_sessions.contract.test.js`
- [X] T015 [P] [US1] Add contract test for `POST /api/guest/sessions/{guestSessionId}/retry-start` success/failure/410-termination behavior in `backend/tests/contract/guest/test_post_guest_retry_start.contract.test.js`
- [X] T016 [P] [US1] Add contract test for `DELETE /api/guest/sessions/{guestSessionId}` and terminated-session non-reuse behavior in `backend/tests/contract/guest/test_delete_guest_session.contract.test.js`
- [X] T017 [P] [US1] Add integration test for AT-02-01 successful guest start/play/exit flow in `backend/tests/integration/guest/test_at02_01_guest_success.integration.test.js`
- [X] T018 [P] [US1] Add integration test for AT-02-02 creation failure and retry-capable error state in `backend/tests/integration/guest/test_at02_02_creation_failure.integration.test.js`
- [X] T019 [P] [US1] Add integration test for AT-02-03 initial game-start failure with safe retry state and cleanup in `backend/tests/integration/guest/test_at02_03_start_failure.integration.test.js`
- [X] T020 [P] [US1] Add integration test for AT-02-04 retry success within retry window in `backend/tests/integration/guest/test_at02_04_retry_success.integration.test.js`
- [X] T021 [P] [US1] Add integration test for AT-02-05 exit terminates session and blocks reuse in `backend/tests/integration/guest/test_at02_05_exit_termination.integration.test.js`
- [X] T022 [P] [US1] Add integration test asserting safe retry state is returned within 5 seconds after game-start failure detection in `backend/tests/integration/guest/test_safe_retry_state_timing.integration.test.js`
- [X] T023 [P] [US1] Add contract test enforcing `retryAfterSeconds` payload and `guest_user` access controls on guest-session endpoints in `backend/tests/contract/guest/test_guest_authz_and_retry_after.contract.test.js`
- [X] T045 [P] [US1] Add integration test verifying guest users can enter ranked competitive mode and other enabled gameplay modes in `backend/tests/integration/guest/test_guest_mode_scope.integration.test.js`
- [X] T046 [P] [US1] Add integration test asserting no inactivity timeout while guest session state is `active` in `backend/tests/integration/guest/test_guest_no_inactivity_timeout.integration.test.js`
- [X] T047 [P] [US1] Add integration test asserting retry-after-creation-failure is blocked during cooldown and allowed immediately after cooldown expiry in `backend/tests/integration/guest/test_guest_retry_vs_cooldown.integration.test.js`
- [X] T048 [P] [US1] Add integration test for server-authoritative guest multiplayer validation plus deterministic disconnect/resync behavior in `backend/tests/integration/guest/test_guest_multiplayer_integrity.integration.test.js`
- [X] T049 [P] [US1] Add integration test verifying required operational events are emitted with secret-safe payload redaction in `backend/tests/integration/guest/test_guest_operational_events.integration.test.js`

### Implementation for User Story 1

- [X] T024 [US1] Implement `POST /api/guest/sessions` controller with success, creation-failure, throttling, and game-start-failure safe retry state responses in `backend/src/api/guest/guestSessionRoutes.js`
- [X] T025 [US1] Implement initial game-start failure cleanup and safe retry state construction in `backend/src/services/guest/guestStartFlowService.js`
- [X] T026 [US1] Implement `POST /api/guest/sessions/{guestSessionId}/retry-start` flow with one-attempt/3-minute window enforcement in `backend/src/api/guest/guestSessionRoutes.js`
- [X] T027 [US1] Implement `DELETE /api/guest/sessions/{guestSessionId}` flow with guest-state deletion and credential invalidation in `backend/src/api/guest/guestSessionRoutes.js`
- [X] T028 [US1] Implement terminated-session reuse rejection guard in `backend/src/services/guest/guestSessionManager.js`
- [X] T029 [US1] Implement cooldown trigger accounting and `retryAfterSeconds` response payload generation in `backend/src/services/guest/cooldownPolicy.js`
- [X] T030 [US1] Implement frontend guest entry service bindings for start/retry/end operations in `frontend/src/services/guest/guestSessionApiClient.ts`
- [X] T031 [US1] Implement frontend guest entry page behavior for safe retry state, cooldown messaging, and retry action in `frontend/src/pages/guest/GuestEntryPage/GuestEntryPage.tsx`
- [X] T032 [US1] Add frontend integration test for guest entry safe-retry-state and cooldown messaging behavior in `frontend/tests/guest/guestEntryPage.integration.test.tsx`
- [X] T033 [US1] Implement backend authorization guard and route-level `guest_user` boundary enforcement for guest-session endpoints in `backend/src/api/guest/guestAuthzGuard.js`
- [X] T034 [US1] Implement safe-retry-state timing instrumentation/guardrail to enforce NFR-001 5-second threshold in `backend/src/services/guest/guestStartFlowService.js`
- [X] T035 [US1] Implement guest-entry route wrapper that mounts the component from the per-component subfolder in `frontend/src/pages/guest/GuestEntryPage.tsx`
- [X] T036 [US1] Add Storybook stories for guest entry and cooldown/retry states in `frontend/src/pages/guest/GuestEntryPage/GuestEntryPage.stories.tsx`
- [X] T037 [US1] Add component-level test coverage for the guest entry component in `frontend/src/pages/guest/GuestEntryPage/GuestEntryPage.test.tsx`
- [X] T038 [US1] Update API route composition to apply `guestAuthzGuard` before guest-session handlers in `backend/src/api/guest/guestSessionRoutes.js`
- [X] T050 [US1] Implement backend mode-scope policy wiring so guest sessions can enter all enabled gameplay modes, including ranked, in `backend/src/services/guest/guestStartFlowService.js`
- [X] T051 [US1] Implement explicit active-state inactivity-timeout bypass while preserving retry-window expiry rules for post-failure state in `backend/src/services/guest/guestSessionManager.js`
- [X] T052 [US1] Integrate server-authoritative gameplay validation and deterministic disconnect/resync handling for guest multiplayer entry in `backend/src/services/guest/guestRealtimeIntegrityService.js`
- [X] T053 [US1] Implement cooldown-aware retry-after-creation-failure response semantics (FR-011a) in `backend/src/api/guest/guestSessionRoutes.js`

**Checkpoint**: User Story 1 is independently functional and testable as MVP.

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: Finalize documentation, quality checks, and cross-cutting consistency.

- [X] T039 [P] Update contract narrative and examples for safe retry state consistency in `specs/002-guest-play/contracts/guest-session-api.md`
- [X] T040 [P] Update quickstart traceability references for implemented tests and FR/NFR mapping in `specs/002-guest-play/quickstart.md`
- [X] T041 [P] Add CI workflow gate for contract and integration tests on push and pull_request in `.github/workflows/guest-play-quality-gate.yml`
- [X] T042 [P] Add source-file purpose/function documentation updates for changed backend/frontend files in `specs/002-guest-play/quickstart.md`
- [X] T043 Validate spec/plan/tasks/contract terminology consistency for "safe retry state" and "retry window" in `specs/002-guest-play/spec.md`
- [X] T044 Run full guest test suite and record results in `specs/002-guest-play/quickstart.md`
- [X] T054 [P] Add quality-gate checklist in quickstart that enforces source-file purpose comments and non-trivial function documentation for all changed files in `specs/002-guest-play/quickstart.md`
- [X] T055 [P] Run `.specify/scripts/bash/update-agent-context.sh codex` and record completion note in `specs/002-guest-play/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: starts immediately.
- **Phase 2 (Foundational)**: depends on Phase 1 and blocks user-story completion.
- **Phase 3 (US1)**: depends on Phase 2 completion.
- **Phase 4 (Polish)**: depends on Phase 3 completion.

### User Story Dependencies

- **US1 (P1)**: no dependency on other stories; delivers MVP by itself.

### Within User Story 1

- Contract + integration tests (T014-T023, T045-T049) should be authored before implementation and fail first.
- Backend API/service implementation (T024-T029, T033-T034, T038, T050-T053) before frontend integration (T030-T032, T035-T037).
- Frontend behavior (T031-T032, T035-T037) depends on API client and backend response support.

### Dependency Graph (Story Order)

- Setup -> Foundational -> US1 (MVP) -> Polish

### Parallel Opportunities

- Setup: T003 and T004 can run in parallel after T001.
- Foundational: T006 and T007 parallel; T013 parallel after folder setup.
- US1 tests: T014-T023 and T045-T049 parallelizable.
- US1 implementation: T027 and T029 can proceed in parallel after T024 scaffold; T050-T052 can run in parallel after foundational lifecycle helpers; T035-T037 can run after T031.
- Polish: T039-T042 and T054-T055 parallelizable.

---

## Parallel Example: User Story 1

```bash
# Contract tests in parallel:
Task: "T014 backend/tests/contract/guest/test_post_guest_sessions.contract.test.js"
Task: "T015 backend/tests/contract/guest/test_post_guest_retry_start.contract.test.js"
Task: "T016 backend/tests/contract/guest/test_delete_guest_session.contract.test.js"

# Integration tests in parallel:
Task: "T017 backend/tests/integration/guest/test_at02_01_guest_success.integration.test.js"
Task: "T018 backend/tests/integration/guest/test_at02_02_creation_failure.integration.test.js"
Task: "T019 backend/tests/integration/guest/test_at02_03_start_failure.integration.test.js"
Task: "T020 backend/tests/integration/guest/test_at02_04_retry_success.integration.test.js"
Task: "T021 backend/tests/integration/guest/test_at02_05_exit_termination.integration.test.js"
Task: "T022 backend/tests/integration/guest/test_safe_retry_state_timing.integration.test.js"
Task: "T023 backend/tests/contract/guest/test_guest_authz_and_retry_after.contract.test.js"
Task: "T045 backend/tests/integration/guest/test_guest_mode_scope.integration.test.js"
Task: "T046 backend/tests/integration/guest/test_guest_no_inactivity_timeout.integration.test.js"
Task: "T047 backend/tests/integration/guest/test_guest_retry_vs_cooldown.integration.test.js"
Task: "T048 backend/tests/integration/guest/test_guest_multiplayer_integrity.integration.test.js"
Task: "T049 backend/tests/integration/guest/test_guest_operational_events.integration.test.js"
```

---

## Implementation Strategy

### MVP First (US1 only)

1. Complete Phase 1 (Setup).
2. Complete Phase 2 (Foundational).
3. Complete Phase 3 (US1).
4. Validate AT-02-01..AT-02-05 and contract scenarios.
5. Stop for review/demo after US1 pass.

### Incremental Delivery

1. Setup + Foundational readiness.
2. Deliver US1 backend contracts and lifecycle logic.
3. Deliver US1 frontend safe-retry and cooldown UX.
4. Finish polish and traceability verification.

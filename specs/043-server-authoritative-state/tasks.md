# Tasks: Enforce Server-Authoritative Game State (UC-43)

**Input**: Design documents from `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/043-server-authoritative-state/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/server-authoritative-state-api.md`, `quickstart.md`

**Tests**: Tests are REQUIRED. Each user story includes integration tests, and contract tests are included for API/real-time contract behavior.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize feature scaffolding, shared types, and test harness wiring.

- [X] T001 Create feature module folders for authoritative state handling in src/backend/services/authoritative-state/ and src/backend/validation/authoritative-state/
- [X] T002 Create realtime channel scaffolding for authoritative events in src/backend/realtime/authoritative-state-channel.js
- [ ] T003 [P] Create frontend gameplay state client scaffolding in src/frontend/state/authoritativeStateStore.ts
- [ ] T004 [P] Create frontend service client scaffolding for authoritative APIs in src/frontend/services/authoritativeStateApi.ts
- [ ] T005 [P] Create shared contract fixtures for UC-43 in tests/fixtures/uc43/authoritative-state-fixtures.json
- [ ] T006 Add UC-43 traceability map skeleton in specs/043-server-authoritative-state/traceability.md

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build core primitives required by all user stories.

**\u26a0\ufe0f CRITICAL**: No user story implementation begins before this phase is complete.

- [X] T007 Implement action fingerprint utility with canonical payload hashing in src/backend/validation/authoritative-state/actionFingerprint.js
- [X] T008 Implement replay window policy constants (100ms) in src/backend/validation/authoritative-state/replayPolicy.js
- [X] T009 Implement concurrent submission ordering policy (serverReceivedAt then ingressSequence) in src/backend/services/authoritative-state/concurrentOrderingPolicy.js
- [X] T010 [P] Implement validation outcome schema including nextActionGuidance in src/backend/services/authoritative-state/validationOutcomeSchema.js
- [X] T011 [P] Implement suspicious threshold policy constants (5 events per 10 minutes) in src/backend/services/authoritative-state/suspiciousThresholdPolicy.js
- [X] T012 Implement authoritative state mutation guard middleware in src/backend/api/middleware/authoritativeStateGuard.js
- [X] T013 [P] Implement session/token and role gate adapter for action/audit endpoints in src/backend/api/middleware/authoritativeAuthz.js
- [ ] T014 Create foundational contract test helpers for action/rejection payloads in tests/contract/helpers/authoritativeStateContractHelpers.js

**Checkpoint**: Foundational policies and guards are complete.

---

## Phase 3: User Story 1 - Apply Valid Actions Through Server Authority (Priority: P1) \ud83c\udfaf MVP

**Goal**: Accept only valid actions through server validation and broadcast authoritative updates to all participants.

**Independent Test**: Submit valid in-turn action and verify server-applied state mutation and client convergence via authoritative broadcast.

### Tests for User Story 1 (REQUIRED)

- [X] T015 [P] [US1] Add contract test for accepted action response in tests/contract/uc43/test-submit-action-accepted.contract.test.js
- [X] T016 [P] [US1] Add contract test for authoritative state broadcast event shape in tests/contract/uc43/test-authoritative-state-stream.contract.test.js
- [X] T017 [P] [US1] Add integration test for valid action apply and broadcast convergence in tests/integration/uc43/test-valid-action-apply.integration.test.js

### Implementation for User Story 1

- [X] T018 [P] [US1] Implement authoritative state repository adapter in src/backend/services/authoritative-state/authoritativeStateRepository.js
- [X] T019 [US1] Implement valid action validator against current state and turn ownership in src/backend/validation/authoritative-state/validateAction.js
- [X] T020 [US1] Implement apply-and-version-increment service for accepted actions in src/backend/services/authoritative-state/applyAcceptedAction.js
- [X] T021 [US1] Implement action submission endpoint success flow in src/backend/api/routes/matchActions.js
- [X] T022 [US1] Implement authoritative state broadcast publisher in src/backend/realtime/publishAuthoritativeState.js
- [ ] T023 [US1] Implement frontend authoritative update subscription and store reconciliation in src/frontend/state/authoritativeStateStore.ts

**Checkpoint**: US1 is independently functional and testable.

---

## Phase 4: User Story 2 - Reject Invalid and Suspicious Actions (Priority: P2)

**Goal**: Reject invalid, out-of-turn, suspicious, and replay actions with deterministic per-submission outcomes and actionable guidance.

**Independent Test**: Submit invalid/out-of-turn/tampered/replay and near-simultaneous valid+invalid submissions; verify rejection semantics, no partial updates, deterministic ordering, and audit recording.

### Tests for User Story 2 (REQUIRED)

- [X] T024 [P] [US2] Add contract test for rejection payload completeness including nextActionGuidance in tests/contract/uc43/test-submit-action-rejected.contract.test.js
- [X] T025 [P] [US2] Add contract test for replay rejection semantics in tests/contract/uc43/test-submit-action-replay.contract.test.js
- [X] T026 [P] [US2] Add contract test for suspicious audit summary/feed endpoints in tests/contract/uc43/test-suspicious-audit.contract.test.js
- [X] T027 [P] [US2] Add integration test for no-partial-update guarantees on invalid submissions in tests/integration/uc43/test-rejection-no-partial-update.integration.test.js
- [X] T028 [P] [US2] Add integration test for deterministic concurrent valid/invalid processing in tests/integration/uc43/test-concurrent-submission-ordering.integration.test.js
- [X] T057 [P] [US2] Add contract test for RBAC role matrix on action and audit endpoints in tests/contract/uc43/test-rbac-role-matrix.contract.test.js
- [ ] T058 [P] [US2] Add integration test for unauthorized role attempts and explicit rejection behavior in tests/integration/uc43/test-rbac-unauthorized-rejection.integration.test.js

### Implementation for User Story 2

- [X] T029 [US2] Implement rejection classification service (invalid/out-of-turn/suspicious/replay) in src/backend/services/authoritative-state/classifyRejection.js
- [X] T030 [US2] Implement replay duplicate detection with 100ms fingerprint window in src/backend/services/authoritative-state/replayDetectionService.js
- [X] T031 [US2] Implement deterministic submission queue processor using ordering policy in src/backend/services/authoritative-state/processSubmissionQueue.js
- [X] T032 [US2] Implement nextActionGuidance mapping by reasonCode in src/backend/services/authoritative-state/nextActionGuidanceResolver.js
- [X] T033 [US2] Implement suspicious action audit recorder and threshold evaluator in src/backend/services/authoritative-state/suspiciousAuditService.js
- [X] T034 [US2] Extend action route rejection responses with nextActionGuidance and no-partial-update flags in src/backend/api/routes/matchActions.js
- [X] T035 [US2] Implement admin suspicious audit summary endpoint in src/backend/api/routes/suspiciousAuditSummary.js
- [X] T036 [US2] Implement admin suspicious audit feed endpoint in src/backend/api/routes/suspiciousAuditFeed.js
- [ ] T037 [US2] Implement frontend rejection feedback rendering for nextActionGuidance in src/frontend/components/gameplay/ActionFeedbackPanel/ActionFeedbackPanel.tsx
- [ ] T059 [US2] Implement canonical NHL relationship validation adapter in src/backend/validation/authoritative-state/validateCanonicalRelationship.js
- [ ] T060 [US2] Integrate canonical NHL relationship validation into action validation pipeline in src/backend/validation/authoritative-state/validateAction.js

**Checkpoint**: US2 is independently functional and testable.

---

## Phase 5: User Story 3 - Preserve Authority Across Disconnect and Resync (Priority: P3)

**Goal**: Preserve authoritative continuity during disconnects and resynchronize reconnecting clients to current state before in-sync.

**Independent Test**: Disconnect client before update delivery, continue match progression, reconnect, and verify snapshot resync to current authoritative version.

### Tests for User Story 3 (REQUIRED)

- [X] T038 [P] [US3] Add contract test for resync endpoint response semantics in tests/contract/uc43/test-resync.contract.test.js
- [X] T039 [P] [US3] Add integration test for disconnect continuity and reconnect resync in tests/integration/uc43/test-disconnect-resync.integration.test.js
- [X] T061 [P] [US3] Add integration test for deterministic disconnect-timeout outcomes in tests/integration/uc43/test-disconnect-timeout-outcomes.integration.test.js

### Implementation for User Story 3

- [X] T040 [US3] Implement reconnect resynchronization snapshot builder in src/backend/services/authoritative-state/buildResyncSnapshot.js
- [X] T041 [US3] Implement resync endpoint flow and in-sync gating in src/backend/api/routes/matchResync.js
- [X] T042 [US3] Implement realtime reconnect handler to request snapshot before active sync in src/backend/realtime/authoritativeReconnectHandler.js
- [ ] T043 [US3] Implement frontend reconnect flow to request/apply snapshot before gameplay input re-enable in src/frontend/services/authoritativeStateApi.ts
- [ ] T044 [US3] Implement frontend in-sync guard for gameplay controls in src/frontend/components/gameplay/GameplayInputGate/GameplayInputGate.tsx
- [X] T062 [US3] Implement disconnect-timeout policy and deterministic outcome resolver in src/backend/services/authoritative-state/disconnectTimeoutPolicy.js
- [X] T063 [US3] Integrate disconnect-timeout outcomes into realtime/session flow in src/backend/realtime/authoritativeReconnectHandler.js

**Checkpoint**: US3 is independently functional and testable.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final quality, traceability, and documentation updates across stories.

- [ ] T045 [P] Update UC/SC/AT traceability links for implemented tasks in specs/043-server-authoritative-state/traceability.md
- [ ] T046 [P] Update gameplay/session behavior documentation for authoritative validation and rejection guidance in README.md
- [ ] T047 [P] Add frontend component documentation updates for rejection guidance and reconnect gating in src/frontend/components/gameplay/ActionFeedbackPanel/ActionFeedbackPanel.stories.tsx
- [ ] T048 Run UC-43 quickstart validation scenarios and record results in specs/043-server-authoritative-state/quickstart.md
- [ ] T049 Add component tests for ActionFeedbackPanel in src/frontend/components/gameplay/ActionFeedbackPanel/ActionFeedbackPanel.test.tsx
- [ ] T050 Add component tests for GameplayInputGate in src/frontend/components/gameplay/GameplayInputGate/GameplayInputGate.test.tsx
- [ ] T051 Add Storybook scenarios for GameplayInputGate in src/frontend/components/gameplay/GameplayInputGate/GameplayInputGate.stories.tsx
- [ ] T052 Refactor gameplay components into per-component folders including code, tests, and stories in src/frontend/components/gameplay/
- [ ] T053 Add CI workflow for UC-43 build, lint, contract, and integration test gates on push/PR in .github/workflows/uc43-authoritative-state.yml
- [ ] T054 Add measurable reconnect performance integration assertion (>=95% within 5s) in tests/integration/uc43/test-resync-performance.integration.test.js
- [X] T055 Add integration coverage for replay submissions outside 100ms window re-evaluation in tests/integration/uc43/test-replay-outside-window-revalidation.integration.test.js
- [X] T056 Add multi-client rejection stability integration test for unaffected clients in tests/integration/uc43/test-unaffected-client-stability.integration.test.js
- [X] T064 Add automated data-boundary ownership verification (SQLite identity/profile, Neo4j gameplay graph, session runtime state) in tests/integration/uc43/test-data-boundary-ownership.integration.test.js
- [X] T065 Add suspicious-audit log redaction sanitizer for secrets/credentials in src/backend/services/authoritative-state/sanitizeAuditLogFields.js
- [X] T066 Add integration coverage for security log hygiene redaction in tests/integration/uc43/test-suspicious-log-redaction.integration.test.js

---

## Phase 7: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [X] T067 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`

## Dependencies & Execution Order

### Phase Dependencies

- Phase 1 (Setup): no dependencies.
- Phase 2 (Foundational): depends on Phase 1; blocks all user stories.
- Phase 3 (US1): depends on Phase 2.
- Phase 4 (US2): depends on Phase 2 and integrates with US1 action route/service flow.
- Phase 5 (US3): depends on Phase 2 and authoritative state versioning from US1.
- Phase 6 (Polish): depends on completion of target user stories.

### User Story Dependency Graph

- US1 (P1) -> foundational for authoritative apply/broadcast path.
- US2 (P2) -> depends on shared foundations and US1 action submission route.
- US3 (P3) -> depends on shared foundations and US1 authoritative state versioning.

### Within Each User Story

- Contract and integration tests first, then models/services/routes/realtime/frontend integration.
- Deterministic ordering, replay rejection, and no-partial-update invariants must be implemented before story sign-off.

---

## Parallel Execution Examples

### User Story 1

```bash
# Parallel test authoring
T015, T016, T017

# Parallel implementation where safe
T018 and T019
```

### User Story 2

```bash
# Parallel test authoring
T024, T025, T026, T027, T028

# Parallel policy/service work where safe
T030, T032, T033
```

### User Story 3

```bash
# Parallel test authoring
T038, T039

# Parallel client/server reconnection work after snapshot builder exists
T041 and T043
```

---

## Implementation Strategy

### MVP First (US1)

1. Complete Phase 1 and Phase 2.
2. Complete US1 (Phase 3) and validate T015-T023.
3. Demo authoritative valid-action flow as MVP.

### Incremental Delivery

1. Ship US1 authoritative apply/broadcast.
2. Add US2 rejection hardening, replay policy, and audit interfaces.
3. Add US3 reconnect/resync flow.
4. Finalize polish/traceability/docs.

### Format Compliance

All tasks follow required checklist format:
- `- [ ] T### ...` always present.
- `[P]` applied only to explicitly parallelizable tasks.
- `[US#]` label present for all user-story-phase tasks.
- Every task includes an explicit file path.

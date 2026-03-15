# Tasks: Validate Real NHL Connections (UC-35)

**Input**: Design documents from `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/035-real-game-validation/`  
**Prerequisites**: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/035-real-game-validation/plan.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/035-real-game-validation/spec.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/035-real-game-validation/research.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/035-real-game-validation/data-model.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/035-real-game-validation/contracts/real-game-validation-api.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/035-real-game-validation/quickstart.md`

**Tests**: Tests are REQUIRED. Each user story includes integration tests, and contract tests are included for changed interfaces.

**Organization**: Tasks are grouped by user story so each story can be implemented and tested independently.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize UC-35 implementation scaffolding and shared test layout.

- [X] T001 Create UC-35 backend feature folders in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matches`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/validation`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime`
- [X] T002 Create UC-35 frontend gameplay folders in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/gameplay/ValidationFeedback`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state`
- [X] T003 [P] Create UC-35 contract test files in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc35-submit-accepted.contract.test.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc35-submit-rejected.contract.test.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc35-submit-unavailable.contract.test.js`
- [X] T004 [P] Create UC-35 integration test files in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc35-accept-evidence.int.test.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc35-reject-and-ambiguity.int.test.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc35-unavailable-retry.int.test.js`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build shared policies and infrastructure required by all user stories.

**⚠️ CRITICAL**: Complete before any user story implementation begins.

- [X] T005 Implement UC-35 request/response schema definitions in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/schemas/connectionValidationSchemas.js`
- [X] T006 [P] Implement active-match session and role guard middleware in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/middleware/matchSubmissionAuthGuard.js`
- [X] T007 [P] Implement canonical identity normalization and resolution utility in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/validation/playerIdentityResolutionService.js`
- [X] T008 [P] Implement NHL evidence lookup adapter in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/validation/nhlEvidenceLookupService.js`
- [X] T009 Implement evidence-reference persistence service in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/validation/validationEvidenceService.js`
- [X] T010 Implement authoritative validation outcome publisher in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/connectionValidationPublisher.js`
- [X] T011 Implement shared connection validation orchestration service in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/validation/connectionValidationService.js`
- [X] T012 Implement frontend submission/result API client in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/connectionValidationApi.ts`
- [X] T013 [P] Implement frontend validation-result state store in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/connectionValidationStore.ts`
- [X] T014 [P] Add UC-35 traceability notes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/035-real-game-validation/quickstart.md`

**Checkpoint**: Foundation complete; user stories can proceed.

---

## Phase 3: User Story 1 - Accept Evidence-Backed Connections (Priority: P1) 🎯 MVP

**Goal**: Accept submitted connections only when real NHL game evidence proves a qualifying teammate overlap and record the evidence reference.

**Independent Test**: Submit a player with known qualifying overlap and verify accepted response, chain advancement, evidence-reference recording, authoritative validation-result broadcast, and participant access to the evidence-review view for the accepted move.

### Tests for User Story 1 (REQUIRED)

- [X] T015 [P] [US1] Add contract test for accepted submission payload and evidence reference in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc35-submit-accepted.contract.test.js`
- [X] T016 [P] [US1] Add integration test for evidence-backed acceptance and chain advancement in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc35-accept-evidence.int.test.js`
- [X] T017 [P] [US1] Add integration test for SC-006 timing measurement on accepted/rejected outcomes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc35-validation-latency.int.test.js`
- [X] T018 [P] [US1] Add component test for accepted validation feedback state in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/gameplay/ValidationFeedback/ValidationFeedback.accepted.test.tsx`
- [X] T049 [P] [US1] Add contract test for participant and admin evidence-reference access rules in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc35-evidence-reference-access.contract.test.js`
- [X] T050 [P] [US1] Add integration test for participant evidence-review display flow in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc35-evidence-review.int.test.js`
- [X] T051 [P] [US1] Add integration test for authoritative multi-client acceptance convergence in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc35-accepted-convergence.int.test.js`

### Implementation for User Story 1

- [X] T019 [US1] Implement qualifying-evidence retrieval and acceptance path in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/validation/connectionValidationService.js`
- [X] T020 [US1] Implement accepted submission endpoint behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matches/submissionsController.js`
- [X] T021 [US1] Implement evidence-reference review endpoint in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matches/evidenceReferenceController.js`
- [X] T022 [US1] Emit authoritative accepted-result event and evidence metadata in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/connectionValidationPublisher.js`
- [X] T023 [US1] Implement ValidationFeedback component for accepted outcomes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/gameplay/ValidationFeedback/ValidationFeedback.tsx`
- [X] T024 [US1] Add ValidationFeedback Storybook story for accepted evidence-backed outcomes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/gameplay/ValidationFeedback/ValidationFeedback.stories.tsx`
- [X] T025 [US1] Integrate accepted validation-result state and evidence-reference fetch flow in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/connectionValidationStore.ts`
- [X] T052 [US1] Implement participant/admin evidence-reference authorization checks in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matches/evidenceReferenceController.js`
- [X] T053 [US1] Implement player-facing evidence-review panel and open/close flow in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/gameplay/ValidationFeedback/ValidationEvidencePanel.tsx`
- [X] T054 [US1] Add Storybook story for the evidence-review panel in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/gameplay/ValidationFeedback/ValidationEvidencePanel.stories.tsx`

**Checkpoint**: US1 is independently functional and testable (MVP).

---

## Phase 4: User Story 2 - Reject Unsupported or Unresolved Connections (Priority: P2)

**Goal**: Reject unsupported teammate claims and block unresolved ambiguous identities without advancing match state.

**Independent Test**: Submit one player with no qualifying overlap and one ambiguous name without a single conflict-free canonical identity, then verify clear non-accepted outcomes and unchanged authoritative progression.

### Tests for User Story 2 (REQUIRED)

- [X] T026 [P] [US2] Add contract test for no-evidence rejection semantics in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc35-submit-rejected.contract.test.js`
- [X] T027 [P] [US2] Add contract test for ambiguous-identity blocked semantics in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc35-submit-ambiguous.contract.test.js`
- [X] T028 [P] [US2] Add integration test for unsupported-connection rejection with unchanged state in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc35-reject-and-ambiguity.int.test.js`
- [X] T029 [P] [US2] Add component test for rejected and ambiguous validation feedback in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/gameplay/ValidationFeedback/ValidationFeedback.rejected.test.tsx`

### Implementation for User Story 2

- [X] T030 [US2] Implement no-evidence rejection and non-qualifying-candidate handling in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/validation/connectionValidationService.js`
- [X] T031 [US2] Implement safe canonical-identity resolution and ambiguity blocking rules in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/validation/playerIdentityResolutionService.js`
- [X] T032 [US2] Implement rejected and ambiguous submission endpoint responses in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matches/submissionsController.js`
- [X] T033 [US2] Emit rejected and blocked authoritative validation-result events in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/connectionValidationPublisher.js`
- [X] T034 [US2] Implement rejected and ambiguous feedback rendering in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/gameplay/ValidationFeedback/ValidationFeedback.tsx`
- [X] T035 [US2] Integrate rejected and ambiguous validation state transitions in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/connectionValidationStore.ts`

**Checkpoint**: US2 is independently functional and testable.

---

## Phase 5: User Story 3 - Handle Validation Unavailability Without Corrupting Match Flow (Priority: P3)

**Goal**: Fail closed when validation access is unavailable, preserve authoritative match state, and allow resubmission after recovery.

**Independent Test**: Simulate validation-source outage, confirm temporary-unavailable result with unchanged chain/turn state, restore access, and verify resubmission is evaluated normally.

### Tests for User Story 3 (REQUIRED)

- [X] T036 [P] [US3] Add contract test for temporary-unavailable response semantics in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc35-submit-unavailable.contract.test.js`
- [X] T037 [P] [US3] Add contract test for real-time validation-unavailable event payload in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc35-validation-event.contract.test.js`
- [X] T038 [P] [US3] Add integration test for unavailable outcome and unchanged authoritative state in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc35-unavailable-retry.int.test.js`
- [X] T039 [P] [US3] Add component test for temporary-unavailable feedback and recovery guidance in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/gameplay/ValidationFeedback/ValidationFeedback.unavailable.test.tsx`
- [X] T055 [P] [US3] Add integration test for authoritative multi-client unavailable convergence in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc35-unavailable-convergence.int.test.js`

### Implementation for User Story 3

- [X] T040 [US3] Implement temporary-unavailable dependency failure path in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/validation/connectionValidationService.js`
- [X] T041 [US3] Implement temporary-unavailable endpoint response behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matches/submissionsController.js`
- [X] T042 [US3] Emit temporary-unavailable authoritative validation-result events in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/connectionValidationPublisher.js`
- [X] T043 [US3] Implement temporary-unavailable feedback and resubmission guidance in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/gameplay/ValidationFeedback/ValidationFeedback.tsx`
- [X] T044 [US3] Integrate temporary-unavailable and recovery-ready state handling in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/connectionValidationStore.ts`

**Checkpoint**: US3 is independently functional and testable.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Close cross-story quality, documentation, and validation gaps.

- [X] T045 [P] Add source-file purpose headers and function-level documentation in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matches/submissionsController.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matches/evidenceReferenceController.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/validation/connectionValidationService.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/validation/playerIdentityResolutionService.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/validation/nhlEvidenceLookupService.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/validation/validationEvidenceService.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/connectionValidationPublisher.js`
- [X] T046 [P] Add source-file purpose headers and component-level documentation in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/gameplay/ValidationFeedback/ValidationFeedback.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/gameplay/ValidationFeedback/ValidationFeedback.accepted.test.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/gameplay/ValidationFeedback/ValidationFeedback.rejected.test.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/gameplay/ValidationFeedback/ValidationFeedback.unavailable.test.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/gameplay/ValidationFeedback/ValidationFeedback.stories.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/gameplay/ValidationFeedback/ValidationEvidencePanel.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/gameplay/ValidationFeedback/ValidationEvidencePanel.stories.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/connectionValidationApi.ts`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/connectionValidationStore.ts`
- [X] T047 [P] Update reviewer-facing validation scenarios and traceability notes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/035-real-game-validation/quickstart.md`
- [X] T056 Implement authoritative validation latency instrumentation aligned to FR-014a in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/validation/validationLatencyMetricsService.js`
- [X] T048 Run the UC-35 contract and integration suites and record execution notes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/plans.md`

---

## Phase 7: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [X] T057 [P] Add CI workflow coverage for this feature's required build, lint, contract, and integration checks on `push` and `pull_request` in `.github/workflows/ci.yml`
- [X] T058 [P] Add component-level test coverage for ValidationEvidencePanel, ValidationFeedback in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/gameplay/ValidationFeedback/ValidationEvidencePanel.test.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/gameplay/ValidationFeedback/ValidationFeedback.test.tsx`

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Starts immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1 and blocks all user stories.
- **Phase 3 (US1)**: Depends on Phase 2 and delivers the MVP.
- **Phase 4 (US2)**: Depends on Phase 2; can proceed after foundational work is complete.
- **Phase 5 (US3)**: Depends on Phase 2; can proceed after foundational work is complete.
- **Phase 6 (Polish)**: Depends on completion of the desired user stories.

### User Story Completion Order

1. **US1 (P1)**: Accept evidence-backed connections with auditable evidence reference.
2. **US2 (P2)**: Reject unsupported connections and block unresolved ambiguous identities.
3. **US3 (P3)**: Handle temporary validation unavailability and recovery safely.

### Within Each User Story

- Write contract and integration tests first.
- Implement backend validation/services/controllers before frontend integration.
- Wire real-time publishing before final UI state integration.
- Validate the story’s independent test criteria before moving on.

---

## Parallel Execution Examples

### User Story 1

```bash
Task: "T015 [US1] /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc35-submit-accepted.contract.test.js"
Task: "T016 [US1] /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc35-accept-evidence.int.test.js"
Task: "T017 [US1] /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc35-validation-latency.int.test.js"
Task: "T018 [US1] /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/gameplay/ValidationFeedback/ValidationFeedback.accepted.test.tsx"
Task: "T049 [US1] /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc35-evidence-reference-access.contract.test.js"
Task: "T050 [US1] /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc35-evidence-review.int.test.js"
Task: "T051 [US1] /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc35-accepted-convergence.int.test.js"
```

### User Story 2

```bash
Task: "T026 [US2] /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc35-submit-rejected.contract.test.js"
Task: "T027 [US2] /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc35-submit-ambiguous.contract.test.js"
Task: "T028 [US2] /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc35-reject-and-ambiguity.int.test.js"
Task: "T029 [US2] /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/gameplay/ValidationFeedback/ValidationFeedback.rejected.test.tsx"
```

### User Story 3

```bash
Task: "T036 [US3] /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc35-submit-unavailable.contract.test.js"
Task: "T037 [US3] /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc35-validation-event.contract.test.js"
Task: "T038 [US3] /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc35-unavailable-retry.int.test.js"
Task: "T039 [US3] /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/gameplay/ValidationFeedback/ValidationFeedback.unavailable.test.tsx"
Task: "T055 [US3] /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc35-unavailable-convergence.int.test.js"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 and Phase 2.
2. Complete Phase 3 (US1).
3. Validate accepted evidence-backed submission behavior independently before moving on.

### Incremental Delivery

1. Deliver US1 as the MVP.
2. Add US2 for unsupported/ambiguous non-accepted outcomes.
3. Add US3 for temporary-unavailable recovery behavior.
4. Finish with Phase 6 documentation and full validation execution.

### Format Validation

All tasks in this file follow the required checklist format:
- Checkbox prefix (`- [ ]`)
- Sequential task IDs (`T001` through `T056`)
- `[P]` markers only on parallelizable tasks
- `[US#]` labels on user-story tasks only
- Absolute file paths in every task description

# Tasks: Maintain Player ELO Rating

**Input**: Design documents from `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/025-maintain-player-elo/`
**Prerequisites**: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/025-maintain-player-elo/plan.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/025-maintain-player-elo/spec.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/025-maintain-player-elo/research.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/025-maintain-player-elo/data-model.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/025-maintain-player-elo/contracts/competitive-rating-api.md`

**Tests**: Tests are REQUIRED. Include integration tests for each user story plus contract tests for the competitive-rating ensure and retrieval interfaces.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Establish the planned frontend, backend, and test landing zones for UC-25.

- [X] T001 Create backend competitive-rating module folders in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/competitiveRating/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/competitiveRating/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/competitiveRating/`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/repositories/competitiveRating/`
- [X] T002 [P] Create frontend competitive-rating folders in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/CompetitiveRatingBadge/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/CompetitiveRatingWarning/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/competitiveRating/`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/competitiveRating/`
- [X] T003 [P] Create top-level contract and integration test folders for UC-25 in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/competitive-rating/` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/competitive-rating/`
- [X] T004 [P] Create competitive-rating page landing files and test stubs in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/CompetitiveProfilePage.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/RankedQueuePage.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/CompetitiveProfilePage.test.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/RankedQueuePage.test.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.test.tsx`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Implement the shared persistence, policy, and state scaffolding that every user story depends on.

**⚠️ CRITICAL**: No user-story phase should be treated as complete until this phase is finished.

- [X] T005 Create `CompetitiveRatingRecord` and `CompetitiveRatingInitializationAttempt` models in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/competitiveRating/competitiveRatingRecordModel.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/competitiveRating/competitiveRatingInitializationAttemptModel.js`
- [X] T006 [P] Create `CompetitiveRatingAccessOutcome`, `CompetitiveRatingDisplayProjection`, and `CompetitiveRatingOperationalEvent` models in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/competitiveRating/competitiveRatingAccessOutcomeModel.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/competitiveRating/competitiveRatingDisplayProjectionModel.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/competitiveRating/competitiveRatingOperationalEventModel.js`
- [X] T007 Implement the SQLite repository for one-record-per-account ensure, read, and retrieval-timestamp updates in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/repositories/competitiveRating/competitiveRatingRepository.js`
- [X] T008 [P] Implement shared context-validation and account-scope request policy helpers in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/competitiveRating/competitiveRatingRequestPolicy.js`
- [X] T009 [P] Implement the secret-safe operational incident logger in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/competitiveRating/competitiveRatingOperationalEventService.js`
- [X] T010 Implement route and response-schema scaffolding for `POST /api/competitive-rating/ensure` and `GET /api/competitive-rating` in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/competitiveRating/competitiveRatingRoutes.js`
- [X] T011 Implement the server-authoritative read-only active-match projection service in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/competitiveRating/competitiveRatingMatchProjectionService.js`
- [X] T012 [P] Implement the frontend API client for ensure and retrieval flows in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/competitiveRating/competitiveRatingApiClient.ts`
- [X] T013 [P] Implement the shared frontend competitive-rating store for available, warning, and restricted projections in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/competitiveRating/competitiveRatingState.ts`

**Checkpoint**: Shared data ownership, request policy, routing, and frontend state scaffolding are ready.

---

## Phase 3: User Story 1 - Start Competitive Tracking With a Persistent Rating (Priority: P1) 🎯 MVP

**Goal**: Create exactly one baseline ELO for a registered player on first competitive access and show it in player-owned competitive contexts.

**Independent Test**: Use a registered account with no stored ELO, trigger first access from the competitive profile or ranked queue, and confirm one baseline record is persisted and displayed consistently in profile, queue, and active ranked match contexts.

### Tests for User Story 1 (REQUIRED) ⚠️

- [X] T014 [P] [US1] Add contract test for `POST /api/competitive-rating/ensure` baseline-created and existing-rating success responses in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/competitive-rating/post-competitive-rating-ensure.contract.test.js`
- [X] T015 [P] [US1] Add integration test for `AT-25-01` first-time baseline creation from competitive-profile access in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/competitive-rating/test_at25_01_profile_baseline_creation.integration.test.js`
- [X] T016 [P] [US1] Add integration test for duplicate-initialization suppression across competitive-profile and ranked-queue access in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/competitive-rating/test_duplicate_init_suppression.integration.test.js`
- [X] T017 [P] [US1] Add integration test for first-time competitive-rating visibility in the active ranked match context in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/competitive-rating/test_first_time_match_context_visibility.integration.test.js`

### Implementation for User Story 1

- [X] T018 [US1] Implement the idempotent baseline ensure service with configured baseline assignment and duplicate-init suppression in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/competitiveRating/competitiveRatingEnsureService.js`
- [X] T019 [US1] Implement the `POST /api/competitive-rating/ensure` controller flow for first-time initialization in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/competitiveRating/competitiveRatingRoutes.js`
- [X] T020 [US1] Implement the available-state competitive-rating badge component in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/CompetitiveRatingBadge/CompetitiveRatingBadge.tsx`
- [X] T021 [P] [US1] Add component test and Storybook story for the available-state competitive-rating badge in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/CompetitiveRatingBadge/CompetitiveRatingBadge.test.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/CompetitiveRatingBadge/CompetitiveRatingBadge.stories.tsx`
- [X] T022 [US1] Wire first-time competitive-rating ensure and badge rendering into `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/CompetitiveProfilePage.tsx`
- [X] T023 [US1] Wire first-time competitive-rating ensure and badge rendering into `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/RankedQueuePage.tsx`
- [X] T024 [US1] Wire first-time competitive-rating badge hydration into `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.tsx`
- [X] T025 [P] [US1] Add page-level test coverage for first-time competitive-rating rendering in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/CompetitiveProfilePage.test.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/RankedQueuePage.test.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.test.tsx`

**Checkpoint**: User Story 1 is independently functional and testable as the MVP slice.

---

## Phase 4: User Story 2 - Keep Existing Rating Continuity (Priority: P2)

**Goal**: Reuse an existing ELO without reset and keep the same displayed value across profile, queue, and active match contexts.

**Independent Test**: Use a registered account that already has an ELO, load all three approved contexts, confirm the same stored value is returned everywhere, and confirm active-match display remains read-only and server-authoritative.

### Tests for User Story 2 (REQUIRED) ⚠️

- [X] T026 [P] [US2] Add contract test for `GET /api/competitive-rating` success and `409 nextAction=call_ensure` semantics in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/competitive-rating/get-competitive-rating.contract.test.js`
- [X] T027 [P] [US2] Add integration test for `AT-25-02` existing-rating retrieval across profile, ranked queue, and match contexts in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/competitive-rating/test_at25_02_existing_rating_retrieval.integration.test.js`
- [X] T028 [P] [US2] Add integration test for unreadable existing-rating temporary-unavailable handling with no baseline overwrite in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/competitive-rating/test_invalid_existing_rating.integration.test.js`
- [X] T029 [P] [US2] Add integration test for read-only server-authoritative active-match projection behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/competitive-rating/test_match_context_read_only_projection.integration.test.js`

### Implementation for User Story 2

- [X] T030 [US2] Implement the read-only competitive-rating retrieval service with retrieval-timestamp updates in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/competitiveRating/competitiveRatingReadService.js`
- [X] T031 [US2] Implement the `GET /api/competitive-rating` controller flow and invalid-existing-record detection in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/competitiveRating/competitiveRatingRoutes.js`
- [X] T032 [US2] Integrate the active-match projection service into the retrieval flow in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/competitiveRating/competitiveRatingMatchProjectionService.js`
- [X] T033 [US2] Extend the shared frontend rating store to reuse one current value across profile, ranked queue, and match contexts in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/competitiveRating/competitiveRatingState.ts`
- [X] T034 [US2] Extend the competitive-rating badge to support consistent returning-player display variants across all approved contexts in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/CompetitiveRatingBadge/CompetitiveRatingBadge.tsx`
- [X] T035 [US2] Add page-level test coverage for consistent existing-rating display in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/CompetitiveProfilePage.test.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/RankedQueuePage.test.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.test.tsx`

**Checkpoint**: User Stories 1 and 2 both work independently, and returning-player continuity is preserved.

---

## Phase 5: User Story 3 - Prevent Misleading Ranked Tracking When ELO Cannot Be Used (Priority: P3)

**Goal**: Surface guest restriction and temporary-unavailable warning states without falsely confirming persistence, while blocking ranked entry until the ELO becomes usable.

**Independent Test**: Simulate a temporary first-time persistence failure and a guest request, confirm profile-warning versus ranked-block behavior, confirm operational incidents are recorded without secret leakage, then recover storage and confirm retry succeeds without duplicate creation.

### Tests for User Story 3 (REQUIRED) ⚠️

- [X] T036 [P] [US3] Add contract test for guest-restricted and temporary-unavailable ensure responses, including `contextAccessAllowed`, `rankedEntryBlocked`, and no-rating-payload guarantees in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/competitive-rating/post-competitive-rating-availability.contract.test.js`
- [X] T037 [P] [US3] Add integration test for `AT-25-03` temporary storage-unavailable warning and ranked-entry blocking behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/competitive-rating/test_at25_03_temporary_unavailable.integration.test.js`
- [X] T038 [P] [US3] Add integration test for `AT-25-04` guest restriction and retry-after-recovery baseline creation in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/competitive-rating/test_guest_restriction_and_recovery_retry.integration.test.js`
- [X] T039 [P] [US3] Add integration test for operational-event emission and secret-safe metadata redaction in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/competitive-rating/test_operational_events.integration.test.js`

### Implementation for User Story 3

- [X] T040 [US3] Implement temporary-unavailable and invalid-existing-rating access-outcome mapping in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/competitiveRating/competitiveRatingAccessService.js`
- [X] T041 [US3] Implement guest restriction, ranked-entry blocking, and retryable outage responses in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/competitiveRating/competitiveRatingRoutes.js`
- [X] T042 [US3] Implement the warning-state competitive-rating component for temporary-unavailable and account-required messaging in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/CompetitiveRatingWarning/CompetitiveRatingWarning.tsx`
- [X] T043 [P] [US3] Add component test and Storybook story for temporary-unavailable and account-required warning states in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/CompetitiveRatingWarning/CompetitiveRatingWarning.test.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/CompetitiveRatingWarning/CompetitiveRatingWarning.stories.tsx`
- [X] T044 [US3] Wire warning-state rendering and ranked-entry blocking into `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/CompetitiveProfilePage.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/RankedQueuePage.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.tsx`
- [X] T045 [US3] Add secret-safe operational incident recording for storage outages, invalid existing records, and duplicate-init suppression in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/competitiveRating/competitiveRatingOperationalEventService.js`
- [X] T046 [P] [US3] Add page-level test coverage for profile warning, ranked blocking, and guest restriction messaging in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/CompetitiveProfilePage.test.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/RankedQueuePage.test.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.test.tsx`

**Checkpoint**: All three user stories are independently functional and warning/restriction behavior is testable end to end.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Finalize traceability, documentation, and validation evidence across the feature.

- [X] T047 [P] Update quickstart task-to-AT execution notes and recovery validation evidence in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/025-maintain-player-elo/quickstart.md`
- [X] T048 [P] Update contract examples and final response semantics for ensure and retrieval behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/025-maintain-player-elo/contracts/competitive-rating-api.md`
- [X] T049 Update task-to-FR/SC/AT traceability evidence in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`
- [X] T050 [P] Update Storybook and player-facing copy guidance for available and warning states in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/CompetitiveRatingBadge/CompetitiveRatingBadge.stories.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/CompetitiveRatingWarning/CompetitiveRatingWarning.stories.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/025-maintain-player-elo/spec.md`
- [X] T051 [P] Add source-file purpose comments and non-trivial function documentation to changed competitive-rating source files in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/competitiveRating/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/competitiveRating/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/repositories/competitiveRating/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/competitiveRating/`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/competitiveRating/`
- [X] T052 Run competitive-rating visibility SLA validation for `SC-001`, `SC-002`, and the plan 3-second/5-second performance goals, then record p95 and p100 evidence in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`
- [X] T053 Review emitted operational-event evidence for outage, invalid-existing-record, and duplicate-init cases, then record secret-safe validation results in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`
- [X] T054 Run `npm test -- tests/contract/competitive-rating` and record the outcome in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`
- [X] T055 Run `npm test -- tests/integration/competitive-rating` and record the outcome in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`
- [X] T056 Run `npm run lint` for the changed frontend and backend files and record the outcome in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`

---

## Phase 7: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [X] T057 [P] Add CI workflow coverage for this feature's required build, lint, contract, and integration checks on `push` and `pull_request` in `.github/workflows/ci.yml`

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies and can start immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1 and blocks every user story.
- **Phase 3 (US1)**: Depends on Phase 2 and delivers the MVP slice.
- **Phase 4 (US2)**: Depends on Phase 3 because it extends the same route, store, badge, and page-test surfaces established in US1.
- **Phase 5 (US3)**: Depends on Phase 4 because it extends the same route, page, and validation surfaces refined in US1 and US2.
- **Phase 6 (Polish)**: Depends on whichever user stories are targeted for the release being complete.

### User Story Dependencies

- **US1 (P1)**: No dependency on other stories after Foundational phase.
- **US2 (P2)**: Depends on US1 for the shared `competitiveRatingRoutes.js`, `competitiveRatingState.ts`, `CompetitiveRatingBadge.tsx`, and page-test surfaces it extends.
- **US3 (P3)**: Depends on US2 for the finalized route, page, and validation surfaces it extends with warning and operational-event behavior.

### Dependency Graph (Story Order)

- Setup -> Foundational -> US1 (MVP)
- US1 -> US2
- US2 -> US3
- US1 -> Polish
- US2 -> Polish
- US3 -> Polish

### Within Each User Story

- Tests must be authored before implementation and should fail first.
- Backend persistence and service changes precede route completion.
- Backend contract support precedes frontend page wiring.
- Shared UI components precede page-specific integration.
- Later stories that update the same route, store, component, or page-test files must wait for the earlier story phase that establishes those shared surfaces.

## Parallel Opportunities

- **Setup**: T002, T003, and T004 can proceed in parallel after T001 defines the module boundaries.
- **Foundational**: T006, T008, T009, T011, T012, and T013 can run in parallel once T005 starts the data model shape.
- **US1**: T014, T015, T016, and T017 can run in parallel; T020 and T021 can run in parallel with T018 once the API shape is fixed; T022, T023, and T024 can split by surface after T019.
- **US2**: T026, T027, T028, and T029 can run in parallel after US1 completes; T033 and T034 can proceed together after T030-T032 define read behavior.
- **US3**: T036, T037, T038, and T039 can run in parallel after US2 completes; T042 and T043 can proceed in parallel with T040 once the warning payload shape is fixed.
- **Polish**: T047, T048, T050, and T051 can run in parallel; T049, T052, T053, T054, T055, and T056 must run sequentially because they all append evidence to `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`.

## Parallel Example: User Story 1

```bash
Task: "T014 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/competitive-rating/post-competitive-rating-ensure.contract.test.js"
Task: "T015 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/competitive-rating/test_at25_01_profile_baseline_creation.integration.test.js"
Task: "T016 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/competitive-rating/test_duplicate_init_suppression.integration.test.js"
Task: "T017 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/competitive-rating/test_first_time_match_context_visibility.integration.test.js"
```

## Parallel Example: User Story 2

```bash
Task: "T026 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/competitive-rating/get-competitive-rating.contract.test.js"
Task: "T027 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/competitive-rating/test_at25_02_existing_rating_retrieval.integration.test.js"
Task: "T028 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/competitive-rating/test_invalid_existing_rating.integration.test.js"
Task: "T029 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/competitive-rating/test_match_context_read_only_projection.integration.test.js"
```

## Parallel Example: User Story 3

```bash
Task: "T036 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/competitive-rating/post-competitive-rating-availability.contract.test.js"
Task: "T037 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/competitive-rating/test_at25_03_temporary_unavailable.integration.test.js"
Task: "T038 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/competitive-rating/test_guest_restriction_and_recovery_retry.integration.test.js"
Task: "T039 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/competitive-rating/test_operational_events.integration.test.js"
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational.
3. Complete Phase 3: US1.
4. Validate US1 independently using T014-T017 and the page-level checks in T025.
5. Demo baseline ELO creation before taking on continuity and outage handling.

### Incremental Delivery

1. Deliver Setup + Foundational so the persistence and UI boundaries are stable.
2. Deliver US1 for first-time baseline creation and display.
3. Deliver US2 for returning-player continuity and invalid-existing-record handling.
4. Deliver US3 for guest restriction, warning states, ranked blocking, recovery retry, and operational evidence.
5. Finish with Polish tasks and recorded validation evidence.

### Parallel Team Strategy

1. Team completes Setup + Foundational together.
2. After Foundational:
   - Developer A: US1 backend ensure flow and baseline display wiring.
   - Developer B: Prepare US2 contract/integration coverage while US1 is landing, then take US2 retrieval continuity and cross-context read consistency.
   - Developer C: Prepare US3 contract/integration coverage while US2 is landing, then take warning/restriction behavior, operational events, and recovery handling.
3. Integrate only after each story passes its contract and integration tests and the shared-file surfaces from the earlier story are stable.

## Notes

- [P] tasks target different files or independent test modules.
- `[US1]`, `[US2]`, and `[US3]` map directly to the spec's priority-ordered user stories.
- The planned source folders do not currently exist in this planning snapshot; these tasks use the `plan.md` landing zones intentionally.
- Each story remains independently completable and testable after its checkpoint.

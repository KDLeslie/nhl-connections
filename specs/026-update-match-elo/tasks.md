# Tasks: Update ELO After Match Outcomes

**Input**: Design documents from `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/026-update-match-elo/`
**Prerequisites**: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/026-update-match-elo/plan.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/026-update-match-elo/spec.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/026-update-match-elo/research.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/026-update-match-elo/data-model.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/026-update-match-elo/contracts/match-rating-outcome-api.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/026-update-match-elo/quickstart.md`

**Tests**: Tests are REQUIRED. Each user story includes contract tests and integration tests, and frontend component/page coverage is included because the constitution requires automated verification for changed behavior and Storybook-backed component surfaces.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

## Path Conventions

- **Web app**: `backend/src/`, `frontend/src/`, `tests/contract/`, `tests/integration/`
- **Frontend components**: per-component folders with component code, tests, and Storybook files
- **Backend structure**: API/controller entry points, services, repositories, and models remain separate to preserve MVC boundaries

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Establish the planned backend, frontend, and test landing zones for UC-26.

- [ ] T001 Create backend UC-26 folders in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/rankedMatches/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchRating/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchRating/`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/repositories/matchRating/`
- [ ] T002 [P] Create frontend UC-26 folders in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/PostMatchRatingOutcome/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/RatingPendingStatus/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/competitiveRating/`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/competitiveRating/`
- [ ] T003 [P] Create UC-26 contract and integration test folders in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/match-rating-outcomes/` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-rating-outcomes/`
- [ ] T004 Create page and component landing files in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchResultsPage.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchResultsPage.test.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/PostMatchRatingOutcome/PostMatchRatingOutcome.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/PostMatchRatingOutcome/PostMatchRatingOutcome.test.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/PostMatchRatingOutcome/PostMatchRatingOutcome.stories.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/RatingPendingStatus/RatingPendingStatus.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/RatingPendingStatus/RatingPendingStatus.test.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/RatingPendingStatus/RatingPendingStatus.stories.tsx`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Implement the shared domain, authorization, orchestration, and client scaffolding required by every story.

**⚠️ CRITICAL**: No user story work should be treated as complete until this phase is finished.

- [ ] T005 Create `MatchRatingProcessingRequest` and `ParticipantRatingState` models in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchRating/matchRatingProcessingRequestModel.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchRating/participantRatingStateModel.js`
- [ ] T006 [P] Create `RatingDeltaComputation`, `MatchRatingPersistenceAttempt`, and `RatingReconciliationItem` models in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchRating/ratingDeltaComputationModel.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchRating/matchRatingPersistenceAttemptModel.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchRating/ratingReconciliationItemModel.js`
- [ ] T007 [P] Create `PostMatchRatingOutcome` and `MatchRatingOperationalEvent` models in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchRating/postMatchRatingOutcomeModel.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchRating/matchRatingOperationalEventModel.js`
- [ ] T008 Implement the SQLite repository for match-scoped rating processing, persistence attempts, reconciliation items, and player-visible outcomes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/repositories/matchRating/matchRatingRepository.js`
- [ ] T009 [P] Implement match-participant authorization and endpoint caller-role enforcement for `system`, `registered_user`, `guest_user`, and no-new-override `admin` behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchRating/matchRatingRequestPolicy.js`
- [ ] T010 [P] Implement secret-safe operational event logging for holds, retries, duplicate suppression, and rollback neutralization in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchRating/matchRatingOperationalEventService.js`
- [ ] T011 Implement controller and route scaffolding for `POST /api/ranked-matches/{matchId}/rating-outcomes/process` and `GET /api/ranked-matches/{matchId}/rating-outcome` in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/rankedMatches/matchRatingOutcomeController.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/rankedMatches/matchRatingOutcomeRoutes.js`
- [ ] T012 Implement the authoritative finalized-result orchestration shell, participant rating-state retrieval and validation gate, and idempotency entry point in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchRating/matchRatingProcessingOrchestrator.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchRating/participantRatingStateService.js`
- [ ] T013 [P] Implement the frontend API client for match-rating outcome retrieval and status refresh in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/competitiveRating/matchRatingOutcomeApiClient.ts`
- [ ] T014 [P] Implement the shared frontend state and response-mapping layer for finalized and non-final match-rating outcomes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/competitiveRating/matchRatingOutcomeState.ts`

**Checkpoint**: Shared backend ownership, authorization, route shells, orchestration, and frontend state scaffolding are ready.

---

## Phase 3: User Story 1 - Apply Fair Rating Changes After Ranked Results (Priority: P1) 🎯 MVP

**Goal**: Process a valid finalized ranked match exactly once, persist fair outcome-driven ELO changes for established players, and show each participant only their own finalized rating outcome.

**Independent Test**: Finalize a valid head-to-head ranked match between established registered players, run rating processing, and confirm each participant receives exactly one persisted ELO update and a self-only finalized post-match outcome.

### Tests for User Story 1 (REQUIRED) ⚠️

- [ ] T015 [P] [US1] Add contract coverage for successful `POST /api/ranked-matches/{matchId}/rating-outcomes/process` completion semantics and `system`-only caller enforcement in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/match-rating-outcomes/post-process-match-rating-outcome.us1.contract.test.js`
- [ ] T016 [P] [US1] Add contract coverage for finalized self-only `GET /api/ranked-matches/{matchId}/rating-outcome` responses plus `guest_user`, `admin`, and non-participant denial behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/match-rating-outcomes/get-match-rating-outcome.us1.contract.test.js`
- [ ] T017 [P] [US1] Add integration coverage for `AT-26-01` valid-result processing, persisted ELO updates, current-rating continuity, finalized self-only retrieval boundaries, and unrelated-player ELO isolation in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-rating-outcomes/test_at26_01_valid_finalized_rating_update.integration.test.js`
- [ ] T018 [P] [US1] Add integration coverage for duplicate-processing suppression on repeated finalized-result submissions in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-rating-outcomes/test_duplicate_match_rating_application.integration.test.js`

### Implementation for User Story 1

- [ ] T019 [US1] Implement standard-policy expected-outcome and delta calculation for established participants in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchRating/matchRatingComputationService.js`
- [ ] T020 [US1] Implement happy-path finalized-result processing with at-most-once persistence and participant-only rating-update scoping in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchRating/matchRatingProcessingOrchestrator.js`
- [ ] T021 [US1] Implement finalized self-only outcome retrieval and response shaping in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchRating/matchRatingOutcomeQueryService.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/rankedMatches/matchRatingOutcomeController.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/rankedMatches/matchRatingOutcomeRoutes.js`
- [ ] T022 [P] [US1] Implement finalized rating delta presentation in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/PostMatchRatingOutcome/PostMatchRatingOutcome.tsx`
- [ ] T023 [US1] Add finalized-outcome component test and Storybook story in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/PostMatchRatingOutcome/PostMatchRatingOutcome.test.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/PostMatchRatingOutcome/PostMatchRatingOutcome.stories.tsx`
- [ ] T024 [US1] Wire finalized outcome retrieval, self-only rendering, and latest-ELO cache updates into `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/competitiveRating/matchRatingOutcomeApiClient.ts`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/competitiveRating/matchRatingOutcomeState.ts`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchResultsPage.tsx`
- [ ] T025 [US1] Add page-level coverage for finalized self-only rating outcomes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchResultsPage.test.tsx`

**Checkpoint**: User Story 1 is independently functional and serves as the MVP slice.

---

## Phase 4: User Story 2 - Protect Rating Integrity When Finality or Storage Is Uncertain (Priority: P2)

**Goal**: Withhold or neutralize incorrect rating outcomes during invalidation, adjudication, missing-rating-state holds, and persistence failures while keeping player-visible status accurate and recoverable.

**Independent Test**: Invalidate one finalized result before completion, invalidate another mid-processing, simulate a retryable persistence failure, delay processing start, and confirm every participant sees only self-scoped pending or adjudication status until a correct final outcome exists.

### Tests for User Story 2 (REQUIRED) ⚠️

- [ ] T026 [P] [US2] Add contract coverage for `POST /api/ranked-matches/{matchId}/rating-outcomes/process` `pending_persistence`, `held_for_adjudication`, and `held_for_missing_rating_state` responses plus non-`system` caller rejection in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/match-rating-outcomes/post-process-match-rating-outcome.us2.contract.test.js`
- [ ] T027 [P] [US2] Add contract coverage for pending, under-adjudication, and `processing_not_started` `GET /api/ranked-matches/{matchId}/rating-outcome` responses plus `guest_user`, `admin`, and non-participant denial in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/match-rating-outcomes/get-match-rating-outcome.us2.contract.test.js`
- [ ] T028 [P] [US2] Add integration coverage for `AT-26-02` invalidation withholding and mid-processing rollback or neutralization in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-rating-outcomes/test_at26_02_invalidation_hold.integration.test.js`
- [ ] T029 [P] [US2] Add integration coverage for `AT-26-03` persistence-failure pending, retry recovery, and no-silent-loss behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-rating-outcomes/test_at26_03_persistence_recovery.integration.test.js`
- [ ] T030 [P] [US2] Add integration coverage for adjudication-resolution resumption without duplicate application in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-rating-outcomes/test_adjudication_resume.integration.test.js`
- [ ] T031 [P] [US2] Add integration coverage for retrieval-before-processing, missing or invalid participant rating-state retrieval before computation, whole-match hold on missing participant rating state, and denial of non-participant non-final outcome access in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-rating-outcomes/test_pending_before_processing_and_missing_state_hold.integration.test.js`

### Implementation for User Story 2

- [ ] T032 [US2] Implement invalidation, adjudication hold, and rollback-or-neutralization behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchRating/matchRatingHoldService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchRating/matchRatingProcessingOrchestrator.js`
- [ ] T033 [US2] Implement retryable persistence reconciliation, blocked-hold boundaries, and pending recovery state management in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchRating/matchRatingReconciliationService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/repositories/matchRating/matchRatingRepository.js`
- [ ] T034 [US2] Extend retrieval semantics for `processing_not_started`, `persistence_retry`, `missing_rating_state`, and `adjudication_hold` in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchRating/matchRatingOutcomeQueryService.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/rankedMatches/matchRatingOutcomeController.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/rankedMatches/matchRatingOutcomeRoutes.js`
- [ ] T035 [P] [US2] Implement pending and under-review presentation states in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/RatingPendingStatus/RatingPendingStatus.tsx`
- [ ] T036 [US2] Add pending-status component test and Storybook coverage for retry, adjudication, missing-state, and pre-processing states in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/RatingPendingStatus/RatingPendingStatus.test.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/RatingPendingStatus/RatingPendingStatus.stories.tsx`
- [ ] T037 [US2] Wire non-final outcome rendering, refresh behavior, and explicit player-facing guidance copy for pending and adjudication states into `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/competitiveRating/matchRatingOutcomeApiClient.ts`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/competitiveRating/matchRatingOutcomeState.ts`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchResultsPage.tsx`
- [ ] T038 [US2] Integrate operational-event emission for invalidation holds, missing-state holds, failed persistence, and duplicate-suppression decisions in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchRating/matchRatingOperationalEventService.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchRating/matchRatingHoldService.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchRating/matchRatingReconciliationService.js`

**Checkpoint**: User Stories 1 and 2 are independently functional, including non-final and recovery behavior.

---

## Phase 5: User Story 3 - Handle New or Provisional Ranked Participants Correctly (Priority: P3)

**Goal**: Apply provisional policy to provisional players within the same two-player result-processing flow while keeping established-player handling and self-only post-match presentation intact.

**Independent Test**: Process a valid ranked match with one provisional and one established participant, confirm the proper policy is applied to each player, and confirm the requesting player sees the correct provisional or standard label without seeing the opponent’s numeric outcome.

### Tests for User Story 3 (REQUIRED) ⚠️

- [ ] T039 [P] [US3] Add contract coverage for mixed-policy finalized processing and provisional-label retrieval semantics in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/match-rating-outcomes/match-rating-outcome.us3.contract.test.js`
- [ ] T040 [P] [US3] Add integration coverage for `AT-26-04` mixed provisional and established participant processing in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-rating-outcomes/test_at26_04_provisional_processing.integration.test.js`
- [ ] T041 [P] [US3] Add integration coverage for provisional-label presentation and self-only visibility in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-rating-outcomes/test_provisional_label_visibility.integration.test.js`

### Implementation for User Story 3

- [ ] T042 [US3] Implement provisional-policy selection and participant policy branching in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchRating/provisionalRatingPolicyService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchRating/matchRatingComputationService.js`
- [ ] T043 [US3] Extend match processing and persistence records for provisional metadata in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchRating/matchRatingProcessingOrchestrator.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchRating/matchRatingOutcomeQueryService.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/repositories/matchRating/matchRatingRepository.js`
- [ ] T044 [US3] Extend frontend state mapping and player-visible finalized outcome labeling and guidance copy for provisional participants in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/competitiveRating/matchRatingOutcomeState.ts`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/PostMatchRatingOutcome/PostMatchRatingOutcome.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchResultsPage.tsx`
- [ ] T045 [US3] Add provisional-label component test and Storybook coverage in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/PostMatchRatingOutcome/PostMatchRatingOutcome.test.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/PostMatchRatingOutcome/PostMatchRatingOutcome.stories.tsx`
- [ ] T046 [US3] Add page-level coverage for provisional finalized outcomes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchResultsPage.test.tsx`

**Checkpoint**: All three user stories are independently functional and match the planned ranking-policy scope.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Finish documentation, traceability, and final validation evidence across the feature.

- [ ] T047 [P] Refresh UC-26 quickstart execution notes for finalized, hold, retry, resume, and provisional scenarios in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/026-update-match-elo/quickstart.md`
- [ ] T048 [P] Refresh contract examples and response notes for completed, pending, adjudication, and provisional cases in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/026-update-match-elo/contracts/match-rating-outcome-api.md`
- [ ] T049 [P] Add source-file purpose comments and function-level documentation to changed backend files in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/rankedMatches/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchRating/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchRating/`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/repositories/matchRating/`
- [ ] T050 [P] Add source-file purpose comments, Storybook copy polish, and explicit player-facing guidance documentation for finalized, pending, adjudication, and provisional outcomes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/competitiveRating/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/competitiveRating/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/competitiveRating/`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/`
- [ ] T051 Run the UC-26 quickstart validation flow, measure finalized-outcome visibility against the 5-second target, and capture implementation follow-up notes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/026-update-match-elo/quickstart.md`
- [ ] T052 Update UC-26 task-to-FR/SC/AT traceability, implementation evidence, and SC-006 moderated player-comprehension review results in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`
- [ ] T053 Run `npm test -- tests/contract/match-rating-outcomes` and record the outcome in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`
- [ ] T054 Run `npm test -- tests/integration/match-rating-outcomes` and record the outcome in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`
- [ ] T055 Run `npm run lint` for the changed backend and frontend files and record the outcome in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`

---

## Phase 7: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [ ] T056 [P] Add CI workflow coverage for this feature's required build, lint, contract, and integration checks on `push` and `pull_request` in `.github/workflows/ci.yml`

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies and can start immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1 and blocks all user stories.
- **Phase 3 (US1)**: Depends on Phase 2 and delivers the MVP slice.
- **Phase 4 (US2)**: Depends on US1 in this task breakdown because it extends the same processing, retrieval, state, page, and presentation surfaces with non-final behavior.
- **Phase 5 (US3)**: Depends on US2 in this task breakdown because it extends the same processing, retrieval, page, and finalized presentation surfaces with provisional-policy behavior.
- **Phase 6 (Polish)**: Depends on whichever user stories are included in the release being complete.

### User Story Dependencies

- **US1 (P1)**: No dependency on other stories after Foundational and is the recommended MVP.
- **US2 (P2)**: Behaviorally independent after Foundational, but scheduled after US1 because both stories modify `matchRatingProcessingOrchestrator.js`, `matchRatingOutcomeQueryService.js`, `matchRatingOutcomeApiClient.ts`, `matchRatingOutcomeState.ts`, and `MatchResultsPage.tsx`.
- **US3 (P3)**: Behaviorally independent after Foundational, but scheduled after US2 because it extends the same processing and presentation files already refined by US1 and US2.

### Dependency Graph (Story Order)

- Setup -> Foundational -> US1 (MVP)
- US1 -> US2
- US2 -> US3
- US1 -> Polish
- US2 -> Polish
- US3 -> Polish

### Within Each User Story

- Contract and integration tests must be authored before implementation and should fail first.
- Models and repository support precede service completion.
- Backend service behavior precedes controller and route finalization.
- Backend contract support precedes frontend page wiring.
- Shared UI components precede page-level integration and page tests.

## Parallel Opportunities

- **Setup**: T002 and T003 can run in parallel after T001 starts the module layout.
- **Foundational**: T006, T007, T009, T010, T013, and T014 can run in parallel once the feature folders exist.
- **US1**: T015, T016, T017, and T018 can run in parallel; T022 can proceed in parallel with T019-T021 after the contract shapes are fixed.
- **US2**: T026, T027, T028, T029, T030, and T031 can run in parallel after US1 is stable; T035 can proceed in parallel with T032-T034 once non-final payload shapes are settled.
- **US3**: T039, T040, and T041 can run in parallel after US2 is stable; T042 and T044 can proceed in parallel once provisional payload requirements are fixed.
- **Polish**: T047, T048, T049, and T050 can run in parallel; T052, T053, T054, and T055 should run sequentially because they append evidence to `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`.

## Parallel Example: User Story 1

```bash
Task: "T015 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/match-rating-outcomes/post-process-match-rating-outcome.us1.contract.test.js"
Task: "T016 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/match-rating-outcomes/get-match-rating-outcome.us1.contract.test.js"
Task: "T017 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-rating-outcomes/test_at26_01_valid_finalized_rating_update.integration.test.js"
Task: "T018 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-rating-outcomes/test_duplicate_match_rating_application.integration.test.js"
```

## Parallel Example: User Story 2

```bash
Task: "T026 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/match-rating-outcomes/post-process-match-rating-outcome.us2.contract.test.js"
Task: "T027 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/match-rating-outcomes/get-match-rating-outcome.us2.contract.test.js"
Task: "T028 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-rating-outcomes/test_at26_02_invalidation_hold.integration.test.js"
Task: "T029 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-rating-outcomes/test_at26_03_persistence_recovery.integration.test.js"
Task: "T030 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-rating-outcomes/test_adjudication_resume.integration.test.js"
Task: "T031 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-rating-outcomes/test_pending_before_processing_and_missing_state_hold.integration.test.js"
```

## Parallel Example: User Story 3

```bash
Task: "T039 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/match-rating-outcomes/match-rating-outcome.us3.contract.test.js"
Task: "T040 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-rating-outcomes/test_at26_04_provisional_processing.integration.test.js"
Task: "T041 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-rating-outcomes/test_provisional_label_visibility.integration.test.js"
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational.
3. Complete Phase 3: US1.
4. Validate US1 independently using T015-T018 and T025.
5. Demo correct single-application finalized ELO updates before adding hold and provisional cases.

### Incremental Delivery

1. Deliver Setup and Foundational work once.
2. Deliver **US1** for valid finalized-result processing and finalized self-only outcome display.
3. Deliver **US2** for invalidation, adjudication, missing-rating-state, and persistence-recovery behavior.
4. Deliver **US3** for provisional-participant policy branching and labeling.
5. Finish with Polish tasks and recorded validation evidence.

### Parallel Team Strategy

1. Complete Setup and Foundational work together.
2. After Foundational:
   - Developer A: US1 backend computation, orchestration, and retrieval behavior.
   - Developer B: US1 frontend finalized-outcome component, state wiring, and page integration.
3. After US1 stabilizes:
   - Developer A: US2 backend hold, rollback, retry, and operational-event behavior.
   - Developer B: US2 pending-status component and non-final page integration.
4. After US2 stabilizes:
   - Developer A: US3 provisional policy and repository updates.
   - Developer B: US3 provisional labeling in the finalized presentation flow.

## Notes

- [P] tasks touch different files or independent test modules and can be worked in parallel after their prerequisites are met.
- `[US1]`, `[US2]`, and `[US3]` map directly to the three priority-ordered user stories in `spec.md`.
- The planned `backend/`, `frontend/`, and `tests/` source folders do not currently exist in this planning snapshot; these tasks intentionally use the landing zones defined in `plan.md`.
- Each story remains independently testable after its checkpoint, even though later stories are sequenced after earlier ones here to avoid shared-file contention.

# Tasks: View Opponents' ELO in Match

**Input**: Design documents from `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/027-view-opponent-elo/`
**Prerequisites**: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/027-view-opponent-elo/plan.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/027-view-opponent-elo/spec.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/027-view-opponent-elo/research.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/027-view-opponent-elo/data-model.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/027-view-opponent-elo/contracts/match-participant-rating-api.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/027-view-opponent-elo/quickstart.md`

**Tests**: Tests are REQUIRED. Each user story includes contract tests and integration tests, and frontend component/page coverage is included because the constitution requires automated validation for changed player-facing roster and participant-panel behavior.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

## Path Conventions

- **Web app**: `backend/src/`, `frontend/src/`, `tests/contract/`, `tests/integration/`
- **Frontend components**: per-component folders with component code, tests, and Storybook files
- **Backend structure**: API/controller entry points, services, repositories, and models remain separate to preserve MVC boundaries

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Establish the planned backend, frontend, and test landing zones for UC-27.

- [ ] T001 Create backend UC-27 folders in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matches/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchParticipantRatings/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchParticipantRatings/`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/repositories/matchParticipantRatings/`
- [ ] T002 [P] Create frontend UC-27 folders in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchRoster/ParticipantRatingBadge/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchRoster/ParticipantRatingStatusNotice/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchParticipantRatings/`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchParticipantRatings/`
- [ ] T003 [P] Create UC-27 contract and integration test folders in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/match-participant-ratings/` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-participant-ratings/`
- [ ] T004 Create page and component landing files in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/PreMatchRoomPage.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/PreMatchRoomPage.test.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.test.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchRoster/ParticipantRatingBadge/ParticipantRatingBadge.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchRoster/ParticipantRatingBadge/ParticipantRatingBadge.test.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchRoster/ParticipantRatingBadge/ParticipantRatingBadge.stories.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchRoster/ParticipantRatingStatusNotice/ParticipantRatingStatusNotice.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchRoster/ParticipantRatingStatusNotice/ParticipantRatingStatusNotice.test.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchRoster/ParticipantRatingStatusNotice/ParticipantRatingStatusNotice.stories.tsx`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Implement the shared domain, authorization, retrieval, and client scaffolding required by every story.

**⚠️ CRITICAL**: No user story work should be treated as complete until this phase is finished.

- [ ] T005 Create `MatchParticipantRatingViewRequest`, `MatchParticipantRatingView`, and `MatchRatingVisibilityPolicyEvaluation` models in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchParticipantRatings/matchParticipantRatingViewRequestModel.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchParticipantRatings/matchParticipantRatingViewModel.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchParticipantRatings/matchRatingVisibilityPolicyEvaluationModel.js`
- [ ] T006 [P] Create `MatchParticipantRatingRetrievalAttempt`, `MatchParticipantRatingPanelState`, and `MatchParticipantRatingOperationalEvent` models in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchParticipantRatings/matchParticipantRatingRetrievalAttemptModel.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchParticipantRatings/matchParticipantRatingPanelStateModel.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchParticipantRatings/matchParticipantRatingOperationalEventModel.js`
- [ ] T007 Implement the match-scoped repository for current roster members, SQLite-backed rating reads, request-attempt persistence, and panel-state persistence in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/repositories/matchParticipantRatings/matchParticipantRatingsRepository.js`
- [ ] T008 [P] Implement match-participant authorization and visibility-policy input validation in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchParticipantRatings/matchParticipantRatingsRequestPolicy.js`
- [ ] T009 [P] Implement secret-safe operational failure logging and participant-alignment suppression recording in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchParticipantRatings/matchParticipantRatingsOperationalEventService.js`
- [ ] T010 Implement controller and route scaffolding for `GET /api/matches/{matchId}/participants/ratings` in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matches/matchParticipantRatingsController.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matches/matchParticipantRatingsRoutes.js`
- [ ] T011 Implement shared response-mapping, canonical label-key translation, and stale-value suppression helpers in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchParticipantRatings/matchParticipantRatingsResponseMapper.js`
- [ ] T012 [P] Implement the frontend API client for initial load, manual retry, auto-retry refresh, and reconnect reload in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchParticipantRatings/matchParticipantRatingsApiClient.ts`
- [ ] T013 [P] Implement the shared frontend state store for loading, loaded, partial-success, and temporary-unavailable roster states in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchParticipantRatings/matchParticipantRatingsState.ts`

**Checkpoint**: Shared backend ownership, route scaffolding, access policy, operational logging, and frontend state mapping are ready.

---

## Phase 3: User Story 1 - Compare Opponent Skill Context In Match (Priority: P1) 🎯 MVP

**Goal**: Let a current match participant open the roster or participant panel in ranked play, load current participant rating context, and see exact opponent ELO beside the correct opponent identity without showing stale values while loading.

**Independent Test**: Open the pre-match roster and in-game participant panel for a ranked match with established-rated opponents, confirm exact ELO appears next to the correct participants, and confirm unresolved participants remain in loading state without stale values.

### Tests for User Story 1 (REQUIRED) ⚠️

- [ ] T014 [P] [US1] Add contract coverage for `200 OK` ranked exact-rating responses, `registered_user` and allowed `guest_user` success paths, `admin` override denial, and `403 Forbidden` non-participant denial behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/match-participant-ratings/get-match-participant-ratings.us1.contract.test.js`
- [ ] T015 [P] [US1] Add integration coverage for `AT-27-01` ranked exact opponent ELO display in pre-match and in-match surfaces, including allowed guest access within a guest-enabled match in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-participant-ratings/test_at27_01_ranked_exact_display.integration.test.js`
- [ ] T016 [P] [US1] Add integration coverage for loading-state display and stale-value suppression during unresolved roster requests in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-participant-ratings/test_loading_state_and_stale_value_suppression.integration.test.js`
- [ ] T017 [P] [US1] Add integration coverage for participant-identity alignment and departed-participant removal across refreshes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-participant-ratings/test_participant_identity_alignment.integration.test.js`

### Implementation for User Story 1

- [ ] T018 [US1] Implement ranked-mode exact-rating retrieval, current-roster filtering, and current-request tracking in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchParticipantRatings/matchParticipantRatingsQueryService.js`
- [ ] T019 [US1] Implement ranked exact-response and access-denied controller behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matches/matchParticipantRatingsController.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matches/matchParticipantRatingsRoutes.js`
- [ ] T020 [US1] Wire loading-state request orchestration and successful ranked payload mapping into `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchParticipantRatings/matchParticipantRatingsApiClient.ts` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchParticipantRatings/matchParticipantRatingsState.ts`
- [ ] T021 [P] [US1] Implement exact-rating and loading-state badge rendering in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchRoster/ParticipantRatingBadge/ParticipantRatingBadge.tsx`
- [ ] T022 [US1] Add component test and Storybook coverage for exact-rating and loading-state badge variants in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchRoster/ParticipantRatingBadge/ParticipantRatingBadge.test.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchRoster/ParticipantRatingBadge/ParticipantRatingBadge.stories.tsx`
- [ ] T023 [US1] Wire ranked exact-rating and loading-state presentation into `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/PreMatchRoomPage.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.tsx`
- [ ] T024 [US1] Add page-level coverage for ranked exact-rating display and loading-state behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/PreMatchRoomPage.test.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.test.tsx`

**Checkpoint**: User Story 1 is independently functional and serves as the MVP slice.

---

## Phase 4: User Story 2 - Recognize Provisional Or Unrated Opponents (Priority: P2)

**Goal**: Clearly label opponents without an established rating so mixed rosters distinguish provisional or unrated participants from exact, hidden, or unavailable states.

**Independent Test**: Open a roster containing both established-rated and unrated opponents, then confirm each unrated participant shows a provisional or unrated label while established-rated participants keep their correct current state.

### Tests for User Story 2 (REQUIRED) ⚠️

- [ ] T025 [P] [US2] Add contract coverage for `provisional_unrated` participant items and mixed-state ranked responses in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/match-participant-ratings/get-match-participant-ratings.us2.contract.test.js`
- [ ] T026 [P] [US2] Add integration coverage for `AT-27-02` provisional or unrated participant labeling in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-participant-ratings/test_at27_02_provisional_unrated.integration.test.js`
- [ ] T027 [P] [US2] Add integration coverage for mixed-state rosters that combine exact-rating and provisional-or-unrated participants in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-participant-ratings/test_mixed_state_provisional_roster.integration.test.js`

### Implementation for User Story 2

- [ ] T028 [US2] Extend participant-state derivation for no-established-rating outcomes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchParticipantRatings/matchParticipantRatingsQueryService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchParticipantRatings/matchParticipantRatingsResponseMapper.js`
- [ ] T029 [US2] Extend response persistence and retrieval for provisional-or-unrated participant items in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/repositories/matchParticipantRatings/matchParticipantRatingsRepository.js`
- [ ] T030 [US2] Implement provisional-or-unrated badge presentation and canonical label-key handling in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchRoster/ParticipantRatingBadge/ParticipantRatingBadge.tsx`
- [ ] T031 [US2] Add component test and Storybook coverage for provisional-or-unrated badge variants in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchRoster/ParticipantRatingBadge/ParticipantRatingBadge.test.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchRoster/ParticipantRatingBadge/ParticipantRatingBadge.stories.tsx`
- [ ] T032 [US2] Wire provisional-or-unrated participant state selection into `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchParticipantRatings/matchParticipantRatingsState.ts`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/PreMatchRoomPage.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.tsx`
- [ ] T033 [US2] Add page-level coverage for mixed-state exact and provisional-or-unrated roster behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/PreMatchRoomPage.test.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.test.tsx`

**Checkpoint**: User Story 2 is independently functional and provisional-or-unrated behavior is testable end to end.

---

## Phase 5: User Story 3 - Handle Restricted Or Unavailable Rating Displays Clearly (Priority: P3)

**Goal**: Show `rating hidden` in restricted modes, keep rosters usable during temporary retrieval failures, support automatic and manual retry, and restore correct policy-permitted states after recovery or reconnect.

**Independent Test**: Open a restricted-mode roster and confirm exact ELO is replaced with `rating hidden`, then simulate temporary retrieval failure and recovery to confirm temporary notice, partial-success handling, retry controls, and reconnect-triggered reload all preserve correct participant identity and current policy.

### Tests for User Story 3 (REQUIRED) ⚠️

- [ ] T034 [P] [US3] Add contract coverage for restricted-mode `rating_hidden` responses with exact-value suppression in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/match-participant-ratings/get-match-participant-ratings.us3.restricted.contract.test.js`
- [ ] T035 [P] [US3] Add contract coverage for `206 Partial Content` and `503 Service Unavailable` retry semantics, panel states, and canonical notice fields in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/match-participant-ratings/get-match-participant-ratings.us3.retry.contract.test.js`
- [ ] T036 [P] [US3] Add integration coverage for `AT-27-04` restricted-mode `rating hidden` display in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-participant-ratings/test_at27_04_restricted_rating_hidden.integration.test.js`
- [ ] T037 [P] [US3] Add integration coverage for `AT-27-03` temporary-unavailable handling, automatic retry, manual retry, recovery, and secret-safe operational-event emission in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-participant-ratings/test_at27_03_temporary_unavailable_retry.integration.test.js`
- [ ] T038 [P] [US3] Add integration coverage for reconnect reload, partial-success state, and join-or-leave reconciliation during retry cycles in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-participant-ratings/test_reconnect_reload_and_roster_change.integration.test.js`

### Implementation for User Story 3

- [ ] T039 [US3] Implement restricted-mode visibility-policy evaluation and `rating_hidden` state derivation in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchParticipantRatings/matchParticipantRatingsVisibilityPolicyService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchParticipantRatings/matchParticipantRatingsResponseMapper.js`
- [ ] T040 [US3] Implement temporary-unavailable, partial-success, retry scheduling, and reconnect-reload orchestration in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchParticipantRatings/matchParticipantRatingsRetryService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchParticipantRatings/matchParticipantRatingsQueryService.js`
- [ ] T041 [US3] Implement `206` partial-success, `503` temporary-unavailable, and manual-retry response behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matches/matchParticipantRatingsController.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matches/matchParticipantRatingsRoutes.js`
- [ ] T042 [US3] Implement restricted-mode notice, temporary-unavailable notice, and retry-control rendering in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchRoster/ParticipantRatingStatusNotice/ParticipantRatingStatusNotice.tsx`
- [ ] T043 [US3] Add component test and Storybook coverage for restricted, partial-success, and temporary-unavailable notice variants in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchRoster/ParticipantRatingStatusNotice/ParticipantRatingStatusNotice.test.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchRoster/ParticipantRatingStatusNotice/ParticipantRatingStatusNotice.stories.tsx`
- [ ] T044 [US3] Extend frontend client-state retry orchestration, reconnect reload handling, and timer cleanup in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchParticipantRatings/matchParticipantRatingsApiClient.ts` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchParticipantRatings/matchParticipantRatingsState.ts`
- [ ] T045 [US3] Extend badge rendering for `rating_hidden` and `temporarily_unavailable` participant states in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchRoster/ParticipantRatingBadge/ParticipantRatingBadge.tsx`
- [ ] T046 [US3] Add component test and Storybook coverage for `rating hidden` and `temporarily_unavailable` badge variants in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchRoster/ParticipantRatingBadge/ParticipantRatingBadge.test.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchRoster/ParticipantRatingBadge/ParticipantRatingBadge.stories.tsx`
- [ ] T047 [US3] Wire restricted-display notices, retry controls, reconnect reload, and mixed-state roster rendering into `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/PreMatchRoomPage.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.tsx`
- [ ] T048 [US3] Add page-level coverage for restricted display, temporary-unavailable recovery, and reconnect reload behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/PreMatchRoomPage.test.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.test.tsx`

**Checkpoint**: All three user stories are independently functional and the full restricted, retry, and reconnect behavior is testable end to end.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Finalize documentation, traceability, accessibility/localization evidence, and validation records across the feature.

- [ ] T049 [P] Refresh UC-27 quickstart execution notes and contract examples for ranked exact, provisional-or-unrated, restricted `rating hidden`, partial-success, retry, reconnect, and role-matrix scenarios in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/027-view-opponent-elo/quickstart.md` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/027-view-opponent-elo/contracts/match-participant-rating-api.md`
- [ ] T050 [P] Add source-file purpose comments and non-trivial function documentation to changed backend files in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matches/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchParticipantRatings/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchParticipantRatings/`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/repositories/matchParticipantRatings/`
- [ ] T051 [P] Add source-file purpose comments, Storybook copy polish, canonical accessibility/localization label documentation, and player-facing roster-help copy updates in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchRoster/ParticipantRatingStatusNotice/ParticipantRatingStatusNotice.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchRoster/ParticipantRatingBadge/ParticipantRatingBadge.stories.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchRoster/ParticipantRatingStatusNotice/ParticipantRatingStatusNotice.stories.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/PreMatchRoomPage.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.tsx`
- [ ] T052 Update UC-27 task-to-FR/SC/AT traceability evidence and implementation notes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`
- [ ] T053 Validate the SC-001/SC-001a/SC-004a timing goals and record observed roster-load and retry timings in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`
- [ ] T054 Capture SC-006 moderated player-comprehension review evidence and conclusions in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`
- [ ] T055 Run the project build command(s) required by CI for the changed frontend and backend surfaces and record the outcome in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`
- [ ] T056 Run `npm test -- tests/contract/match-participant-ratings` and record the outcome in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`
- [ ] T057 Run `npm test -- tests/integration/match-participant-ratings` and record the outcome in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`
- [ ] T058 Run `npm run lint` for the changed backend and frontend files and record the outcome in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`
- [ ] T059 Record CI gate evidence for build, contract tests, integration tests, and lint coverage for UC-27 in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies and can start immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1 and blocks every user story.
- **Phase 3 (US1)**: Depends on Phase 2 and delivers the MVP slice.
- **Phase 4 (US2)**: Depends on US1 in this task breakdown because it extends the same query, response-mapper, badge, state, and page surfaces established in US1.
- **Phase 5 (US3)**: Depends on US2 in this task breakdown because it extends the same controller, mapper, badge, state, and page surfaces with restricted-mode and retry behavior.
- **Phase 6 (Polish)**: Depends on whichever user stories are included in the release being complete.

### User Story Dependencies

- **US1 (P1)**: No dependency on other stories after Foundational and is the recommended MVP.
- **US2 (P2)**: Behaviorally independent after Foundational, but scheduled after US1 because both stories refine `matchParticipantRatingsQueryService.js`, `matchParticipantRatingsResponseMapper.js`, `ParticipantRatingBadge.tsx`, `matchParticipantRatingsState.ts`, `PreMatchRoomPage.tsx`, and `MatchPage.tsx`.
- **US3 (P3)**: Behaviorally independent after Foundational, but scheduled after US2 because it further extends the same backend and frontend files with restricted display, retry, and reconnect behavior.

### Dependency Graph (Story Order)

- Setup -> Foundational -> US1 (MVP)
- US1 -> US2
- US2 -> US3
- US1 -> Polish
- US2 -> Polish
- US3 -> Polish

### Within Each User Story

- Contract and integration tests must be authored before implementation and should fail first.
- Backend data-model and repository support precede service completion.
- Backend service behavior precedes controller and route finalization.
- Backend contract support precedes frontend state wiring.
- Shared UI components precede page-level integration and page tests.

## Parallel Opportunities

- **Setup**: T002 and T003 can run in parallel after T001 starts the module layout.
- **Foundational**: T006, T008, T009, T012, and T013 can run in parallel once T005 begins the domain model shape.
- **US1**: T014, T015, T016, and T017 can run in parallel; T021 can proceed in parallel with T018-T020 once the response shape is stable.
- **US2**: T025, T026, and T027 can run in parallel after US1 completes; T030 can proceed in parallel with T028 and T029 once provisional payload rules are fixed.
- **US3**: T034, T035, T036, T037, and T038 can run in parallel after US2 completes; T042 and T045 can proceed in parallel with T039-T041 once the restricted and retry payload shapes are fixed.
- **Polish**: T049, T050, and T051 can run in parallel; T052, T053, T054, T055, T056, T057, T058, and T059 should run sequentially because they append evidence to `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`.

## Parallel Example: User Story 1

```bash
Task: "T014 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/match-participant-ratings/get-match-participant-ratings.us1.contract.test.js"
Task: "T015 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-participant-ratings/test_at27_01_ranked_exact_display.integration.test.js"
Task: "T016 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-participant-ratings/test_loading_state_and_stale_value_suppression.integration.test.js"
Task: "T017 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-participant-ratings/test_participant_identity_alignment.integration.test.js"
```

## Parallel Example: User Story 2

```bash
Task: "T025 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/match-participant-ratings/get-match-participant-ratings.us2.contract.test.js"
Task: "T026 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-participant-ratings/test_at27_02_provisional_unrated.integration.test.js"
Task: "T027 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-participant-ratings/test_mixed_state_provisional_roster.integration.test.js"
```

## Parallel Example: User Story 3

```bash
Task: "T034 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/match-participant-ratings/get-match-participant-ratings.us3.restricted.contract.test.js"
Task: "T035 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/match-participant-ratings/get-match-participant-ratings.us3.retry.contract.test.js"
Task: "T036 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-participant-ratings/test_at27_04_restricted_rating_hidden.integration.test.js"
Task: "T037 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-participant-ratings/test_at27_03_temporary_unavailable_retry.integration.test.js"
Task: "T038 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/match-participant-ratings/test_reconnect_reload_and_roster_change.integration.test.js"
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational.
3. Complete Phase 3: US1.
4. Validate US1 independently using T014-T017 and T024.
5. Demo ranked exact opponent-rating visibility before adding provisional and restricted/unavailable states.

### Incremental Delivery

1. Deliver Setup and Foundational work once.
2. Deliver **US1** for ranked exact opponent-rating display and loading-state correctness.
3. Deliver **US2** for provisional-or-unrated participant labeling on mixed rosters.
4. Deliver **US3** for restricted `rating hidden`, temporary-unavailable retry behavior, and reconnect reload.
5. Finish with Polish tasks and recorded validation evidence.

### Parallel Team Strategy

1. Complete Setup and Foundational work together.
2. After Foundational:
   - Developer A: US1 backend retrieval, access policy, and response shaping.
   - Developer B: US1 frontend badge, state, and page wiring.
3. After US1 stabilizes:
   - Developer A: US2 backend provisional-state derivation and persistence.
   - Developer B: US2 badge and page updates for mixed-state rosters.
4. After US2 stabilizes:
   - Developer A: US3 backend policy, retry, and reconnect orchestration.
   - Developer B: US3 notice UI, retry controls, and page-level restricted/unavailable behavior.

## Notes

- [P] tasks target different files or independent test modules and can be worked in parallel after their prerequisites are met.
- `[US1]`, `[US2]`, and `[US3]` map directly to the three priority-ordered user stories in `spec.md`.
- The planned `backend/`, `frontend/`, and `tests/` source folders do not currently exist in this planning snapshot; these tasks intentionally use the landing zones defined in `plan.md`.
- Each story remains independently testable after its checkpoint, even though later stories are sequenced after earlier ones here to avoid shared-file contention.

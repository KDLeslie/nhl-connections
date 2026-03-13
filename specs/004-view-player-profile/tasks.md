# Tasks: View Player Profile (UC-04)

**Input**: Design documents from `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/004-view-player-profile/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/profile-summary-api.md, quickstart.md

**Tests**: Tests are REQUIRED. Each user story includes integration tests, and contract tests are included for profile API contract changes.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`[US1]`, `[US2]`, `[US3]`)
- Include exact file paths in descriptions

## Path Conventions

- **Web app**: `backend/src/`, `frontend/src/`, `backend/tests/`, `frontend/tests/`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create baseline project structure for backend/frontend profile feature work.

- [ ] T001 Verify/create repository roots and manifests for `backend/` and `frontend/`, then create backend profile feature folders in `backend/src/api`, `backend/src/services`, `backend/src/models`, `backend/tests/contract`, and `backend/tests/integration`
- [ ] T002 Create frontend profile feature folders in `frontend/src/pages`, `frontend/src/components`, `frontend/src/services`, `frontend/tests/integration`, `frontend/src/components/ProfilePage/`, and `frontend/src/components/RecentGamesList/`
- [ ] T003 [P] Add profile feature test placeholders in `backend/tests/contract/profile-summary.contract.test.js` and `backend/tests/integration/profile-summary.integration.test.js`
- [ ] T004 [P] Add frontend profile integration test placeholder in `frontend/tests/integration/profile-page.integration.test.tsx`
- [ ] T044 [P] Add ProfilePage component placeholders in `frontend/src/components/ProfilePage/ProfilePage.tsx`, `frontend/src/components/ProfilePage/ProfilePage.test.tsx`, and `frontend/src/components/ProfilePage/ProfilePage.stories.tsx`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core shared profile infrastructure that blocks all user stories.

**⚠️ CRITICAL**: No user story work begins until this phase is complete.

- [ ] T005 Define shared profile summary domain types in `backend/src/models/profileSummaryModel.js`
- [ ] T006 [P] Define shared server-authoritative session validation guard for registered/guest contexts in `backend/src/services/profileSessionValidationService.js` and require its use for all profile summary/history requests
- [ ] T007 [P] Define profile data retrieval adapter interface in `backend/src/services/profileDataAccessService.js`
- [ ] T008 Create shared profile error response builder in `backend/src/services/profileErrorStateService.js`
- [ ] T009 [P] Create API route scaffold for summary/history in `backend/src/api/profileRoutes.js`
- [ ] T010 [P] Create frontend profile API client scaffold in `frontend/src/services/profileApiClient.ts`
- [ ] T011 Add explicit traceability mapping comments for UC-04/SC-04/AT-04 (including AT-04-05 session-invalid and session-expiry variants) in `backend/src/api/profileRoutes.js` and `frontend/src/components/ProfilePage/ProfilePage.tsx`
- [ ] T012 Configure test runner entries for new backend/frontend profile suites in `backend/package.json` and `frontend/package.json`

**Checkpoint**: Foundation ready - user story implementation can now begin.

---

## Phase 3: User Story 1 - Registered player views current profile snapshot (Priority: P1) 🎯 MVP

**Goal**: A registered player can view a current, static profile snapshot with ELO, win/loss, and 5 recent games, and refresh/revisit to get updated snapshot values.

**Independent Test**: Logged-in registered player opens profile and sees current ELO/W-L plus up to 5 recent games; values stay unchanged while open; explicit refresh/revisit returns current updated snapshot.

### Tests for User Story 1 (REQUIRED) ⚠️

- [ ] T013 [P] [US1] Add contract tests for `GET /api/profile/summary` registered success and `GET /api/profile/history` registered success in `backend/tests/contract/profile-summary.contract.test.js`
- [ ] T014 [P] [US1] Add integration tests for static while-open, refresh/revisit behavior, and registered full-history retrieval in `backend/tests/integration/profile-summary.integration.test.js`
- [ ] T015 [P] [US1] Add frontend integration tests for registered profile snapshot rendering and explicit absence of filtering/sorting controls in `frontend/tests/integration/profile-page.integration.test.tsx`

### Implementation for User Story 1

- [ ] T016 [P] [US1] Implement registered summary retrieval and 5-game cap logic in `backend/src/services/profileSummaryService.js`
- [ ] T017 [US1] Implement registered summary route handler in `backend/src/api/profileRoutes.js`
- [ ] T018 [P] [US1] Implement full history route handler for registered users and guest-forbidden history response in `backend/src/api/profileRoutes.js`
- [ ] T019 [P] [US1] Implement frontend registered profile fetch flow for summary and full history retrieval in `frontend/src/services/profileApiClient.ts`
- [ ] T020 [US1] Implement registered snapshot UI section and full-history view entry without filter/sort controls in `frontend/src/components/ProfilePage/ProfilePage.tsx`, with route wiring in `frontend/src/pages/ProfilePage.tsx`
- [ ] T021 [US1] Implement explicit refresh trigger (manual action) and revisit trigger (navigation return) handling in `frontend/src/components/ProfilePage/ProfilePage.tsx`
- [ ] T022 [US1] Add RecentGamesList component bundle in `frontend/src/components/RecentGamesList/RecentGamesList.tsx`, `frontend/src/components/RecentGamesList/RecentGamesList.test.tsx`, and `frontend/src/components/RecentGamesList/RecentGamesList.stories.tsx`

**Checkpoint**: User Story 1 is independently functional and testable (MVP).

---

## Phase 4: User Story 2 - Guest player views limited profile (Priority: P2)

**Goal**: A guest player can view limited profile summary values: default ELO, 0-0 record, and no recent games.

**Independent Test**: Valid guest session opens profile and consistently receives default ELO, win/loss 0-0, and empty recent games with same snapshot constraints.

### Tests for User Story 2 (REQUIRED) ⚠️

- [ ] T023 [P] [US2] Add contract tests for `GET /api/profile/summary` guest success payload and `GET /api/profile/history` guest forbidden behavior in `backend/tests/contract/profile-summary.contract.test.js`
- [ ] T024 [P] [US2] Add integration test for guest summary behavior in `backend/tests/integration/profile-summary.integration.test.js`
- [ ] T025 [P] [US2] Add frontend integration test for guest profile rendering in `frontend/tests/integration/profile-page.integration.test.tsx`

### Implementation for User Story 2

- [ ] T026 [P] [US2] Implement guest summary mapping logic (default ELO, 0-0, no recent games) in `backend/src/services/profileSummaryService.js`
- [ ] T027 [US2] Implement guest-aware summary route branching in `backend/src/api/profileRoutes.js`
- [ ] T028 [P] [US2] Implement frontend guest profile formatting logic in `frontend/src/services/profileApiClient.ts`
- [ ] T029 [US2] Implement guest snapshot UI state in `frontend/src/components/ProfilePage/ProfilePage.tsx`

**Checkpoint**: User Story 2 is independently functional and testable.

---

## Phase 5: User Story 3 - Player receives clear fallback when data is unavailable (Priority: P3)

**Goal**: Any player sees deterministic error/partial states and invalid-session/session-expiry boundary behavior with clear recovery actions.

**Independent Test**: Failure, partial data, invalid session at open, and expiry during open all show the required fallback state and recovery actions.

### Tests for User Story 3 (REQUIRED) ⚠️

- [ ] T030 [P] [US3] Add contract tests for partial (`206`) and unavailable (`503`) responses in `backend/tests/contract/profile-summary.contract.test.js`
- [ ] T031 [P] [US3] Add contract tests for invalid/expired session denial (`401`) and post-expiry refresh denial in `backend/tests/contract/profile-summary.contract.test.js`
- [ ] T032 [P] [US3] Add backend integration tests for retrieval failure and partial-data flows in `backend/tests/integration/profile-summary.integration.test.js`
- [ ] T033 [P] [US3] Add frontend integration tests for error/partial/recovery UI states in `frontend/tests/integration/profile-page.integration.test.tsx`

### Implementation for User Story 3

- [ ] T034 [P] [US3] Implement partial and unavailable outcome mapping in `backend/src/services/profileErrorStateService.js`
- [ ] T035 [US3] Implement invalid/expired session denial and recovery-action payloads in `backend/src/api/profileRoutes.js`
- [ ] T036 [US3] Implement session-expiry-while-open enforcement on next refresh/revisit in `backend/src/services/profileSummaryService.js`
- [ ] T037 [P] [US3] Implement frontend error and partial-data rendering states in `frontend/src/components/ProfilePage/ProfilePage.tsx`
- [ ] T038 [US3] Implement frontend invalid-session and session-expiry recovery prompts in `frontend/src/components/ProfilePage/ProfilePage.tsx`

**Checkpoint**: User Story 3 is independently functional and testable.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final consistency, documentation, and end-to-end quality checks across all stories.

- [ ] T039 [P] Update feature documentation and traceability notes in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/004-view-player-profile/quickstart.md` and add Storybook usage notes in `frontend/src/components/RecentGamesList/RecentGamesList.stories.tsx`
- [ ] T040 [P] Add/refresh API contract examples for all profile outcomes (including history success/forbidden and session-expiry variants) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/004-view-player-profile/contracts/profile-summary-api.md`
- [ ] T041 Run full backend and frontend test suites from `backend/` and `frontend/` using `npm test`
- [ ] T042 Run lint checks from `backend/` and `frontend/` using `npm run lint`
- [ ] T043 Run final requirements traceability review and publish `specs/004-view-player-profile/traceability-evidence.md` mapping FR-to-scenarios-to-AT coverage against `specs/004-view-player-profile/spec.md` and `ATs/AT-04.md`

---

## Phase 7: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [ ] T045 [P] Add CI workflow coverage for this feature's required build, lint, contract, and integration checks on `push` and `pull_request` in `.github/workflows/ci.yml`
- [ ] T046 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies - start immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1 completion - blocks all user stories.
- **Phase 3 (US1)**: Depends on Phase 2 completion.
- **Phase 4 (US2)**: Depends on Phase 2 completion; independent of US1 for implementation, but must preserve shared route contracts.
- **Phase 5 (US3)**: Depends on Phase 2 completion; may build on US1/US2 route/service implementations.
- **Phase 6 (Polish)**: Depends on completion of all selected user stories.

### User Story Dependencies

- **US1 (P1)**: Start after Foundational phase; no dependency on other user stories.
- **US2 (P2)**: Start after Foundational phase; independent behavior slice for guest flow.
- **US3 (P3)**: Start after Foundational phase; integrates fallback handling for both registered and guest states.

### Within Each User Story

- Tests MUST be written and fail before implementation tasks.
- Service/domain logic before route wiring.
- API behavior before frontend UI integration.
- Story completion verified via independent test criteria.

## Dependency Graph (Story Completion Order)

- Preferred delivery order: `US1 -> US2 -> US3`
- Parallel-capable after Foundation: `US1 || US2 || US3` (team-capacity dependent)

## Parallel Execution Examples

### User Story 1

```bash
# Parallel US1 tests
T013, T014, T015

# Parallel US1 implementation tasks
T016, T018, T019
```

### User Story 2

```bash
# Parallel US2 tests
T023, T024, T025

# Parallel US2 implementation tasks
T026, T028
```

### User Story 3

```bash
# Parallel US3 tests
T030, T031, T032, T033

# Parallel US3 implementation tasks
T034, T037
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 (Setup)
2. Complete Phase 2 (Foundational)
3. Complete Phase 3 (US1)
4. Validate US1 independently against AT-04-01/03/04/07/08 coverage
5. Demo/deploy MVP increment

### Incremental Delivery

1. Setup + Foundational -> shared profile infrastructure ready
2. Deliver US1 (registered summary)
3. Deliver US2 (guest summary)
4. Deliver US3 (fallback/error/session-expiry boundary)
5. Run Polish phase and full regression checks

### Parallel Team Strategy

1. Team completes Phases 1-2 together
2. Split into parallel tracks:
   - Developer A: US1 tasks
   - Developer B: US2 tasks
   - Developer C: US3 tasks
3. Merge on shared contract checks and final polish tasks

---

## Notes

- `[P]` tasks are safe for parallel execution when dependencies are satisfied.
- `[US1]`, `[US2]`, `[US3]` labels map tasks directly to spec user stories.
- Keep each user story independently testable before moving to next priority.
- Ensure RBAC/session validity checks remain explicit in profile endpoints.
- Preserve traceability from tasks to UC-04, SC-04, and AT-04 artifacts.

# Tasks: View Competitive Leaderboard

**Input**: Design documents from `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/029-competitive-leaderboard/`
**Prerequisites**: [plan.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/029-competitive-leaderboard/plan.md) (required), [spec.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/029-competitive-leaderboard/spec.md) (required for user stories), [research.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/029-competitive-leaderboard/research.md), [data-model.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/029-competitive-leaderboard/data-model.md), [contracts/competitive-leaderboard-api.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/029-competitive-leaderboard/contracts/competitive-leaderboard-api.md)

**Tests**: Tests are REQUIRED. Each user story includes integration tests, and contract tests are required because the leaderboard API contract is part of the design.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`[US1]`, `[US2]`, `[US3]`)
- Every task includes an exact file path

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the leaderboard feature structure described by the plan.

- [ ] T001 Create leaderboard feature directories in `backend/src/api/leaderboards`, `backend/src/services/leaderboards`, `backend/src/repositories/leaderboards`, `backend/src/policies/leaderboards`, `frontend/src/components/leaderboard`, `frontend/src/pages`, `frontend/src/services`, `frontend/src/state`, `tests/contract/leaderboards`, and `tests/integration/leaderboards`
- [ ] T002 [P] Add leaderboard feature barrel or route registration scaffold in `backend/src/api/index.ts` and `backend/src/api/leaderboards/index.ts`
- [ ] T003 [P] Add leaderboard feature page-route scaffold in `frontend/src/pages/CompetitiveLeaderboardPage.tsx`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build the shared backend and frontend foundations that every story depends on.

**⚠️ CRITICAL**: No user story work should begin until this phase is complete.

- [ ] T004 Define shared leaderboard request and response types in `backend/src/models/leaderboards/competitiveLeaderboard.ts`
- [ ] T005 [P] Implement leaderboard qualifier and ranking-policy helper utilities in `backend/src/policies/leaderboards/competitiveLeaderboardPolicy.ts`
- [ ] T006 [P] Implement SQLite leaderboard read repository interface for views, entries, and own-rank context in `backend/src/repositories/leaderboards/competitiveLeaderboardRepository.ts`
- [ ] T007 Implement leaderboard service skeleton with stale-result suppression and retry-state hooks in `backend/src/services/leaderboards/competitiveLeaderboardService.ts`
- [ ] T008 [P] Implement frontend API client for `/api/leaderboards/competitive` in `frontend/src/services/competitiveLeaderboardApi.ts`
- [ ] T009 [P] Implement shared leaderboard page state container for active view, retry state, and own-rank context in `frontend/src/state/competitiveLeaderboardState.ts`
- [ ] T010 Define feature traceability comments mapping UC-29, SC-29, and AT-29 to the implementation entry points in `backend/src/api/leaderboards/competitiveLeaderboardController.ts` and `frontend/src/pages/CompetitiveLeaderboardPage.tsx`

**Checkpoint**: Foundation ready. User story implementation can now begin.

---

## Phase 3: User Story 1 - Compare Top Competitive Standings (Priority: P1) 🎯 MVP

**Goal**: Let a player open a populated competitive leaderboard and switch among populated views while seeing ordered rows with the required summary fields.

**Independent Test**: Open a populated leaderboard, verify ordered rows show rank/player/ELO/win-loss, then switch to another populated view and confirm the newest selection becomes the current result.

### Tests for User Story 1 (REQUIRED) ⚠️

- [ ] T011 [P] [US1] Add contract test for populated leaderboard retrieval and qualifier handling in `tests/contract/leaderboards/competitiveLeaderboard.contract.test.ts`
- [ ] T012 [P] [US1] Add integration test for populated leaderboard load and populated view switching in `tests/integration/leaderboards/competitiveLeaderboardView.integration.test.ts`

### Implementation for User Story 1

- [ ] T013 [P] [US1] Implement populated leaderboard repository queries for global, regional, and seasonal views in `backend/src/repositories/leaderboards/competitiveLeaderboardRepository.ts`
- [ ] T014 [US1] Implement populated leaderboard retrieval, qualifier validation, and stable ordering logic in `backend/src/services/leaderboards/competitiveLeaderboardService.ts`
- [ ] T015 [US1] Implement the `GET /api/leaderboards/competitive` controller path for populated responses in `backend/src/api/leaderboards/competitiveLeaderboardController.ts`
- [ ] T016 [P] [US1] Build the leaderboard row component with rank, player name, ELO, and win-loss display in `frontend/src/components/leaderboard/LeaderboardEntryRow/LeaderboardEntryRow.tsx`
- [ ] T017 [P] [US1] Build leaderboard filter tabs for global, regional, and seasonal view selection in `frontend/src/components/leaderboard/LeaderboardFilterTabs/LeaderboardFilterTabs.tsx`
- [ ] T018 [US1] Build the populated leaderboard container and page integration in `frontend/src/components/leaderboard/CompetitiveLeaderboard/CompetitiveLeaderboard.tsx` and `frontend/src/pages/CompetitiveLeaderboardPage.tsx`
- [ ] T019 [P] [US1] Add Storybook stories for populated leaderboard rows and filter tabs in `frontend/src/components/leaderboard/LeaderboardEntryRow/LeaderboardEntryRow.stories.tsx` and `frontend/src/components/leaderboard/LeaderboardFilterTabs/LeaderboardFilterTabs.stories.tsx`
- [ ] T020 [P] [US1] Add component tests for populated row rendering and active-view switching in `frontend/src/components/leaderboard/LeaderboardEntryRow/LeaderboardEntryRow.test.tsx` and `frontend/src/components/leaderboard/LeaderboardFilterTabs/LeaderboardFilterTabs.test.tsx`

**Checkpoint**: User Story 1 should now be functional and independently testable as the MVP.

---

## Phase 4: User Story 2 - See My Own Standing In Context (Priority: P2)

**Goal**: Show signed-in players the correct own-rank context while keeping guest or unsigned viewers on the public leaderboard path only.

**Independent Test**: Load the leaderboard as a signed-in player with a visible row, then as a signed-in player outside the visible window or unranked, and finally as a guest to confirm personalization is correctly gated.

### Tests for User Story 2 (REQUIRED) ⚠️

- [ ] T021 [P] [US2] Add contract test for own-rank context and signed-in gating semantics in `tests/contract/leaderboards/competitiveLeaderboardOwnRank.contract.test.ts`
- [ ] T022 [P] [US2] Add integration test for highlighted-row, separate-rank, unranked, and guest-view cases in `tests/integration/leaderboards/competitiveLeaderboardOwnRank.integration.test.ts`
- [ ] T023 [US2] Add contract and integration coverage for `admin` read-only parity with the player-facing leaderboard surface in `tests/contract/leaderboards/competitiveLeaderboardOwnRank.contract.test.ts` and `tests/integration/leaderboards/competitiveLeaderboardOwnRank.integration.test.ts`

### Implementation for User Story 2

- [ ] T024 [P] [US2] Extend repository reads for requesting-player rank lookup and unranked detection in `backend/src/repositories/leaderboards/competitiveLeaderboardRepository.ts`
- [ ] T025 [US2] Implement own-rank context mapping, signed-in identity gating, and `admin` read-only parity rules in `backend/src/services/leaderboards/competitiveLeaderboardService.ts`
- [ ] T026 [US2] Extend the leaderboard controller response schema to return `ownRankContext` only when allowed and to keep `admin` output aligned to the same player-facing fields in `backend/src/api/leaderboards/competitiveLeaderboardController.ts`
- [ ] T027 [P] [US2] Build the own-rank summary component for separate-rank and unranked states in `frontend/src/components/leaderboard/OwnRankSummary/OwnRankSummary.tsx`
- [ ] T028 [US2] Integrate highlighted-row and own-rank summary behavior into `frontend/src/components/leaderboard/CompetitiveLeaderboard/CompetitiveLeaderboard.tsx`
- [ ] T029 [P] [US2] Add Storybook stories and component tests for own-rank states in `frontend/src/components/leaderboard/OwnRankSummary/OwnRankSummary.stories.tsx` and `frontend/src/components/leaderboard/OwnRankSummary/OwnRankSummary.test.tsx`

**Checkpoint**: User Stories 1 and 2 should both work independently, and signed-in personalization should be correctly scoped.

---

## Phase 5: User Story 3 - Recover From Empty Or Failed Leaderboard Views (Priority: P3)

**Goal**: Handle temporary failures, retries, stale-result suppression, and empty filters without losing access to the leaderboard feature.

**Independent Test**: Trigger temporary retrieval failure and empty-filter flows, confirm automatic plus manual retry behavior, confirm stale responses are suppressed, and verify fallback access remains on the same screen.

### Tests for User Story 3 (REQUIRED) ⚠️

- [ ] T030 [P] [US3] Add contract test for empty responses, temporary failure responses, retry timing, and state message keys in `tests/contract/leaderboards/competitiveLeaderboardRecovery.contract.test.ts`
- [ ] T031 [P] [US3] Add integration test for empty-state recovery, temporary failure recovery, and overlapping-request suppression in `tests/integration/leaderboards/competitiveLeaderboardRecovery.integration.test.ts`

### Implementation for User Story 3

- [ ] T032 [P] [US3] Implement retry scheduling, stale-result suppression, and operational-event recording in `backend/src/services/leaderboards/competitiveLeaderboardService.ts`
- [ ] T033 [US3] Implement empty and temporary-unavailable response handling while preserving read-only public leaderboard semantics in `backend/src/api/leaderboards/competitiveLeaderboardController.ts`
- [ ] T034 [P] [US3] Build temporary-error and empty-state UI components with canonical state-key handling in `frontend/src/components/leaderboard/LeaderboardStatusNotice/LeaderboardStatusNotice.tsx`
- [ ] T035 [US3] Integrate automatic retry, manual retry, and stale-result suppression into `frontend/src/state/competitiveLeaderboardState.ts`
- [ ] T036 [US3] Wire empty-state fallback navigation and temporary-error retry flows into `frontend/src/components/leaderboard/CompetitiveLeaderboard/CompetitiveLeaderboard.tsx`
- [ ] T037 [P] [US3] Add Storybook stories and component tests for empty and temporary-unavailable states in `frontend/src/components/leaderboard/LeaderboardStatusNotice/LeaderboardStatusNotice.stories.tsx` and `frontend/src/components/leaderboard/LeaderboardStatusNotice/LeaderboardStatusNotice.test.tsx`

**Checkpoint**: All user stories should now be independently functional and reviewable.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Finalize cross-story quality, documentation, and validation.

- [ ] T038 [P] Add backend integration for operational logging and secret-safe diagnostics in `backend/src/services/leaderboards/competitiveLeaderboardService.ts` and `backend/src/models/leaderboards/competitiveLeaderboard.ts`
- [ ] T039 [P] Add accessibility and localization-safe message key coverage to the leaderboard page tests in `frontend/src/components/leaderboard/CompetitiveLeaderboard/CompetitiveLeaderboard.test.tsx`
- [ ] T040 Add source-file purpose comments and function-level documentation for the changed leaderboard backend and frontend files in `backend/src/api/leaderboards/competitiveLeaderboardController.ts`, `backend/src/services/leaderboards/competitiveLeaderboardService.ts`, `frontend/src/components/leaderboard/CompetitiveLeaderboard/CompetitiveLeaderboard.tsx`, `frontend/src/components/leaderboard/LeaderboardEntryRow/LeaderboardEntryRow.tsx`, `frontend/src/components/leaderboard/LeaderboardFilterTabs/LeaderboardFilterTabs.tsx`, `frontend/src/components/leaderboard/OwnRankSummary/OwnRankSummary.tsx`, and `frontend/src/components/leaderboard/LeaderboardStatusNotice/LeaderboardStatusNotice.tsx`
- [ ] T041 Update feature documentation references and implementation notes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/029-competitive-leaderboard/quickstart.md` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/029-competitive-leaderboard/plan.md`
- [ ] T042 Run the full UC-29 validation flow from `npm test`, `npm run lint`, and the quickstart scenarios documented in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/029-competitive-leaderboard/quickstart.md`

---

## Phase 7: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [ ] T043 Implement explicit session/auth/RBAC enforcement for feature endpoints, subscriptions, and read paths in `backend/src/api/` and `backend/src/middleware/`
- [ ] T044 [P] Add contract/integration coverage for unauthorized and forbidden access paths in `backend/tests/contract/` and `backend/tests/integration/`
- [ ] T045 [P] Add CI workflow coverage for this feature's required build, lint, contract, and integration checks on `push` and `pull_request` in `.github/workflows/ci.yml`

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies; can start immediately.
- **Foundational (Phase 2)**: Depends on Setup completion; blocks all user stories.
- **User Stories (Phase 3+)**: Depend on Foundational completion.
- **Polish (Phase 6)**: Depends on the desired user stories being complete.

### User Story Dependencies

- **User Story 1 (P1)**: Starts after Foundational; no dependency on later stories; this is the MVP.
- **User Story 2 (P2)**: Starts after Foundational and builds on US1 leaderboard rendering, but remains independently testable through signed-in and guest scenarios.
- **User Story 3 (P3)**: Starts after Foundational and builds on the shared leaderboard service/state foundation plus US1 rendering surface, but remains independently testable through failure and empty-state flows.

### Within Each User Story

- Contract and integration tests are written before implementation and must fail first.
- Repository or model work precedes service work.
- Service work precedes controller or page wiring.
- UI components precede final page/state integration.
- When a follow-up task extends the same test or source file created earlier in the story, it must run after the earlier file-owning task even if the phase contains other parallel work.

## Parallel Opportunities

- Phase 1 tasks marked `[P]` can run in parallel.
- In Phase 2, repository, policy, frontend API, and frontend state work can run in parallel after the shared model skeleton exists.
- Within each user story, contract tests and integration tests can run in parallel.
- UI component tasks for the same story can run in parallel when they touch separate files.
- In Phase 6, `T038` and `T039` can run in parallel, while `T040` follows completion of the touched implementation files, `T041` follows the documentation updates it records, and `T042` runs last.

## Parallel Example: User Story 1

```bash
# Launch US1 tests together
Task: "T011 [US1] Add contract test for populated leaderboard retrieval and qualifier handling in tests/contract/leaderboards/competitiveLeaderboard.contract.test.ts"
Task: "T012 [US1] Add integration test for populated leaderboard load and populated view switching in tests/integration/leaderboards/competitiveLeaderboardView.integration.test.ts"

# Launch US1 UI tasks together
Task: "T016 [US1] Build the leaderboard row component in frontend/src/components/leaderboard/LeaderboardEntryRow/LeaderboardEntryRow.tsx"
Task: "T017 [US1] Build leaderboard filter tabs in frontend/src/components/leaderboard/LeaderboardFilterTabs/LeaderboardFilterTabs.tsx"
```

## Parallel Example: User Story 2

```bash
# Launch US2 tests together
Task: "T021 [US2] Add contract test for own-rank context and signed-in gating semantics in tests/contract/leaderboards/competitiveLeaderboardOwnRank.contract.test.ts"
Task: "T022 [US2] Add integration test for highlighted-row, separate-rank, unranked, and guest-view cases in tests/integration/leaderboards/competitiveLeaderboardOwnRank.integration.test.ts"

# Launch US2 UI tasks together
Task: "T027 [US2] Build the own-rank summary component in frontend/src/components/leaderboard/OwnRankSummary/OwnRankSummary.tsx"
Task: "T029 [US2] Add Storybook stories and component tests for own-rank states in frontend/src/components/leaderboard/OwnRankSummary/OwnRankSummary.stories.tsx and frontend/src/components/leaderboard/OwnRankSummary/OwnRankSummary.test.tsx"
```

## Parallel Example: User Story 3

```bash
# Launch US3 tests together
Task: "T030 [US3] Add contract test for empty responses, temporary failure responses, retry timing, and state message keys in tests/contract/leaderboards/competitiveLeaderboardRecovery.contract.test.ts"
Task: "T031 [US3] Add integration test for empty-state recovery, temporary failure recovery, and overlapping-request suppression in tests/integration/leaderboards/competitiveLeaderboardRecovery.integration.test.ts"

# Launch US3 recovery UI tasks together
Task: "T034 [US3] Build temporary-error and empty-state UI components in frontend/src/components/leaderboard/LeaderboardStatusNotice/LeaderboardStatusNotice.tsx"
Task: "T037 [US3] Add Storybook stories and component tests for empty and temporary-unavailable states in frontend/src/components/leaderboard/LeaderboardStatusNotice/LeaderboardStatusNotice.stories.tsx and frontend/src/components/leaderboard/LeaderboardStatusNotice/LeaderboardStatusNotice.test.tsx"
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational.
3. Complete Phase 3: User Story 1.
4. Stop and validate the populated leaderboard and populated view switching flows.

### Incremental Delivery

1. Finish Setup and Foundational phases.
2. Deliver User Story 1 as the MVP leaderboard view.
3. Add User Story 2 for signed-in own-rank context without changing guest visibility.
4. Add User Story 3 for empty-state and failure recovery.
5. Finish with Polish tasks and full quickstart validation.

### Parallel Team Strategy

1. One developer handles backend repository/service/controller work.
2. One developer handles frontend leaderboard components and page/state wiring.
3. One developer handles contract/integration tests and Storybook coverage.
4. Rejoin at each story checkpoint for independent validation.

## Notes

- All tasks follow the required checklist format with checkbox, ID, optional `[P]`, required story label for story phases, and exact file paths.
- MVP scope is User Story 1.
- User Stories 2 and 3 remain independently testable increments after the foundational phase.

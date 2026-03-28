# Tasks: Select Powerups Before a Match (UC-12)

**Input**: Design documents from `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/012-select-prematch-powerups/`
**Prerequisites**: [plan.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/012-select-prematch-powerups/plan.md) (required), [spec.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/012-select-prematch-powerups/spec.md) (required for user stories), [research.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/012-select-prematch-powerups/research.md), [data-model.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/012-select-prematch-powerups/data-model.md), [contracts/prematch-powerup-loadout-api.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/012-select-prematch-powerups/contracts/prematch-powerup-loadout-api.md), [quickstart.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/012-select-prematch-powerups/quickstart.md)

**Tests**: Tests are REQUIRED. Each user story includes contract tests, backend integration tests, and frontend component/integration coverage because the spec and constitution require integration coverage per story and contract coverage for interface changes.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`US1`, `US2`, `US3`)
- Include exact file paths in descriptions

## Path Conventions

- **Web app**: `backend/src/`, `backend/tests/`, `frontend/src/`, `frontend/tests/`
- **Frontend components**: per-component subfolders that include component code, tests, and Storybook files
- **Backend structure**: API/controller entry points, services, and model/data-access files remain separate to preserve MVC boundaries

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the feature-specific folder layout and shared test utilities described in the plan

- [X] T001 Create backend UC-12 folders `backend/src/api/prematch/`, `backend/src/services/matchSetup/`, `backend/src/models/matchSetup/`, `backend/tests/contract/`, `backend/tests/integration/`, and `backend/tests/fixtures/`
- [X] T002 [P] Create frontend UC-12 folders `frontend/src/components/lobby/PowerupLoadoutPicker/`, `frontend/src/components/lobby/PowerupOptionCard/`, `frontend/src/components/lobby/LoadoutSaveStatusBanner/`, `frontend/src/services/`, and `frontend/tests/`
- [X] T003 Create shared test fixture helpers in `backend/tests/fixtures/prematchPowerupLoadoutFixtures.js` and `frontend/tests/prematchPowerupLoadoutMocks.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Define the shared domain, access control, route shells, and client shells that every user story depends on

**⚠️ CRITICAL**: No user story work should start until this phase is complete

- [X] T004 Implement role-aware participant-ownership guard middleware for `guest_user`, `registered_user`, and no-override `admin` access in `backend/src/api/prematch/requireMatchParticipant.js`
- [X] T005 [P] Create shared match-setup entities in `backend/src/models/matchSetup/upcomingMatchSetupSession.js`, `backend/src/models/matchSetup/powerupCatalogOption.js`, and `backend/src/models/matchSetup/matchPowerupLoadout.js`
- [X] T006 [P] Create shared validation and outcome entities in `backend/src/models/matchSetup/loadoutValidationResult.js`, `backend/src/models/matchSetup/loadoutSaveAttempt.js`, and `backend/src/models/matchSetup/matchStartLoadoutRecord.js`
- [X] T007 [P] Scaffold pre-match API/controller entry points in `backend/src/api/prematch/powerupLoadoutController.js` and `backend/src/api/prematch/powerupLoadoutRoutes.js`
- [X] T008 [P] Scaffold shared frontend client types and request helpers in `frontend/src/services/prematchPowerupLoadoutTypes.ts` and `frontend/src/services/prematchPowerupLoadoutService.ts`
- [X] T009 Implement the shared orchestration shell for loadout retrieval and mutation in `backend/src/services/matchSetup/prematchPowerupLoadoutService.js`

**Checkpoint**: Foundation ready. User story work can proceed.

---

## Phase 3: User Story 1 - Save a Valid Pre-Match Loadout (Priority: P1) 🎯 MVP

**Goal**: Let the match participant view current powerup options, confirm a valid or intentionally empty loadout, replace it while the setup window is open, and start the match with the authoritative saved choice.

**Independent Test**: Open pre-match powerup selection, save a valid loadout, save an intentional empty loadout, replace a previously confirmed loadout, and verify the latest confirmed loadout is applied at match start.

### Tests for User Story 1 (REQUIRED) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T010 [P] [US1] Add contract coverage for GET selection state and PUT valid/empty/replacement save flows, including participant-only and inactive-session denial paths, in `backend/tests/contract/prematchPowerupLoadout.us1.contract.test.js`
- [X] T011 [P] [US1] Add backend integration coverage for valid save, intentional empty save, replacement save, match-start assignment, and guest/registered self-access versus admin/non-participant/inactive-session denial in `backend/tests/integration/prematchPowerupLoadout.us1.integration.test.js`
- [X] T012 [P] [US1] Add frontend interaction coverage for state display, selection, and successful save in `frontend/src/components/lobby/PowerupLoadoutPicker/PowerupLoadoutPicker.test.tsx`

### Implementation for User Story 1

- [X] T013 [US1] Implement selection-state retrieval and confirmed-loadout save behavior in `backend/src/services/matchSetup/prematchPowerupLoadoutService.js`
- [X] T014 [US1] Implement GET and PUT happy-path controller wiring in `backend/src/api/prematch/powerupLoadoutController.js` and `backend/src/api/prematch/powerupLoadoutRoutes.js`
- [X] T015 [P] [US1] Implement available and mode-ineligible option rendering in `frontend/src/components/lobby/PowerupOptionCard/PowerupOptionCard.tsx`, `frontend/src/components/lobby/PowerupOptionCard/PowerupOptionCard.test.tsx`, and `frontend/src/components/lobby/PowerupOptionCard/PowerupOptionCard.stories.tsx`
- [X] T016 [P] [US1] Implement the selection, empty-confirmation, and replacement flow UI in `frontend/src/components/lobby/PowerupLoadoutPicker/PowerupLoadoutPicker.tsx` and `frontend/src/components/lobby/PowerupLoadoutPicker/PowerupLoadoutPicker.stories.tsx`
- [X] T017 [P] [US1] Implement authoritative match-start outcome recording in `backend/src/services/matchSetup/matchStartLoadoutAssignmentService.js`
- [X] T018 [US1] Connect frontend save calls and success-state messaging in `frontend/src/services/prematchPowerupLoadoutService.ts`, `frontend/src/components/lobby/LoadoutSaveStatusBanner/LoadoutSaveStatusBanner.tsx`, `frontend/src/components/lobby/LoadoutSaveStatusBanner/LoadoutSaveStatusBanner.test.tsx`, and `frontend/src/components/lobby/LoadoutSaveStatusBanner/LoadoutSaveStatusBanner.stories.tsx`

**Checkpoint**: User Story 1 should be fully functional and independently testable.

---

## Phase 4: User Story 2 - Correct Invalid Loadout Choices Before Match Start (Priority: P2)

**Goal**: Reject over-limit and mode-ineligible selections with clear correction guidance, including confirmation-time invalidation when eligibility changes after initial display.

**Independent Test**: Attempt over-selection, attempt to confirm a mode-ineligible powerup, change eligibility after initial display, then revise and save a valid loadout successfully.

### Tests for User Story 2 (REQUIRED) ⚠️

- [X] T019 [P] [US2] Add contract coverage for over-limit, mode-ineligible, and selection-data-unavailable responses in `backend/tests/contract/prematchPowerupLoadout.us2.contract.test.js`
- [X] T020 [P] [US2] Add backend integration coverage for over-limit correction and confirmation-time eligibility change handling in `backend/tests/integration/prematchPowerupLoadout.us2.integration.test.js`
- [X] T021 [P] [US2] Extend frontend warning and correction coverage in `frontend/src/components/lobby/PowerupLoadoutPicker/PowerupLoadoutPicker.test.tsx`

### Implementation for User Story 2

- [X] T022 [US2] Implement over-limit, mode-ineligible, and selection-data-unavailable validation rules in `backend/src/services/matchSetup/prematchPowerupLoadoutValidationService.js`
- [X] T023 [US2] Wire invalid-loadout and selection-data-unavailable responses into `backend/src/services/matchSetup/prematchPowerupLoadoutService.js` and `backend/src/api/prematch/powerupLoadoutController.js`
- [X] T024 [P] [US2] Update invalid-option explanation and disabled-selection behavior in `frontend/src/components/lobby/PowerupOptionCard/PowerupOptionCard.tsx` and `frontend/src/components/lobby/PowerupOptionCard/PowerupOptionCard.stories.tsx`
- [X] T025 [P] [US2] Update warning, correction, and validation-message flows in `frontend/src/components/lobby/PowerupLoadoutPicker/PowerupLoadoutPicker.tsx` and `frontend/src/components/lobby/LoadoutSaveStatusBanner/LoadoutSaveStatusBanner.tsx`

**Checkpoint**: User Stories 1 and 2 should both work independently.

---

## Phase 5: User Story 3 - Recover From Temporary Save Failure (Priority: P3)

**Goal**: Handle transient save failure with one automatic retry, manual retry for unchanged or edited candidates, prior-loadout retention, and deterministic setup-window-lock outcomes.

**Independent Test**: Simulate first-attempt save failure, verify one automatic retry, retry manually with and without edits, preserve a prior confirmed loadout on failed replacement, and confirm lock-boundary behavior when the setup window closes mid-save.

### Tests for User Story 3 (REQUIRED) ⚠️

- [X] T026 [P] [US3] Add contract coverage for manual-retry-required and setup-window-locked responses in `backend/tests/contract/prematchPowerupLoadout.us3.contract.test.js`
- [X] T027 [P] [US3] Add backend integration coverage for automatic retry, manual retry, prior-loadout retention, and locked-window outcomes in `backend/tests/integration/prematchPowerupLoadout.us3.integration.test.js`
- [X] T028 [P] [US3] Extend failure and retry UI coverage in `frontend/src/components/lobby/LoadoutSaveStatusBanner/LoadoutSaveStatusBanner.test.tsx`

### Implementation for User Story 3

- [X] T029 [US3] Implement transient save recovery and retry-source tracking in `backend/src/services/matchSetup/prematchPowerupSaveRecoveryService.js`
- [X] T030 [US3] Wire retry, retained-loadout, and lock-boundary result handling into `backend/src/services/matchSetup/prematchPowerupLoadoutService.js`, `backend/src/services/matchSetup/matchStartLoadoutAssignmentService.js`, and `backend/src/api/prematch/powerupLoadoutController.js`
- [X] T031 [P] [US3] Implement automatic-retry, manual-retry, and lock-state messaging in `frontend/src/components/lobby/LoadoutSaveStatusBanner/LoadoutSaveStatusBanner.tsx` and `frontend/src/components/lobby/LoadoutSaveStatusBanner/LoadoutSaveStatusBanner.stories.tsx`
- [X] T032 [US3] Update retry submission, edited-retry handling, and lock-boundary disablement in `frontend/src/components/lobby/PowerupLoadoutPicker/PowerupLoadoutPicker.tsx` and `frontend/src/services/prematchPowerupLoadoutService.ts`

**Checkpoint**: All user stories should now be independently functional.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final cross-story quality work that touches multiple user stories

- [X] T033 [P] Refresh Storybook coverage for available, invalid, retry, and locked states in `frontend/src/components/lobby/PowerupOptionCard/PowerupOptionCard.stories.tsx`, `frontend/src/components/lobby/PowerupLoadoutPicker/PowerupLoadoutPicker.stories.tsx`, and `frontend/src/components/lobby/LoadoutSaveStatusBanner/LoadoutSaveStatusBanner.stories.tsx`
- [X] T034 [P] Add cross-story accessibility regression coverage for keyboard-only and text-only feedback in `frontend/src/components/lobby/PowerupLoadoutPicker/PowerupLoadoutPicker.test.tsx` and `frontend/src/components/lobby/LoadoutSaveStatusBanner/LoadoutSaveStatusBanner.test.tsx`
- [X] T035 Run the UC-12 validation scenarios from `specs/012-select-prematch-powerups/quickstart.md` and record implementation follow-up notes in `specs/012-select-prematch-powerups/quickstart.md`
- [X] T036 [P] Add save-confirmation latency evidence coverage for the 2-second target in `backend/tests/integration/prematchPowerupLoadout.performance.integration.test.js`
- [X] T037 Add moderated usability review steps and evidence capture for guest and signed-in players across lobby and matchmaking entry points in `specs/012-select-prematch-powerups/quickstart.md`
- [X] T038 Update player-facing guidance and team documentation for selection limits, selection-data-unavailable behavior, setup-window locking, replacement behavior, and save-failure outcomes in `frontend/src/components/lobby/PowerupLoadoutPicker/PowerupLoadoutPicker.stories.tsx`, `frontend/src/components/lobby/LoadoutSaveStatusBanner/LoadoutSaveStatusBanner.stories.tsx`, and `specs/012-select-prematch-powerups/quickstart.md`

---

## Phase 7: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [X] T039 [P] Add CI workflow coverage for this feature's required build, lint, contract, and integration checks on `push` and `pull_request` in `.github/workflows/ci.yml`
- [X] T040 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies; start immediately
- **Foundational (Phase 2)**: Depends on Setup; blocks all user stories
- **User Story 1 (Phase 3)**: Depends on Foundational only; this is the MVP
- **User Story 2 (Phase 4)**: Depends on Foundational; behaviorally independent of US1, but this task breakdown schedules it after US1 because the current implementation plan reuses the same controller and picker surfaces
- **User Story 3 (Phase 5)**: Depends on Foundational; behaviorally independent of US1, but this task breakdown schedules it after US1 because the current implementation plan reuses the same service and banner surfaces
- **Polish (Phase 6)**: Depends on all desired user stories being complete

### User Story Dependencies

- **US1 (P1)**: No user-story dependency after Foundational; recommended first delivery slice
- **US2 (P2)**: Independent validation/correction behavior after Foundational; in this task list it follows US1 because both stories currently land on the same selection surface files
- **US3 (P3)**: Independent save-recovery behavior after Foundational; in this task list it follows US1 because both stories currently land on the same save surface files

### Within Each User Story

- Contract, backend integration, and frontend tests MUST be written and fail before implementation
- Domain rules before controller wiring
- Backend behavior before frontend integration
- Core story behavior before cross-story polish

---

## Parallel Example: User Story 1

```bash
# Launch US1 tests together
Task: "Add contract coverage for GET selection state and PUT valid/empty/replacement save flows, including participant-only and inactive-session denial paths, in backend/tests/contract/prematchPowerupLoadout.us1.contract.test.js"
Task: "Add backend integration coverage for valid save, intentional empty save, replacement save, match-start assignment, and guest/registered self-access versus admin/non-participant/inactive-session denial in backend/tests/integration/prematchPowerupLoadout.us1.integration.test.js"
Task: "Add frontend interaction coverage for state display, selection, and successful save in frontend/src/components/lobby/PowerupLoadoutPicker/PowerupLoadoutPicker.test.tsx"

# Launch US1 UI tasks together
Task: "Implement available and mode-ineligible option rendering in frontend/src/components/lobby/PowerupOptionCard/PowerupOptionCard.tsx, frontend/src/components/lobby/PowerupOptionCard/PowerupOptionCard.test.tsx, and frontend/src/components/lobby/PowerupOptionCard/PowerupOptionCard.stories.tsx"
Task: "Implement the selection, empty-confirmation, and replacement flow UI in frontend/src/components/lobby/PowerupLoadoutPicker/PowerupLoadoutPicker.tsx and frontend/src/components/lobby/PowerupLoadoutPicker/PowerupLoadoutPicker.stories.tsx"
```

---

## Parallel Example: User Story 2

```bash
# Launch US2 tests together
Task: "Add contract coverage for over-limit, mode-ineligible, and selection-data-unavailable responses in backend/tests/contract/prematchPowerupLoadout.us2.contract.test.js"
Task: "Add backend integration coverage for over-limit correction and confirmation-time eligibility change handling in backend/tests/integration/prematchPowerupLoadout.us2.integration.test.js"
Task: "Extend frontend warning and correction coverage in frontend/src/components/lobby/PowerupLoadoutPicker/PowerupLoadoutPicker.test.tsx"

# Launch US2 UI tasks together
Task: "Update invalid-option explanation and disabled-selection behavior in frontend/src/components/lobby/PowerupOptionCard/PowerupOptionCard.tsx and frontend/src/components/lobby/PowerupOptionCard/PowerupOptionCard.stories.tsx"
Task: "Update warning, correction, and validation-message flows in frontend/src/components/lobby/PowerupLoadoutPicker/PowerupLoadoutPicker.tsx and frontend/src/components/lobby/LoadoutSaveStatusBanner/LoadoutSaveStatusBanner.tsx"
```

---

## Parallel Example: User Story 3

```bash
# Launch US3 tests together
Task: "Add contract coverage for manual-retry-required and setup-window-locked responses in backend/tests/contract/prematchPowerupLoadout.us3.contract.test.js"
Task: "Add backend integration coverage for automatic retry, manual retry, prior-loadout retention, and locked-window outcomes in backend/tests/integration/prematchPowerupLoadout.us3.integration.test.js"
Task: "Extend failure and retry UI coverage in frontend/src/components/lobby/LoadoutSaveStatusBanner/LoadoutSaveStatusBanner.test.tsx"

# Launch US3 backend/frontend tasks together after retry service behavior is settled
Task: "Implement automatic-retry, manual-retry, and lock-state messaging in frontend/src/components/lobby/LoadoutSaveStatusBanner/LoadoutSaveStatusBanner.tsx and frontend/src/components/lobby/LoadoutSaveStatusBanner/LoadoutSaveStatusBanner.stories.tsx"
Task: "Implement transient save recovery and retry-source tracking in backend/src/services/matchSetup/prematchPowerupSaveRecoveryService.js"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1
4. Validate valid-save, empty-save, replacement, and match-start assignment behavior
5. Demo the MVP before taking on invalid-flow and retry-flow work

### Incremental Delivery

1. Finish Setup + Foundational once
2. Deliver **US1** for the initial playable pre-match loadout flow
3. Add **US2** to harden validation and correction behavior
4. Add **US3** to harden resilience and lock-boundary behavior
5. Finish with cross-story accessibility, Storybook, and quickstart validation

### Parallel Team Strategy

With multiple developers:

1. Complete Setup + Foundational together
2. After Foundational:
   - Developer A: US1 backend services/controller
   - Developer B: US1 frontend components/service
3. After US1 stabilizes:
   - Developer A: US2 validation backend
   - Developer B: US2 invalid-state UI
   - Developer C: US3 retry and lock-boundary backend/frontend

---

## Notes

- [P] tasks touch different files and can be worked in parallel
- `[US1]`, `[US2]`, and `[US3]` map directly to the user stories in `spec.md`
- Contract and integration tests are included because the spec and constitution require them for this feature
- US1 is the suggested MVP scope
- Storybook tasks are included because the plan and constitution require per-component story files for frontend components
- Performance, usability, and player-guidance documentation tasks are included because the spec defines explicit acceptance evidence for those outcomes
- Stop after each phase checkpoint and validate the story independently before moving on

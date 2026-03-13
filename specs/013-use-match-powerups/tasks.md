# Tasks: Use Powerups During a Match (UC-13)

**Input**: Design documents from `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/013-use-match-powerups/`
**Prerequisites**: [plan.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/013-use-match-powerups/plan.md) (required), [spec.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/013-use-match-powerups/spec.md) (required for user stories), [research.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/013-use-match-powerups/research.md), [data-model.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/013-use-match-powerups/data-model.md), [in-match-powerup-activation-api.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/013-use-match-powerups/contracts/in-match-powerup-activation-api.md), [quickstart.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/013-use-match-powerups/quickstart.md)

**Tests**: Tests are REQUIRED. Each user story includes contract tests, backend integration tests, and frontend component or state coverage because UC-13 changes API/WebSocket behavior and the constitution requires story-level integration validation.

**Organization**: Tasks are grouped by user story to keep each story independently implementable and testable.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on incomplete tasks)
- **[Story]**: Which user story this task belongs to (`[US1]`, `[US2]`, `[US3]`)
- Every task includes exact file paths

## Path Conventions

- **Web app**: `backend/src/`, `backend/tests/`, `frontend/src/`, `frontend/tests/`
- **Frontend components**: per-component subfolders with component code, tests, and Storybook files
- **Backend structure**: API/controller, service/business logic, and model/state files remain separate to preserve MVC boundaries

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the feature-specific folder layout and shared scaffolding required by the implementation plan.

- [ ] T001 Create UC-13 backend folders `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/tests/contract/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/tests/integration/`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/tests/fixtures/`
- [ ] T002 [P] Create UC-13 frontend folders `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/MatchPowerupTray/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupTargetPicker/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupActivationBanner/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/tests/`
- [ ] T003 Create shared UC-13 test and traceability scaffolding in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/tests/fixtures/matchPowerupFixtures.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/tests/matchPowerupMocks.ts`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/013-use-match-powerups/traceability.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build the shared access-control, state, and transport primitives that block all user stories.

**⚠️ CRITICAL**: No user story work should begin until this phase is complete.

- [ ] T004 Implement participant-scoped access guard for `guest_user` and `registered_user` with no gameplay override for `admin` in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/requireMatchParticipant.js`
- [ ] T005 [P] Create shared activation request and availability models in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/matchPowerupActivationRequest.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/inMatchPowerupAvailability.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/powerupActivationOutcome.js`
- [ ] T006 [P] Create shared timing, targeting, state-change, and sync-retention models in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/powerupTimingWindow.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/powerupTargetEvaluation.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/authoritativePowerupStateChange.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/powerupSyncRetention.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/participantRealtimeState.js`
- [ ] T007 [P] Scaffold route and controller shells for list, activate, and resync operations in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/matchPowerupController.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/matchPowerupRoutes.js`
- [ ] T008 [P] Scaffold shared frontend request, type, and store shells in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchPowerupTypes.ts`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchPowerupService.ts`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupStore.ts`
- [ ] T009 Implement the shared activation orchestration shell in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/matchPowerupActivationService.js`
- [ ] T010 Implement authoritative conflict and state-version primitives in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupConflictPolicy.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupStateVersionService.js`

**Checkpoint**: Foundation complete. User story work can proceed.

---

## Phase 3: User Story 1 - Activate an Eligible Powerup (Priority: P1) 🎯 MVP

**Goal**: Let a match participant activate an eligible in-match powerup, apply one authoritative state change, and show affected players the updated state without refresh.

**Independent Test**: Start an active match with a usable targeted and untargeted powerup, activate one during the allowed window, and verify one authoritative state-version advance plus live updates to affected connected participants.

### Tests for User Story 1 (REQUIRED) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T011 [P] [US1] Add contract coverage for `GET /api/matches/{matchId}/powerups` and accepted `POST /api/matches/{matchId}/powerups/activations` flows in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/tests/contract/matchPowerups.us1.contract.test.js`
- [ ] T012 [P] [US1] Add backend integration coverage for valid activation, single state-version advance, and affected-participant live update delivery in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/tests/integration/matchPowerups.us1.integration.test.js`
- [ ] T013 [P] [US1] Add frontend interaction coverage for tray display, target-required discoverability, and successful activation submission in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/MatchPowerupTray/MatchPowerupTray.test.tsx`

### Implementation for User Story 1

- [ ] T014 [US1] Implement powerup availability retrieval and happy-path activation validation in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/matchPowerupAvailabilityService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/matchPowerupActivationService.js`
- [ ] T015 [US1] Implement list and accepted-activation controller wiring in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/matchPowerupController.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/matchPowerupRoutes.js`
- [ ] T016 [P] [US1] Implement accepted activation broadcast behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/matchPowerupGateway.js`
- [ ] T017 [P] [US1] Implement the main in-match powerup tray component in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/MatchPowerupTray/MatchPowerupTray.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/MatchPowerupTray/MatchPowerupTray.stories.tsx`
- [ ] T018 [P] [US1] Implement target-required selection UI in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupTargetPicker/PowerupTargetPicker.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupTargetPicker/PowerupTargetPicker.test.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupTargetPicker/PowerupTargetPicker.stories.tsx`
- [ ] T019 [US1] Connect success-path fetching, activation submission, and confirmation messaging in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchPowerupService.ts`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupStore.ts`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupActivationBanner/PowerupActivationBanner.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupActivationBanner/PowerupActivationBanner.test.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupActivationBanner/PowerupActivationBanner.stories.tsx`

**Checkpoint**: US1 should be fully functional and independently testable.

---

## Phase 4: User Story 2 - Receive Clear Rejection for Invalid Activation Attempts (Priority: P2)

**Goal**: Reject invalid activation attempts with clear reasons, preserve match state, and let the player recover when a corrected target is still allowed.

**Independent Test**: Attempt activation with no remaining uses, outside the timing window, with an invalid target, and after powerup use becomes unavailable; verify specific rejection feedback, unchanged state, and corrected-target retry when permitted.

### Tests for User Story 2 (REQUIRED) ⚠️

- [ ] T020 [P] [US2] Add contract coverage for `rejected_no_uses`, `rejected_timing`, `rejected_target`, `rejected_match_state`, and participant-scope denial semantics in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/tests/contract/matchPowerups.us2.contract.test.js`
- [ ] T021 [P] [US2] Add backend integration coverage for rejection-without-state-change behavior and corrected-target retry handling in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/tests/integration/matchPowerups.us2.integration.test.js`
- [ ] T022 [P] [US2] Add frontend invalid-activation and correction-flow coverage in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupActivationBanner/PowerupActivationBanner.test.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/MatchPowerupTray/MatchPowerupTray.test.tsx`

### Implementation for User Story 2

- [ ] T023 [US2] Implement no-uses, timing-window, graph-sensitive target, and match-state validation rules in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/matchPowerupValidationService.js`
- [ ] T024 [US2] Wire rejected outcome mapping and unchanged-state enforcement into `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/matchPowerupActivationService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/matchPowerupController.js`
- [ ] T025 [P] [US2] Implement rejected activation event payloads and audience targeting in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/matchPowerupGateway.js`
- [ ] T026 [P] [US2] Implement rejection feedback UI states in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupActivationBanner/PowerupActivationBanner.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupActivationBanner/PowerupActivationBanner.stories.tsx`
- [ ] T027 [US2] Implement corrected-target retry and invalid-state messaging in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/MatchPowerupTray/MatchPowerupTray.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupTargetPicker/PowerupTargetPicker.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchPowerupService.ts`

**Checkpoint**: US1 and US2 should both work independently.

---

## Phase 5: User Story 3 - Stay Synchronized Through Temporary Disconnects (Priority: P3)

**Goal**: Preserve one authoritative outcome during temporary disconnects and return reconnecting clients to the latest authoritative snapshot without replaying missed events.

**Independent Test**: Disconnect an affected client during a successful activation, reconnect it before the match ends, and verify latest-snapshot resync, stale-state suppression, and deterministic first-valid conflict handling.

### Tests for User Story 3 (REQUIRED) ⚠️

- [ ] T028 [P] [US3] Add contract coverage for `POST /api/matches/{matchId}/powerups/resync`, latest-snapshot-only semantics, and `rejected_conflict` responses in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/tests/contract/matchPowerups.us3.contract.test.js`
- [ ] T029 [P] [US3] Add backend integration coverage for reconnect resync, stale-version suppression, and first-valid conflict resolution in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/tests/integration/matchPowerups.us3.integration.test.js`
- [ ] T030 [P] [US3] Add frontend resync and conflict-status coverage in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupStore.test.ts` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupActivationBanner/PowerupActivationBanner.test.tsx`

### Implementation for User Story 3

- [ ] T031 [US3] Implement sync-retention storage and resync orchestration in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/matchPowerupResyncService.js`
- [ ] T032 [US3] Implement resync controller wiring and reconnect eligibility checks in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/matchPowerupController.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/matchPowerupRoutes.js`
- [ ] T033 [P] [US3] Enforce first-valid-wins conflict resolution and latest-state sequencing in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupConflictPolicy.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupStateVersionService.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/matchPowerupGateway.js`
- [ ] T034 [P] [US3] Implement reconnect/resync client state and stale-version guards in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupStore.ts` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchPowerupService.ts`
- [ ] T035 [US3] Implement reconnect, resynced, and conflict-status UI states in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupActivationBanner/PowerupActivationBanner.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupActivationBanner/PowerupActivationBanner.stories.tsx`

**Checkpoint**: All user stories should now be independently functional.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Finish cross-story validation, documentation, Storybook coverage, and quality evidence.

- [ ] T036 [P] Update UC-13 validation evidence and task-to-FR/SC/AT traceability in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/013-use-match-powerups/quickstart.md` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/013-use-match-powerups/traceability.md`
- [ ] T037 [P] Add activation and resync latency coverage for the `2s/5s` plan targets in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/tests/integration/matchPowerups.performance.integration.test.js`
- [ ] T038 [P] Refresh Storybook scenarios for usable, targeted, rejected, reconnecting, and resynced states in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/MatchPowerupTray/MatchPowerupTray.stories.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupTargetPicker/PowerupTargetPicker.stories.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupActivationBanner/PowerupActivationBanner.stories.tsx`
- [ ] T039 [P] Update player-facing and reviewer-facing documentation for in-match powerup rules and rejection behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/README.md` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/013-use-match-powerups/contracts/in-match-powerup-activation-api.md`
- [ ] T040 Record UC-13 implementation validation results from `npm test` and `npm run lint` in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`
- [ ] T041 [P] Validate constitution evidence for MVC separation, participant-only gameplay access, Storybook coverage, and runtime data ownership boundaries in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/plans.md`
- [ ] T042 Run the SC-006 moderated usability review for one valid activation plus the four primary player-visible rejection categories and record the sample, outcomes, and follow-up notes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/013-use-match-powerups/quickstart.md` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`
- [ ] T043 [P] Apply constitution-required purpose comments and concise function-level documentation to changed source files in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/matchPowerupGateway.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchPowerupService.ts`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupStore.ts`

---

## Phase 7: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [ ] T044 [P] Add CI workflow coverage for this feature's required build, lint, contract, and integration checks on `push` and `pull_request` in `.github/workflows/ci.yml`

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies; starts immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1; blocks all story work.
- **Phase 3 (US1)**: Depends on Phase 2; this is the MVP slice.
- **Phase 4 (US2)**: Depends on Phase 2; can run in parallel with US1 after the foundation is ready, but this breakdown schedules it after US1 because both stories share the same activation surfaces.
- **Phase 5 (US3)**: Depends on Phase 2; can run in parallel with US1 or US2 after the foundation is ready, but this breakdown schedules it after US1 because both stories share the same store, service, and realtime gateway files.
- **Phase 6 (Polish)**: Depends on completion of the targeted user stories.

### User Story Dependencies

- **US1 (P1)**: No dependency on any other user story after Foundational.
- **US2 (P2)**: No logical dependency on US1 outcomes; it extends the same activation interfaces with rejection behavior.
- **US3 (P3)**: No logical dependency on US1 or US2 outcomes; it extends the same activation interfaces with reconnect and conflict behavior.

### User Story Completion Order

1. **US1**: Deliver usable in-match activation first.
2. **US2**: Harden invalid-attempt handling next.
3. **US3**: Add reconnect/resync integrity and conflict handling last.

## Parallel Opportunities

- **Setup**: T002 can run in parallel with T001; T003 can begin once folder targets exist.
- **Foundational**: T005, T006, T007, and T008 can run in parallel after T004 begins; T010 can proceed once shared model expectations are settled.
- **US1**: T011, T012, and T013 can run in parallel; T016, T017, and T018 can run in parallel after T014 is underway.
- **US2**: T020, T021, and T022 can run in parallel; T025 and T026 can run in parallel after T023 starts.
- **US3**: T028, T029, and T030 can run in parallel; T033 and T034 can run in parallel after T031 starts.
- **Polish**: T036, T037, T038, T039, T041, and T043 can run in parallel; T042 should run after T036 because both update `quickstart.md`, and T040 should run after T042 because both update `validations/tasks.md`.

---

## Parallel Example: User Story 1

```bash
Task: "Add contract coverage for GET /api/matches/{matchId}/powerups and accepted POST /api/matches/{matchId}/powerups/activations flows in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/tests/contract/matchPowerups.us1.contract.test.js"
Task: "Add backend integration coverage for valid activation, single state-version advance, and affected-participant live update delivery in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/tests/integration/matchPowerups.us1.integration.test.js"
Task: "Add frontend interaction coverage for tray display, target-required discoverability, and successful activation submission in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/MatchPowerupTray/MatchPowerupTray.test.tsx"
```

---

## Parallel Example: User Story 2

```bash
Task: "Add contract coverage for rejected_no_uses, rejected_timing, rejected_target, rejected_match_state, and participant-scope denial semantics in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/tests/contract/matchPowerups.us2.contract.test.js"
Task: "Add backend integration coverage for rejection-without-state-change behavior and corrected-target retry handling in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/tests/integration/matchPowerups.us2.integration.test.js"
Task: "Add frontend invalid-activation and correction-flow coverage in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupActivationBanner/PowerupActivationBanner.test.tsx and /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/MatchPowerupTray/MatchPowerupTray.test.tsx"
```

---

## Parallel Example: User Story 3

```bash
Task: "Add contract coverage for POST /api/matches/{matchId}/powerups/resync, latest-snapshot-only semantics, and rejected_conflict responses in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/tests/contract/matchPowerups.us3.contract.test.js"
Task: "Add backend integration coverage for reconnect resync, stale-version suppression, and first-valid conflict resolution in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/tests/integration/matchPowerups.us3.integration.test.js"
Task: "Add frontend resync and conflict-status coverage in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupStore.test.ts and /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupActivationBanner/PowerupActivationBanner.test.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 and Phase 2.
2. Complete Phase 3.
3. Validate the US1 contract, backend integration, and frontend interaction tests independently.
4. Demo a participant activating a usable powerup and receiving one authoritative state update.

### Incremental Delivery

1. Deliver **US1** for the basic in-match activation flow.
2. Add **US2** for clear invalid-attempt rejection and correction guidance.
3. Add **US3** for reconnect/resync integrity and deterministic conflict handling.
4. Finish with Phase 6 documentation, Storybook, and validation evidence.

### Parallel Team Strategy

1. Complete Setup and Foundational tasks together.
2. After the foundation is ready:
   - Developer A: backend activation, validation, and resync services
   - Developer B: frontend tray, target picker, and status banner components
   - Developer C: contract and integration test suites plus traceability evidence
3. Merge only after each story passes its own independent tests.

### Format Validation

All tasks in this file follow the required checklist format:
- Checkbox prefix `- [ ]`
- Sequential task IDs `T001` through `T043`
- `[P]` markers only on parallelizable tasks
- `[US1]`, `[US2]`, and `[US3]` labels only in user story phases
- Exact absolute file paths in every task description

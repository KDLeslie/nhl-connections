# Tasks: Consume Powerups on Use (UC-14)

**Input**: Design documents from `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/`
**Prerequisites**: [plan.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/plan.md) (required), [spec.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/spec.md) (required for user stories), [research.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/research.md), [data-model.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/data-model.md), [powerup-consumption-finalization-api.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/contracts/powerup-consumption-finalization-api.md), [quickstart.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/quickstart.md)

**Tests**: Tests are REQUIRED. Each user story includes contract tests in the top-level `tests/contract/` directory, integration tests in the top-level `tests/integration/` directory, and frontend component or state coverage because UC-14 changes player-visible API, live-update, and rollback behavior.

**Organization**: Tasks are grouped by user story so each story can be implemented, tested, and reviewed independently.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on incomplete tasks)
- **[Story]**: Which user story this task belongs to (`[US1]`, `[US2]`, `[US3]`)
- Every task includes exact absolute file paths

## Path Conventions

- **Web app**: `backend/src/`, `frontend/src/`, and top-level `tests/`
- **Frontend components**: per-component folders with component code, colocated component tests, and Storybook files
- **Backend structure**: API/controller, business services, runtime models, and realtime delivery remain separate to preserve MVC boundaries

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the planned UC-14 implementation layout and traceability scaffolding.

- [ ] T001 Create UC-14 backend folders `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/`
- [ ] T002 [P] Create UC-14 frontend folders `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/MatchPowerupTray/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupInventoryBadge/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupRecoveryBanner/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/`
- [ ] T003 [P] Create shared test and traceability scaffolding in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/traceability.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build the shared authorization, runtime-state, and delivery primitives that block all user stories.

**CRITICAL**: No user story work should begin until this phase is complete.

- [ ] T004 Implement participant-scoped access control with `guest_user`, `registered_user`, and `admin` review-only semantics in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/requireMatchParticipant.js`
- [ ] T005 [P] Create shared attempt, inventory, and outcome runtime models in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/powerupConsumptionAttempt.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/participantPowerupInventoryState.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/powerupConsumptionOutcome.js`
- [ ] T006 [P] Create shared log, recovery, broadcast, and idempotency models in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/matchPowerupLogEntry.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/powerupRecoveryIncident.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/powerupCountBroadcast.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/consumptionIdempotencyGuard.js`
- [ ] T007 [P] Scaffold controller, route, and realtime gateway shells in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/powerupConsumptionController.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/powerupConsumptionRoutes.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/matchPowerupGateway.js`
- [ ] T008 [P] Scaffold shared frontend request, type, and state shells in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchPowerupTypes.ts`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchPowerupConsumptionService.ts`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupInventoryStore.ts`
- [ ] T009 Implement the shared finalization orchestration shell in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupConsumptionFinalizationService.js`
- [ ] T010 [P] Implement shared inventory, outcome, and state-version helpers in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupInventoryService.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupOutcomeService.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupStateVersionService.js`
- [ ] T011 [P] Implement shared exact-once and alerting shells in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupIdempotencyService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupAlertService.js`

**Checkpoint**: Foundation complete. User story work can proceed.

---

## Phase 3: User Story 1 - Spend a Powerup After a Successful Use (Priority: P1) 🎯 MVP

**Goal**: Finalize a successful powerup use server-authoritatively, decrement the remaining count exactly once, record the consumption event, and show affected players the updated count.

**Independent Test**: Start an active match with a player who has at least one remaining powerup use, activate the powerup successfully, and verify one authoritative consumed outcome, one decrement, one match-log entry, one updated participant-visible count, and no second decrement on duplicate delivery, retry, or reconnect replay.

### Tests for User Story 1 (REQUIRED)

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T012 [P] [US1] Add contract coverage for consumed `POST /api/matches/{matchId}/powerups/activations` responses, `GET /api/matches/{matchId}/powerups/inventory` snapshots, and access-denied semantics for unauthorized or wrong-match callers in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc14-successful-consumption.contract.test.js`
- [ ] T013 [P] [US1] Add integration coverage for successful decrement, match-log recording, zero-remaining transition, and exact-once outcome reuse across duplicate delivery, retry, and reconnect in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc14-successful-consumption.integration.test.js`
- [ ] T014 [P] [US1] Add frontend coverage for consumed outcome messaging and count updates in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/MatchPowerupTray/MatchPowerupTray.test.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupInventoryBadge/PowerupInventoryBadge.test.tsx`

### Implementation for User Story 1

- [ ] T015 [US1] Implement accepted-use verification, effect finalization, and decrement ordering in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupConsumptionFinalizationService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupInventoryService.js`
- [ ] T016 [US1] Implement exact-once guard write-and-reuse semantics for accepted outcomes across duplicate delivery, retry, and reconnect in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupIdempotencyService.js`
- [ ] T017 [US1] Implement consumed outcome recording and match-log entry creation in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupOutcomeService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/matchPowerupLogEntry.js`
- [ ] T018 [US1] Implement activation success, inventory snapshot, and access-denied controller wiring in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/powerupConsumptionController.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/powerupConsumptionRoutes.js`
- [ ] T019 [P] [US1] Implement consumed inventory broadcast delivery in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/matchPowerupGateway.js`
- [ ] T020 [P] [US1] Implement the inventory badge UI for remaining uses and exhausted-after-success display in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupInventoryBadge/PowerupInventoryBadge.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupInventoryBadge/PowerupInventoryBadge.stories.tsx`
- [ ] T021 [P] [US1] Implement consumed-outcome tray messaging, submit flow handling, and reconnect-safe outcome reuse in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/MatchPowerupTray/MatchPowerupTray.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/MatchPowerupTray/MatchPowerupTray.stories.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchPowerupConsumptionService.ts`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupInventoryStore.ts`

**Checkpoint**: User Story 1 should be independently functional and demoable as the MVP.

---

## Phase 4: User Story 2 - Keep Inventory Unchanged on Rejected Use (Priority: P2)

**Goal**: Reject exhausted or apply-time-invalid powerup uses without changing inventory, without applying the effect, and with explicit player-visible messaging.

**Independent Test**: Attempt an exhausted powerup use and an apply-time-invalid powerup use during an active match, then verify both return explicit rejection outcomes, apply no effect, and preserve the current remaining count.

### Tests for User Story 2 (REQUIRED)

- [ ] T022 [P] [US2] Add contract coverage for `rejected_no_uses` and `rejected_apply_validation` responses, including requester-only rejection delivery semantics when shared state is unchanged, in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc14-rejected-consumption.contract.test.js`
- [ ] T023 [P] [US2] Add integration coverage for unchanged inventory and no-effect rejection behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc14-rejected-consumption.integration.test.js`
- [ ] T024 [P] [US2] Add frontend coverage for rejection messaging and unchanged count display in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/MatchPowerupTray/MatchPowerupTray.test.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupInventoryStore.test.ts`

### Implementation for User Story 2

- [ ] T025 [US2] Implement exhausted-inventory and apply-time-validation rejection branches in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupConsumptionFinalizationService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupInventoryService.js`
- [ ] T026 [US2] Implement explicit rejection outcome messages, requester-only rejection delivery, and unchanged-count responses in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupOutcomeService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/powerupConsumptionController.js`
- [ ] T027 [P] [US2] Implement inventory snapshot consistency for rejected outcomes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/powerupConsumptionController.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupInventoryService.js`
- [ ] T028 [P] [US2] Implement tray-level requester-only rejection presentation for exhausted and apply-time-invalid attempts in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/MatchPowerupTray/MatchPowerupTray.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/MatchPowerupTray/MatchPowerupTray.stories.tsx`
- [ ] T029 [US2] Update frontend request and store logic so rejected outcomes preserve the current remaining count in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchPowerupConsumptionService.ts` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupInventoryStore.ts`

**Checkpoint**: User Stories 1 and 2 should each work independently, with successful uses consuming exactly once and rejected uses consuming nothing.

---

## Phase 5: User Story 3 - Resolve Partial Failures Without Silent Mismatch (Priority: P3)

**Goal**: Roll back tentatively applied effects when post-application finalization fails, keep the remaining count unchanged, record the incident, alert operations, and show players the final authoritative rollback outcome.

**Independent Test**: Simulate a valid powerup activation that fails after tentative effect application but before finalization completes, then verify rollback, unchanged inventory, incident recording, operator alert dispatch, and player-visible final rollback messaging.

### Tests for User Story 3 (REQUIRED)

- [ ] T030 [P] [US3] Add contract coverage for `rolled_back_after_failure` responses, live rollback events, and participant-role access semantics in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc14-rollback-recovery.contract.test.js`
- [ ] T031 [P] [US3] Add integration coverage for rollback recovery, incident lifecycle progression, and operator alert dispatch in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc14-rollback-recovery.integration.test.js`
- [ ] T032 [P] [US3] Add frontend coverage for player-visible rollback outcome messaging in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupRecoveryBanner/PowerupRecoveryBanner.test.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupInventoryStore.test.ts`

### Implementation for User Story 3

- [ ] T033 [US3] Implement rollback-based recovery handling and incident lifecycle transitions in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupRecoveryService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/powerupRecoveryIncident.js`
- [ ] T034 [US3] Implement operator-visible alert dispatch and handled-state enforcement in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupAlertService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupRecoveryService.js`
- [ ] T035 [US3] Implement rollback outcome orchestration and controller responses in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupConsumptionFinalizationService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/powerupConsumptionController.js`
- [ ] T036 [P] [US3] Implement rollback realtime delivery and affected-participant targeting in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/matchPowerupGateway.js`
- [ ] T037 [P] [US3] Implement rollback banner UI and final-authoritative-outcome presentation in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupRecoveryBanner/PowerupRecoveryBanner.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupRecoveryBanner/PowerupRecoveryBanner.stories.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchPowerupConsumptionService.ts`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupInventoryStore.ts`

**Checkpoint**: All three user stories should now be independently functional, with no silent mismatch after post-application failures.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Finish documentation, quality evidence, and cross-story validation.

- [ ] T038 [P] Update UC-14 traceability, scenario coverage notes, and the SC-006 moderated-review runbook in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/traceability.md` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/quickstart.md`
- [ ] T039 [P] Refresh the final implementation-aligned interface documentation in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/contracts/powerup-consumption-finalization-api.md`
- [ ] T040 [P] Refresh Storybook scenarios for consumed, exhausted, apply-time-invalid, and rollback states in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/MatchPowerupTray/MatchPowerupTray.stories.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupInventoryBadge/PowerupInventoryBadge.stories.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupRecoveryBanner/PowerupRecoveryBanner.stories.tsx`
- [ ] T041 [P] Add latency and propagation coverage for the `2 seconds` and `5 seconds` visibility targets in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc14-count-visibility.performance.integration.test.js`
- [ ] T042 [P] Apply constitution-required purpose comments and concise function-level documentation in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/matchPowerupGateway.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchPowerupConsumptionService.ts`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupInventoryStore.ts`
- [ ] T043 Run the SC-006 moderated review using the prepared runbook and capture participant results in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/quickstart.md`
- [ ] T044 Record UC-14 implementation validation results from `npm test`, `npm run lint`, the SC-006 moderated review, and the dependency-sequence check in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`

---

## Phase 7: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [ ] T045 [P] Add CI workflow coverage for this feature's required build, lint, contract, and integration checks on `push` and `pull_request` in `.github/workflows/ci.yml`

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies; starts immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1; blocks all user story work.
- **Phase 3 (US1)**: Depends on Phase 2; this is the MVP slice.
- **Phase 4 (US2)**: Depends on Phase 2; can run in parallel with US1 after foundational completion, but is sequenced after US1 because both stories extend the same activation, inventory, and tray files.
- **Phase 5 (US3)**: Depends on Phase 2; can run in parallel with US1 or US2 after foundational completion, but is sequenced after US1 because rollback behavior extends the same finalization, store, and realtime files.
- **Phase 6 (Polish)**: Depends on completion of the targeted user stories.

### User Story Dependencies

- **US1 (P1)**: No dependency on any other story after Foundational.
- **US2 (P2)**: No logical dependency on US1 outcomes; it hardens the same activation interface with rejection behavior.
- **US3 (P3)**: No logical dependency on US1 or US2 outcomes; it hardens the same activation interface with rollback recovery and operational alerting.

### User Story Completion Order

1. **US1**: Deliver successful consumption and exact-once decrement first.
2. **US2**: Add exhausted and apply-time-invalid rejection handling next.
3. **US3**: Add rollback recovery, incident recording, and operator alerting last.

## Parallel Opportunities

- **Setup**: T002 and T003 can run in parallel with T001 once the feature path is agreed.
- **Foundational**: T005, T006, T007, T008, T010, and T011 can run in parallel after T004 begins; T009 should follow once those shared shells exist.
- **US1**: T012, T013, and T014 can run in parallel; T019, T020, and T021 can run in parallel after T015 through T018 define the consumed outcome shape.
- **US2**: T022, T023, and T024 can run in parallel; T027 and T028 can run in parallel after T025 begins.
- **US3**: T030, T031, and T032 can run in parallel; T036 and T037 can run in parallel after T033 through T035 establish the rollback outcome contract.
- **Polish**: T038, T039, T040, T041, and T042 can run in parallel; T043 should run after T038 prepares the moderated-review runbook, and T044 should run after the implementation, test, and moderated-review tasks are complete.

---

## Parallel Example: User Story 1

```bash
Task: "Add contract coverage for consumed POST /api/matches/{matchId}/powerups/activations responses, GET /api/matches/{matchId}/powerups/inventory snapshots, and access-denied semantics for unauthorized or wrong-match callers in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc14-successful-consumption.contract.test.js"
Task: "Add integration coverage for successful decrement, match-log recording, zero-remaining transition, and exact-once outcome reuse across duplicate delivery, retry, and reconnect in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc14-successful-consumption.integration.test.js"
Task: "Add frontend coverage for consumed outcome messaging and count updates in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/MatchPowerupTray/MatchPowerupTray.test.tsx and /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupInventoryBadge/PowerupInventoryBadge.test.tsx"
```

---

## Parallel Example: User Story 2

```bash
Task: "Add contract coverage for rejected_no_uses and rejected_apply_validation responses, including requester-only rejection delivery semantics when shared state is unchanged, in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc14-rejected-consumption.contract.test.js"
Task: "Add integration coverage for unchanged inventory and no-effect rejection behavior in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc14-rejected-consumption.integration.test.js"
Task: "Add frontend coverage for rejection messaging and unchanged count display in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/MatchPowerupTray/MatchPowerupTray.test.tsx and /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupInventoryStore.test.ts"
```

---

## Parallel Example: User Story 3

```bash
Task: "Add contract coverage for rolled_back_after_failure responses, live rollback events, and participant-role access semantics in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc14-rollback-recovery.contract.test.js"
Task: "Add integration coverage for rollback recovery, incident lifecycle progression, and operator alert dispatch in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc14-rollback-recovery.integration.test.js"
Task: "Add frontend coverage for player-visible rollback outcome messaging in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupRecoveryBanner/PowerupRecoveryBanner.test.tsx and /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupInventoryStore.test.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 and Phase 2.
2. Complete Phase 3.
3. Validate the US1 contract, integration, and frontend coverage independently.
4. Demo one accepted powerup use that decrements exactly once and updates all affected players.

### Incremental Delivery

1. Deliver **US1** for successful exact-once consumption.
2. Add **US2** for exhausted and apply-time-invalid rejection behavior.
3. Add **US3** for rollback recovery, incident recording, and operator alerting.
4. Finish with Phase 6 documentation, latency coverage, and validation evidence.

### Parallel Team Strategy

1. Complete Setup and Foundational tasks together.
2. After the foundation is ready:
   - Developer A: backend finalization, recovery, and alerting services
   - Developer B: frontend tray, inventory badge, and recovery banner components
   - Developer C: contract, integration, and validation evidence tasks
3. Merge only after each implemented story passes its own independent tests.

### Format Validation

All tasks in this file follow the required checklist format:
- Checkbox prefix `- [ ]`
- `[P]` markers only on parallelizable tasks
- `[US1]`, `[US2]`, and `[US3]` labels only in user story phases
- Exact absolute file paths in every task description
- Sequential task IDs `T001` through `T044`

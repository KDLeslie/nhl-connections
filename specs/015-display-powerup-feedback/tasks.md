# Tasks: Display Clear Feedback for Powerup Usage (UC-15)

**Input**: Design documents from `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/`
**Prerequisites**: [plan.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/plan.md) (required), [spec.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/spec.md) (required for user stories), [research.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/research.md), [data-model.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/data-model.md), [traceability.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/traceability.md), [powerup-feedback-sync-api.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/contracts/powerup-feedback-sync-api.md), [quickstart.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/quickstart.md)

**Tests**: Tests are REQUIRED. Each user story includes contract tests in the top-level `tests/contract/` directory, integration tests in the top-level `tests/integration/` directory, and frontend component or store coverage because UC-15 changes player-visible live-update, reconnect, history, and fallback behavior.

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

**Purpose**: Create the planned UC-15 implementation layout and shared traceability scaffolding.

- [X] T001 Create UC-15 backend folders `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/`
- [X] T002 [P] Create UC-15 frontend folders `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupFeedbackBanner/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupHistoryPanel/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupFallbackNotice/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/`
- [X] T003 [P] Create shared test scaffolding and seed the requirement-to-task traceability artifact in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/traceability.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build the shared authorization, runtime-state, and delivery primitives that block all user stories.

**CRITICAL**: No user story work should begin until this phase is complete.

- [X] T004 Implement participant-scoped feedback access control and review-path separation in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/requireMatchFeedbackAccess.js`
- [X] T005 [P] Create shared authoritative outcome, delivery, and history runtime models in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/powerupFeedbackOutcome.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/feedbackDeliveryRecord.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/powerupHistoryEntry.js`
- [X] T006 [P] Create shared reconnect, fallback, partial-effect, and affected-view models in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/reconnectFeedbackSummary.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/fallbackRecoveryRecord.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/partialEffectDetail.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/affectedMatchViewProjection.js`
- [X] T007 [P] Scaffold feedback controller, routes, and realtime gateway shells in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/powerupFeedbackController.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/powerupFeedbackRoutes.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/matchPowerupFeedbackGateway.js`
- [X] T008 [P] Scaffold shared frontend request, type, and store shells in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchPowerupFeedbackTypes.ts`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchPowerupFeedbackService.ts`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupFeedbackStore.ts`
- [X] T009 Implement the shared authoritative feedback orchestration shell in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupFeedbackService.js`
- [X] T010 [P] Implement shared history and participant-visibility helper shells in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupHistoryService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupFeedbackAudienceService.js`
- [X] T011 [P] Implement reconnect-summary and fallback-recovery service shells in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupReconnectSyncService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupFallbackRecoveryService.js`

**Checkpoint**: Foundation complete. User story work can proceed.

---

## Phase 3: User Story 1 - Understand a Successful Powerup Outcome Immediately (Priority: P1) 🎯 MVP

**Goal**: Show the initiating player and any directly affected participant one clear authoritative explanation of a successful powerup outcome, update all affected live-match elements, and preserve the same outcome in reviewable in-match history.

**Independent Test**: Start an active match, activate a valid powerup, and verify that the initiating player and any directly affected participant receive one explicit feedback message, unaffected participants receive only required state updates, the live match view matches the message, and the outcome appears once in in-match history in authoritative order.

### Tests for User Story 1 (REQUIRED)

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T012 [P] [US1] Add contract coverage for live `powerup_feedback` delivery, `GET /api/matches/{matchId}/feedback/history`, participant visibility scope, and history-access semantics in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc15-success-feedback.contract.test.js`
- [X] T013 [P] [US1] Add integration coverage for successful feedback delivery, state-only delivery to unaffected participants, history recording, authoritative ordering, and close-succession distinguishability in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc15-success-feedback.integration.test.js`
- [X] T014 [P] [US1] Add frontend coverage for live feedback banner rendering, history panel rendering, and state-only recipient handling in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupFeedbackBanner/PowerupFeedbackBanner.test.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupHistoryPanel/PowerupHistoryPanel.test.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupFeedbackStore.test.ts`

### Implementation for User Story 1

- [X] T015 [P] [US1] Implement successful-outcome validation and serialization details in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/powerupFeedbackOutcome.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/feedbackDeliveryRecord.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/powerupHistoryEntry.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/affectedMatchViewProjection.js`
- [X] T016 [US1] Implement authoritative successful-feedback creation, state-version ordering, and history-entry persistence in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupFeedbackService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupHistoryService.js`
- [X] T017 [P] [US1] Implement participant-targeting rules for initiating, directly affected, and state-only recipients in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupFeedbackAudienceService.js`
- [X] T018 [P] [US1] Implement live feedback publication and authoritative event-order handling in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/matchPowerupFeedbackGateway.js`
- [X] T019 [US1] Implement history query and participant-scoped access behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/powerupFeedbackController.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/powerupFeedbackRoutes.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/requireMatchFeedbackAccess.js`
- [X] T020 [P] [US1] Implement frontend feedback service types and live-event/history normalization in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchPowerupFeedbackTypes.ts` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchPowerupFeedbackService.ts`
- [X] T021 [US1] Implement authoritative live-feedback and history state handling in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupFeedbackStore.ts`
- [X] T022 [P] [US1] Implement the live explicit-feedback component in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupFeedbackBanner/PowerupFeedbackBanner.tsx`
- [X] T023 [P] [US1] Implement the reviewable in-match history component in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupHistoryPanel/PowerupHistoryPanel.tsx`
- [X] T024 [US1] Wire the active match page to the feedback banner, state-only updates, and history panel in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.tsx`

**Checkpoint**: US1 is independently testable and demonstrates the MVP experience.

---

## Phase 4: User Story 2 - Recover Missed Feedback After a Temporary Disconnect (Priority: P2)

**Goal**: Restore one reconnect-time authoritative summary plus the current authoritative match state when a participant misses live feedback during a temporary disconnect.

**Independent Test**: Disconnect the initiating player before live feedback arrives, complete a successful powerup outcome, reconnect during the same match, and verify one reconnect-time summary with the current authoritative state, no replayed stale live message, and no conflicting older state shown as current.

### Tests for User Story 2 (REQUIRED)

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T025 [P] [US2] Add contract coverage for `GET /api/matches/{matchId}/feedback/reconnect-summary`, reconnect authorization, summary-to-history consistency, and resync snapshot alignment in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc15-reconnect-summary.contract.test.js`
- [X] T026 [P] [US2] Add integration coverage for missed-live-event replacement, reconnect-time summary delivery, and stale-state suppression in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc15-reconnect-summary.integration.test.js`
- [X] T027 [P] [US2] Add frontend coverage for reconnect summary rendering and summary-driven history/state restoration in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupFeedbackBanner/PowerupFeedbackBanner.test.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupHistoryPanel/PowerupHistoryPanel.test.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupFeedbackStore.test.ts`

### Implementation for User Story 2

- [X] T028 [P] [US2] Implement reconnect-summary model rules and delivery-state transitions in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/reconnectFeedbackSummary.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/feedbackDeliveryRecord.js`
- [X] T029 [US2] Implement reconnect summary generation, live-message replacement semantics, and current-state reconciliation in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupReconnectSyncService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupFeedbackService.js`
- [X] T030 [US2] Implement reconnect-summary endpoint behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/powerupFeedbackController.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/powerupFeedbackRoutes.js`
- [X] T031 [P] [US2] Extend realtime delivery to mark missed live feedback and pair reconnect summaries with authoritative state snapshots in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/matchPowerupFeedbackGateway.js`
- [X] T032 [US2] Implement frontend reconnect-summary request handling and authoritative-state reconciliation in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchPowerupFeedbackService.ts` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupFeedbackStore.ts`
- [X] T033 [US2] Wire reconnect recovery presentation into the active match experience in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupFeedbackBanner/PowerupFeedbackBanner.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupHistoryPanel/PowerupHistoryPanel.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.tsx`

**Checkpoint**: US2 is independently testable and restores missed feedback without replaying stale live messaging.

---

## Phase 5: User Story 3 - Stay Informed When Feedback Details Are Imperfect (Priority: P3)

**Goal**: Explain partial-effect outcomes clearly and recover from malformed or incomplete feedback payloads with a fallback notice plus authoritative correction.

**Independent Test**: Trigger a partial-effect powerup outcome and a malformed-feedback recovery path, then verify that applied versus unapplied effects are explicitly distinguished, fallback feedback appears, stale pre-refresh messaging is cleared, and the corrected authoritative state remains usable.

### Tests for User Story 3 (REQUIRED)

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T034 [P] [US3] Add contract coverage for partial-effect live payloads and `POST /api/matches/{matchId}/feedback/{feedbackOutcomeId}/recover` fallback recovery behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc15-fallback-recovery.contract.test.js`
- [X] T035 [P] [US3] Add integration coverage for partial-effect wording, malformed-payload fallback notice delivery, stale-presentation clearing, and corrected authoritative refresh in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc15-fallback-recovery.integration.test.js`
- [X] T036 [P] [US3] Add frontend coverage for partial-effect rendering and fallback-notice recovery handling in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupFeedbackBanner/PowerupFeedbackBanner.test.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupFallbackNotice/PowerupFallbackNotice.test.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupFeedbackStore.test.ts`

### Implementation for User Story 3

- [X] T037 [P] [US3] Implement partial-effect and fallback-recovery model rules in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/partialEffectDetail.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/fallbackRecoveryRecord.js`
- [X] T038 [US3] Implement partial-effect wording, fallback recovery orchestration, and corrected-summary replacement in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupFeedbackService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/powerupFallbackRecoveryService.js`
- [X] T039 [US3] Implement fallback recovery endpoint behavior and failure-reason validation in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/powerupFeedbackController.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/powerupFeedbackRoutes.js`
- [X] T040 [P] [US3] Extend realtime payload handling for partial-effect outcomes and fallback-recovered state in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/matchPowerupFeedbackGateway.js`
- [X] T041 [US3] Implement frontend fallback-recovery request flow and corrected authoritative refresh handling in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchPowerupFeedbackService.ts` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupFeedbackStore.ts`
- [X] T042 [P] [US3] Implement the fallback-notice component in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupFallbackNotice/PowerupFallbackNotice.tsx`
- [X] T043 [US3] Extend live feedback and history presentation for partial-effect and fallback-corrected wording in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupFeedbackBanner/PowerupFeedbackBanner.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupHistoryPanel/PowerupHistoryPanel.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.tsx`

**Checkpoint**: US3 is independently testable and closes the partial-effect and malformed-payload risk cases.

---

## Requirement Coverage Anchors

- **US1 coverage**: `FR-001`, `FR-001a`, `FR-002`, `FR-002a`, `FR-003`, `FR-004`, `FR-005`, `FR-013`, `FR-013a`, `FR-013b`, `FR-014`, `FR-014a`, `SC-001`, `SC-002`, and `SC-002a`
- **US2 coverage**: `FR-004a`, `FR-006`, `FR-007`, `FR-013`, `FR-014`, and `SC-003`
- **US3 coverage**: `FR-008`, `FR-009`, `FR-010`, `FR-011`, `FR-012`, `FR-012a`, `SC-004`, and `SC-005`
- **Polish coverage**: `CR-005`, `CR-007`, and `SC-006`
- **Cross-artifact traceability**: Maintain the detailed mapping in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/traceability.md`

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Finalize storybook coverage, documentation evidence, measurable validation, and review artifacts required by the constitution and quickstart.

- [X] T044 [P] Add latency and recovery-timing coverage for the `2 seconds` and `5 seconds` success criteria in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc15-feedback-latency.integration.test.js`
- [X] T045 [P] Update Storybook coverage for the changed feedback components in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupFeedbackBanner/PowerupFeedbackBanner.stories.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupHistoryPanel/PowerupHistoryPanel.stories.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupFallbackNotice/PowerupFallbackNotice.stories.tsx`
- [X] T046 [P] Apply constitution-required purpose comments and concise function-level documentation to changed source files in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/matchPowerupFeedbackGateway.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchPowerupFeedbackService.ts`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupFeedbackStore.ts`
- [ ] T047 Run the SC-006 moderated review using the prepared validation flow and capture participant results in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/quickstart.md`
- [ ] T048 Record UC-15 implementation validation results from `npm test`, `npm run lint`, the SC-006 moderated review, and the dependency-sequence check in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/traceability.md` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`

---

## Phase 7: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [ ] T049 [P] Add CI workflow coverage for this feature's required build, lint, contract, and integration checks on `push` and `pull_request` in `.github/workflows/ci.yml`

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies; starts immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1; blocks all user story work.
- **Phase 3 (US1)**: Depends on Phase 2; this is the MVP slice.
- **Phase 4 (US2)**: Depends on Phase 2; can run in parallel with US1 after foundational completion, but is sequenced after US1 because both stories extend the same feedback service, store, and page files.
- **Phase 5 (US3)**: Depends on Phase 2; can run in parallel with US1 or US2 after foundational completion, but is sequenced after US1 because both stories extend the same gateway, store, and presentation files.
- **Phase 6 (Polish)**: Depends on completion of the targeted user stories.

### User Story Dependencies

- **US1 (P1)**: No dependency on any other story after Foundational.
- **US2 (P2)**: No logical dependency on US1 outcomes; it hardens the same feedback surfaces with reconnect and resync behavior.
- **US3 (P3)**: No logical dependency on US1 or US2 outcomes; it hardens the same feedback surfaces with partial-effect and malformed-payload recovery behavior.

### User Story Completion Order

1. **US1**: Deliver authoritative successful live feedback and history first.
2. **US2**: Add reconnect-time authoritative summary recovery next.
3. **US3**: Add partial-effect messaging and malformed-payload fallback recovery last.

## Parallel Opportunities

- **Setup**: T002 and T003 can run in parallel with T001 once the feature path is agreed.
- **Foundational**: T005, T006, T007, T008, T010, and T011 can run in parallel after T004 begins; T009 should follow once the shared shells exist.
- **US1**: T012, T013, and T014 can run in parallel; T017 and T018 can run in parallel after T015 and T016 establish the successful-outcome semantics, and T022 and T023 can run in parallel after T020 and T021 establish the frontend feedback shape.
- **US2**: T025, T026, and T027 can run in parallel; T030 and T031 can run in parallel after T028 and T029 define reconnect-summary semantics.
- **US3**: T034, T035, and T036 can run in parallel; T040 and T042 can run in parallel after T037 and T038 define partial-effect and fallback-recovery semantics.
- **Polish**: T044, T045, and T046 can run in parallel; T047 should run after the story implementations and Storybook updates are ready, and T048 should run last.

---

## Parallel Example: User Story 1

```bash
Task: "Add contract coverage for live powerup_feedback delivery, GET /api/matches/{matchId}/feedback/history, participant visibility scope, and history-access semantics in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc15-success-feedback.contract.test.js"
Task: "Add integration coverage for successful feedback delivery, state-only delivery to unaffected participants, history recording, authoritative ordering, and close-succession distinguishability in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc15-success-feedback.integration.test.js"
Task: "Add frontend coverage for live feedback banner rendering, history panel rendering, and state-only recipient handling in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupFeedbackBanner/PowerupFeedbackBanner.test.tsx and /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupHistoryPanel/PowerupHistoryPanel.test.tsx"
```

---

## Parallel Example: User Story 2

```bash
Task: "Add contract coverage for GET /api/matches/{matchId}/feedback/reconnect-summary, reconnect authorization, summary-to-history consistency, and resync snapshot alignment in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc15-reconnect-summary.contract.test.js"
Task: "Add integration coverage for missed-live-event replacement, reconnect-time summary delivery, and stale-state suppression in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc15-reconnect-summary.integration.test.js"
Task: "Add frontend coverage for reconnect summary rendering and summary-driven history/state restoration in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupFeedbackBanner/PowerupFeedbackBanner.test.tsx and /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchPowerupFeedbackStore.test.ts"
```

---

## Parallel Example: User Story 3

```bash
Task: "Add contract coverage for partial-effect live payloads and POST /api/matches/{matchId}/feedback/{feedbackOutcomeId}/recover fallback recovery behavior in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc15-fallback-recovery.contract.test.js"
Task: "Add integration coverage for partial-effect wording, malformed-payload fallback notice delivery, stale-presentation clearing, and corrected authoritative refresh in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc15-fallback-recovery.integration.test.js"
Task: "Add frontend coverage for partial-effect rendering and fallback-notice recovery handling in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupFeedbackBanner/PowerupFeedbackBanner.test.tsx and /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/PowerupFallbackNotice/PowerupFallbackNotice.test.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 and Phase 2.
2. Complete Phase 3.
3. Validate the US1 contract, integration, and frontend coverage independently.
4. Demo one successful powerup outcome reaching the correct recipients with matching live state and history.

### Incremental Delivery

1. Deliver **US1** for authoritative successful live feedback and history.
2. Add **US2** for reconnect-time authoritative summary recovery.
3. Add **US3** for partial-effect messaging and malformed-payload fallback recovery.
4. Finish with Phase 6 timing coverage, Storybook updates, and validation evidence.

### Parallel Team Strategy

1. Complete Setup and Foundational tasks together.
2. After the foundation is ready:
   - Developer A: backend feedback, reconnect, and fallback services
   - Developer B: frontend feedback banner, history panel, and fallback notice components
   - Developer C: contract, integration, Storybook, and validation evidence tasks
3. Merge only after each implemented story passes its own independent tests.

### Format Validation

All tasks in this file follow the required checklist format:
- Checkbox prefix `- [ ]`
- Sequential task IDs `T001` through `T048`
- `[P]` markers only on parallelizable tasks
- `[US1]`, `[US2]`, and `[US3]` labels only in user story phases
- Exact absolute file paths in every task description

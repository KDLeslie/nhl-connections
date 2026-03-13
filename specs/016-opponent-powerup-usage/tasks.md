# Tasks: Show Opponent Powerup Usage (UC-16)

**Input**: Design documents from `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/016-opponent-powerup-usage/`
**Prerequisites**: [plan.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/016-opponent-powerup-usage/plan.md) (required), [spec.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/016-opponent-powerup-usage/spec.md) (required for user stories), [research.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/016-opponent-powerup-usage/research.md), [data-model.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/016-opponent-powerup-usage/data-model.md), [opponent-powerup-usage-sync-api.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/016-opponent-powerup-usage/contracts/opponent-powerup-usage-sync-api.md), [quickstart.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/016-opponent-powerup-usage/quickstart.md)

**Tests**: Tests are REQUIRED. Each user story includes contract tests in the top-level `tests/contract/` directory, integration tests in the top-level `tests/integration/` directory, and frontend component or state coverage because UC-16 changes player-visible live-update, reconnect, fallback, and review-path behavior.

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

**Purpose**: Create the planned UC-16 implementation layout and shared test scaffolding.

- [ ] T001 Create UC-16 backend folders `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/`
- [ ] T002 [P] Create UC-16 frontend folders `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/OpponentPowerupNotice/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/OpponentPowerupSummary/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/OpponentPowerupFallbackNotice/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/`
- [ ] T003 [P] Create UC-16 contract and integration test scaffolding in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build the shared authorization, runtime-state, and delivery primitives that block all user stories.

**CRITICAL**: No user story work should begin until this phase is complete.

- [ ] T004 Implement participant-scoped opponent-usage access control and non-live `admin` review separation in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/requireOpponentUsageAccess.js`
- [ ] T005 [P] Create shared authoritative outcome, delivery, and receiving-view runtime models in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/opponentPowerupUsageOutcome.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/opponentUsageDeliveryRecord.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/receivingMatchViewProjection.js`
- [ ] T006 [P] Create shared reconnect-summary, review-record, and presentation-variant runtime models in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/reconnectOpponentUsageSummary.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/opponentUsageReviewRecord.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/opponentUsagePresentationVariant.js`
- [ ] T007 [P] Scaffold controller, route, and realtime gateway shells in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/opponentPowerupUsageController.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/opponentPowerupUsageRoutes.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/opponentPowerupUsageGateway.js`
- [ ] T008 [P] Scaffold shared frontend request, type, and state shells in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/opponentPowerupUsageTypes.ts`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/opponentPowerupUsageService.ts`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/opponentPowerupUsageStore.ts`
- [ ] T009 Implement the shared authoritative opponent-usage orchestration shell in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/opponentPowerupUsageService.js`
- [ ] T010 [P] Implement shared recipient-targeting and presentation helper shells in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/opponentUsageAudienceService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/opponentUsagePresentationService.js`
- [ ] T011 [P] Implement shared reconnect-summary and non-live review service shells in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/opponentUsageReconnectService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/opponentUsageReviewService.js`

**Checkpoint**: Foundation complete. User story work can proceed.

---

## Phase 3: User Story 1 - See Opponent Powerups As They Happen (Priority: P1) 🎯 MVP

**Goal**: Deliver one server-authoritative live opponent usage notice to every connected non-activating participant, keep close-together successful uses separate and ordered, and expose congruent non-live review records for the same successful outcomes.

**Independent Test**: Start an active match, have one participant successfully use a powerup, and verify every other connected participant receives a separate ordered notice with the same actor/effect meaning and aligned live match state; then query the non-live review path and confirm the same successful outcome is represented without recreating a live notice.

### Tests for User Story 1 (REQUIRED)

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T012 [P] [US1] Add contract coverage for live `opponent_powerup_usage` delivery, participant targeting, ordered `sequenceNumber` semantics, exact-inventory nondisclosure in live payloads, and `GET /api/matches/{matchId}/opponent-usage/review-records` content in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc16-live-opponent-usage.contract.test.js`
- [ ] T013 [P] [US1] Add integration coverage for successful live notice delivery, receiving-view alignment, rapid-sequence ordered notices, exact-inventory nondisclosure in live notices, and participant-visible review-record retrieval in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc16-live-opponent-usage.integration.test.js`
- [ ] T014 [P] [US1] Add frontend coverage for rich notice rendering, ordered live-notice queueing, and match-page state alignment in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/OpponentPowerupNotice/OpponentPowerupNotice.test.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/opponentPowerupUsageStore.test.ts`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.test.tsx`

### Implementation for User Story 1

- [ ] T015 [P] [US1] Implement successful-outcome, delivery-record, receiving-view, and review-record validation rules including live-payload exact-inventory nondisclosure in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/opponentPowerupUsageOutcome.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/opponentUsageDeliveryRecord.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/receivingMatchViewProjection.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/opponentUsageReviewRecord.js`
- [ ] T016 [US1] Implement authoritative successful-outcome creation, `authoritativeStateVersion` and `sequenceNumber` ordering, and non-live review-record creation in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/opponentPowerupUsageService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/opponentUsageReviewService.js`
- [ ] T017 [P] [US1] Implement recipient targeting and separate live-event broadcast delivery for every other active participant in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/opponentUsageAudienceService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/opponentPowerupUsageGateway.js`
- [ ] T018 [US1] Implement live-event publishing and review-record query wiring in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/opponentPowerupUsageController.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/opponentPowerupUsageRoutes.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/requireOpponentUsageAccess.js`
- [ ] T019 [P] [US1] Implement frontend live-event parsing, ordered notice state, and review-record request handling in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/opponentPowerupUsageTypes.ts`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/opponentPowerupUsageService.ts`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/opponentPowerupUsageStore.ts`
- [ ] T020 [P] [US1] Implement the rich live notice component and Storybook coverage in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/OpponentPowerupNotice/OpponentPowerupNotice.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/OpponentPowerupNotice/OpponentPowerupNotice.stories.tsx`
- [ ] T021 [US1] Wire ordered live opponent notices into the gameplay page in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.tsx`

**Checkpoint**: User Story 1 is independently testable and delivers the MVP live opponent-usage experience.

---

## Phase 4: User Story 2 - Recover Missed Opponent Usage After Reconnect (Priority: P2)

**Goal**: Restore missed opponent powerup visibility through reconnect-time summaries that stay aligned with the current authoritative match state and preserve one summary per missed successful usage in accepted-outcome order.

**Independent Test**: Disconnect a receiving participant before one or more successful opponent powerup uses, reconnect that participant during the same match, and verify the participant receives reconnect-time summaries instead of live-event replays, in authoritative order, with state synchronized to connected participants.

### Tests for User Story 2 (REQUIRED)

- [ ] T022 [P] [US2] Add contract coverage for `GET /api/matches/{matchId}/opponent-usage/reconnect-summary`, reconnect authorization, one-summary-per-missed-usage ordering, exact-inventory nondisclosure in summary payloads, and summary-to-state-snapshot alignment in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc16-reconnect-summary.contract.test.js`
- [ ] T023 [P] [US2] Add integration coverage for missed live delivery replacement, reconnect-time summary recovery, stale-notice suppression, exact-inventory nondisclosure in summaries, and multi-summary ordering in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc16-reconnect-summary.integration.test.js`
- [ ] T024 [P] [US2] Add frontend coverage for reconnect summary rendering, summary ordering, and resync-driven store replacement in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/OpponentPowerupSummary/OpponentPowerupSummary.test.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/opponentPowerupUsageStore.test.ts`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.test.tsx`

### Implementation for User Story 2

- [ ] T025 [P] [US2] Implement reconnect-summary validation rules including exact-inventory nondisclosure and delivery-status transitions in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/reconnectOpponentUsageSummary.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/opponentUsageDeliveryRecord.js`
- [ ] T026 [US2] Implement missed-live replacement, reconnect-summary generation, and authoritative summary ordering in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/opponentUsageReconnectService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/opponentPowerupUsageService.js`
- [ ] T027 [P] [US2] Implement reconnect-summary endpoint and resync hook wiring in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/opponentPowerupUsageController.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/opponentPowerupUsageRoutes.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/opponentPowerupUsageGateway.js`
- [ ] T028 [P] [US2] Implement frontend reconnect-summary requests, state replacement, and ordered recovery handling in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/opponentPowerupUsageService.ts` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/opponentPowerupUsageStore.ts`
- [ ] T029 [P] [US2] Implement the reconnect summary component and Storybook coverage in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/OpponentPowerupSummary/OpponentPowerupSummary.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/OpponentPowerupSummary/OpponentPowerupSummary.stories.tsx`
- [ ] T030 [US2] Wire reconnect-time opponent summaries into the gameplay recovery flow in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.tsx`

**Checkpoint**: User Story 2 is independently testable and restores missed opponent usage after reconnect without stale replay behavior.

---

## Phase 5: User Story 3 - Keep Opponent Usage Visible in Degraded or Rejected Cases (Priority: P3)

**Goal**: Preserve trustworthy opponent usage information through text fallback when richer rendering fails, suppress any false success notice for rejected activations, and enforce that `admin` access remains non-live and review-only.

**Independent Test**: Force rich-render failure for a receiving participant, attempt a rejected powerup activation, and verify that text fallback still communicates the successful actor/effect meaning, rejected activations produce no opponent success notice, and `admin` sessions can query non-live review records without receiving live notices.

### Tests for User Story 3 (REQUIRED)

- [ ] T031 [P] [US3] Add contract coverage for `presentationMode=text_fallback`, rejected-activation event suppression, `admin` denial of live notices, and approved `GET /api/matches/{matchId}/opponent-usage/review-records` review access in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc16-fallback-and-access.contract.test.js`
- [ ] T032 [P] [US3] Add integration coverage for rich-render fallback, rejected-activation silence, non-disclosure of exact remaining counts, and `admin` non-live-only review behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc16-fallback-and-access.integration.test.js`
- [ ] T033 [P] [US3] Add frontend coverage for text fallback rendering and false-success suppression in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/OpponentPowerupFallbackNotice/OpponentPowerupFallbackNotice.test.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/opponentPowerupUsageStore.test.ts`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.test.tsx`

### Implementation for User Story 3

- [ ] T034 [P] [US3] Implement fallback-presentation and review-record nondisclosure validation rules in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/opponentUsagePresentationVariant.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchPowerups/opponentUsageReviewRecord.js`
- [ ] T035 [US3] Implement fallback selection, rejected-activation suppression, and `admin` live-notice denial in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/opponentUsagePresentationService.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/opponentUsageAudienceService.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/opponentPowerupUsageService.js`
- [ ] T036 [P] [US3] Implement review-path authorization and fallback-aware controller behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/requireOpponentUsageAccess.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/opponentPowerupUsageController.js`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/opponentPowerupUsageRoutes.js`
- [ ] T037 [P] [US3] Implement frontend fallback payload handling and review-read state gating in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/opponentPowerupUsageTypes.ts`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/opponentPowerupUsageService.ts`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/opponentPowerupUsageStore.ts`
- [ ] T038 [P] [US3] Implement the text fallback notice component and Storybook coverage in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/OpponentPowerupFallbackNotice/OpponentPowerupFallbackNotice.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/OpponentPowerupFallbackNotice/OpponentPowerupFallbackNotice.stories.tsx`
- [ ] T039 [US3] Wire fallback notices and rejected-attempt suppression into the gameplay page in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/MatchPage.tsx`

**Checkpoint**: All three user stories are independently functional, including degraded visibility, rejected-attempt suppression, and non-live-only admin review access.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Finalize measurable validation coverage, documentation alignment, and implementation evidence across all stories.

- [ ] T040 [P] Refresh implementation-aligned validation guidance and interface documentation in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/016-opponent-powerup-usage/quickstart.md` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/016-opponent-powerup-usage/contracts/opponent-powerup-usage-sync-api.md`
- [ ] T041 [P] Add latency and reconnect-recovery timing coverage for SC-001, SC-002a, and SC-003 in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc16-opponent-usage-latency.integration.test.js`
- [ ] T042 [P] Apply constitution-required purpose comments and concise function-level documentation in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchPowerups/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchPowerups/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/opponentPowerupUsageGateway.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/opponentPowerupUsageService.ts`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/opponentPowerupUsageStore.ts`
- [ ] T043 Run the SC-006 moderated evaluation and record UC-16 implementation validation results from `npm test`, `npm run lint`, contract coverage, integration coverage, frontend coverage, moderated review outcomes, and quickstart verification in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/validations/tasks.md`

---

## Phase 7: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [ ] T044 [P] Add CI workflow coverage for this feature's required build, lint, contract, and integration checks on `push` and `pull_request` in `.github/workflows/ci.yml`

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies; starts immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1; blocks all user story work.
- **Phase 3 (US1)**: Depends on Phase 2; this is the MVP slice.
- **Phase 4 (US2)**: Depends on Phase 2; can run in parallel with US1 after foundational completion, but is sequenced after US1 because both stories extend the same service, store, and page files.
- **Phase 5 (US3)**: Depends on Phase 2; can run in parallel with US1 or US2 after foundational completion, but is sequenced after US1 because both stories extend the same audience, presentation, store, and page files.
- **Phase 6 (Polish)**: Depends on completion of the targeted user stories.

### User Story Dependencies

- **US1 (P1)**: No dependency on any other story after Foundational.
- **US2 (P2)**: No logical dependency on US1 outcomes; it hardens the same opponent-usage surfaces with reconnect recovery.
- **US3 (P3)**: No logical dependency on US1 or US2 outcomes; it hardens the same opponent-usage surfaces with fallback, rejection suppression, and admin review constraints.

### User Story Completion Order

1. **US1**: Deliver authoritative live opponent usage visibility first.
2. **US2**: Add reconnect-time recovery for missed opponent usage next.
3. **US3**: Add fallback, rejection suppression, and non-live-only review hardening last.

## Parallel Opportunities

- **Setup**: T002 and T003 can run in parallel with T001 once the feature path is agreed.
- **Foundational**: T005, T006, T007, T008, T010, and T011 can run in parallel after T004 begins; T009 should follow once those shared shells exist.
- **US1**: T012, T013, and T014 can run in parallel; T017, T019, and T020 can run in parallel after T015 and T016 establish the live payload shape.
- **US2**: T022, T023, and T024 can run in parallel; T027, T028, and T029 can run in parallel after T025 and T026 define reconnect-summary semantics.
- **US3**: T031, T032, and T033 can run in parallel; T036, T037, and T038 can run in parallel after T034 and T035 define fallback and access behavior.
- **Polish**: T040, T041, and T042 can run in parallel; T043 should run after implementation, test, and documentation tasks are complete.

---

## Parallel Example: User Story 1

```bash
Task: "Add contract coverage for live opponent_powerup_usage delivery, participant targeting, ordered sequenceNumber semantics, and GET /api/matches/{matchId}/opponent-usage/review-records content in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc16-live-opponent-usage.contract.test.js"
Task: "Add integration coverage for successful live notice delivery, receiving-view alignment, rapid-sequence ordered notices, and participant-visible review-record retrieval in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc16-live-opponent-usage.integration.test.js"
Task: "Add frontend coverage for rich notice rendering, ordered live-notice queueing, and match-page state alignment in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/OpponentPowerupNotice/OpponentPowerupNotice.test.tsx and /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/opponentPowerupUsageStore.test.ts"
```

---

## Parallel Example: User Story 2

```bash
Task: "Add contract coverage for GET /api/matches/{matchId}/opponent-usage/reconnect-summary, reconnect authorization, one-summary-per-missed-usage ordering, and summary-to-state-snapshot alignment in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc16-reconnect-summary.contract.test.js"
Task: "Add integration coverage for missed live delivery replacement, reconnect-time summary recovery, stale-notice suppression, and multi-summary ordering in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc16-reconnect-summary.integration.test.js"
Task: "Add frontend coverage for reconnect summary rendering, summary ordering, and resync-driven store replacement in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/OpponentPowerupSummary/OpponentPowerupSummary.test.tsx and /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/opponentPowerupUsageStore.test.ts"
```

---

## Parallel Example: User Story 3

```bash
Task: "Add contract coverage for presentationMode=text_fallback, rejected-activation event suppression, admin denial of live notices, and approved GET /api/matches/{matchId}/opponent-usage/review-records review access in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/uc16-fallback-and-access.contract.test.js"
Task: "Add integration coverage for rich-render fallback, rejected-activation silence, non-disclosure of exact remaining counts, and admin non-live-only review behavior in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/uc16-fallback-and-access.integration.test.js"
Task: "Add frontend coverage for text fallback rendering and false-success suppression in /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchPowerups/OpponentPowerupFallbackNotice/OpponentPowerupFallbackNotice.test.tsx and /home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/opponentPowerupUsageStore.test.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 and Phase 2.
2. Complete Phase 3.
3. Validate the US1 contract, integration, and frontend coverage independently.
4. Demo one successful opponent powerup use reaching every other connected participant with aligned live state and separate ordered notices.

### Incremental Delivery

1. Deliver **US1** for authoritative live opponent-usage visibility and review-record congruence.
2. Add **US2** for reconnect-time summary recovery.
3. Add **US3** for text fallback, rejected-attempt suppression, and non-live-only admin review hardening.
4. Finish with Phase 6 latency coverage, documentation alignment, and validation evidence.

### Parallel Team Strategy

1. Complete Setup and Foundational tasks together.
2. After the foundation is ready:
   - Developer A: backend audience, reconnect, review, and presentation services
   - Developer B: frontend notice, summary, and fallback components plus page wiring
   - Developer C: contract tests, integration tests, and validation evidence
3. Merge only after each implemented story passes its own independent tests.

### Format Validation

All tasks in this file follow the required checklist format:
- Checkbox prefix `- [ ]`
- Sequential task IDs `T001` through `T043`
- `[P]` markers only on parallelizable tasks
- `[US1]`, `[US2]`, and `[US3]` labels only in user story phases
- Exact absolute file paths in every task description

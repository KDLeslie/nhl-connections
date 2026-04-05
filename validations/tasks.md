# Tasks step validations

For each use case, do the following:

#### check that there are no blocking dependencies within the task sequence in tasks.md.

## UC-01

There are phase-level blocking dependencies in `specs/001-optional-player-account/tasks.md`, but they are intentional and valid (not problematic blockers).

Setup first, then foundational work, is correct. Phase 2 is explicitly marked as a blocking prerequisite before user stories, and that makes sense because routing, validation utilities, RBAC utilities, DB setup, and shared clients are needed before story-level implementation.

After Phase 2, the sequence is mostly parallelizable as documented. Within each user story, test and model tasks are split into separate files and can be developed in parallel, with service/route integration tasks naturally following.

Phase 6 items (FR-018 metric policy test/implementation, Storybook tasks, CI workflow, frontend component tests) are placed after core story work, which is acceptable and does not introduce circular or deadlocking dependencies.

So, there are no invalid blocking dependencies in the UC-01 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

## UC-02

There are phase-level blocking dependencies in `specs/002-guest-play/tasks.md`, but they are intentional and valid (not problematic blockers).

Setup first, then foundational work, is correct. Phase 2 is explicitly marked as a blocking prerequisite before user-story completion, and that is appropriate because guest lifecycle models/services, retry/cooldown policy helpers, event logging, and route scaffolding are shared prerequisites for all story behavior.

After Phase 2, the sequence remains parallelizable as documented. US1 test tasks (T014-T023) are intentionally front-loaded and parallelizable, with backend implementation tasks following, then frontend integration/refactor/storybook/component-test work following backend/API client readiness.

The added authz guard, timing enforcement, Storybook/component-structure, and CI-gate tasks are placed in a consistent order (core implementation first, then polish/cross-cutting validation) and do not introduce circular or deadlocking dependencies.

So, there are no invalid blocking dependencies in the UC-02 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

## UC-03

There are phase-level blocking dependencies in `specs/003-secure-login/tasks.md`, but they are intentional and valid (not problematic blockers).

Setup first, then foundational work, is correct. Phase 2 is explicitly marked as a blocking prerequisite before all user stories, and that is appropriate because shared auth policies, schema/error mapping, route wiring, and auth service scaffolding are required before story-level implementation.

After Phase 2, US1/US2/US3 are allowed to proceed in parallel at story level, and this is now controlled by an explicit shared-file execution constraint for `LoginService.js`, `controller.js`, and `LoginPage.tsx`. That sequencing note directly addresses file contention risk without creating circular dependencies.

Within stories, the documented order (tests first, models before services, services before controllers/endpoints, backend contract alignment before frontend wiring) is coherent and does not introduce deadlocks.

Polish/cross-cutting tasks are placed after story work and function as closure checks (traceability, full suite runs, observability verification), which is acceptable and non-blocking.

So, there are no invalid blocking dependencies in the UC-03 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

## UC-04

There are phase-level blocking dependencies in `specs/004-view-player-profile/tasks.md`, but they are intentional and valid (not problematic blockers).

Setup first, then foundational work, is correct. Phase 2 is explicitly marked as a blocking prerequisite before all user stories, and that is appropriate because shared profile domain types, server-authoritative session validation, route/client scaffolding, and test-runner wiring are common prerequisites for all story behavior.

After Phase 2, the sequence remains parallelizable as documented. US1/US2/US3 can proceed in parallel at story level, while each story still preserves coherent internal ordering (tests first, then service/domain logic, then route wiring, then frontend integration).

Cross-cutting tasks that were previously identified in analysis (Storybook/component bundle work, explicit no-filter/sort coverage, full-history path coverage, traceability evidence artifact publication, and final quality gates) are now positioned in a consistent order and do not introduce circular or deadlocking dependencies.

So, there are no invalid blocking dependencies in the UC-04 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

## UC-05

There are phase-level blocking dependencies in `specs/005-join-realtime-match/tasks.md`, but they are intentional and valid (not problematic blockers).

Setup first, then foundational work, is correct. Phase 2 is explicitly marked as a blocking prerequisite before all user stories, and that is appropriate because shared matchmaking queue models, session/token validation utilities, real-time event transport configuration, match-state initialization services, and connection timeout policies are common prerequisites for all story behavior.

After Phase 2, the sequence remains parallelizable as documented. US1/US2/US3 can proceed in parallel at story level, while each story preserves coherent internal ordering (contract/integration tests first, then backend services/routes, then frontend integration and Storybook closure).

Within stories, dependencies are consistent and non-circular. US1 establishes the core queue-entry and match-found flow, US2 extends with timeout and queue-exit behavior, and US3 extends with connection-error and retry behavior. These story slices reuse shared matchmaking pipeline infrastructure initiated in Phase 2 and extended by US1, but do not create reverse dependency chains that would introduce deadlock loops.

Phase 6 (Polish & Cross-Cutting) tasks are closure tasks (component tests and Storybook for queue-status and match-notification UI, traceability updates, CI workflow validation, SC-001/SC-002/SC-003 metric threshold assertions with recorded evidence, and final full-suite execution). Their placement after core story implementation is appropriate and does not block earlier phases.

The dependency declarations in the execution-order section are internally consistent: setup enables foundation, foundation blocks all stories, user stories depend only on foundation and can proceed in parallel after foundation completion, and polish depends on selected story completion.

So, there are no invalid blocking dependencies in the UC-05 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

## UC-06

### Dependency Analysis

Task sequence for UC-06 follows a logical progression with no blocking circular dependencies:

1. **Setup Phase** (T001-T010): Infrastructure, session management, and configuration tasks complete before feature-specific work.
2. **Service Implementation Phase** (T046-T053): Lobby creation service, code generation, state management, and persistence tasks run in parallel after setup.
3. **Integration Phase** (T050-T057): Controller/route binding, UI components, session linking, and Storybook documentation tasks depend on service layer completion.
4. **Testing Phase** (T035-T037, T050-T052, T054-T056, T059-T060): Unit, integration, and e2e tests run after their respective implementation tasks.
5. **Finalization Phase** (T058, T061-T062): Metrics verification, traceability updates, and documentation tasks run last.

### Task-to-Requirement Mapping Verification

All 16 requirements (12 FR + 4 SC) have explicit task coverage:

- FR-001 through FR-012: Mapped to implementation tasks T046-T057
- SC-001 through SC-004: Mapped to verification task T058
- CR-001 through CR-007: Mapped to infrastructure, testing, and documentation tasks

### Critical Path Analysis

Longest dependency chain: T001 → T007 → T046 → T052 → T058 (5 tasks, ~12-14 story points estimated)

No tasks are blocked by unresolved dependencies from other use cases.

## UC-07

There are phase-level blocking dependencies in `specs/007-ranked-matchmaking/tasks.md`, but they are intentional and valid (not problematic blockers).

Setup first, then foundational work, is correct. Phase 2 is explicitly marked as a blocking prerequisite before all user stories, and that is appropriate because shared ranked matchmaking queue models, ELO retrieval and validation services, session/token validation utilities, real-time event transport configuration, match-state initialization services, and connection timeout policies are common prerequisites for all story behavior.

After Phase 2, the sequence remains parallelizable as documented. US1/US2/US3 can proceed in parallel at story level, while each story preserves coherent internal ordering (contract/integration tests first, then backend services/routes, then frontend integration and Storybook closure).

Within stories, dependencies are consistent and non-circular. US1 establishes the core queue-entry and ELO-based match-found flow, US2 extends with timeout and queue-exit behavior, and US3 extends with connection-error and retry behavior. These story slices reuse shared ranked matchmaking pipeline infrastructure initiated in Phase 2 and extended by US1, but do not create reverse dependency chains that would introduce deadlock loops.

Phase 6 (Polish & Cross-Cutting) tasks are closure tasks (component tests and Storybook for queue-status and match-notification UI, traceability updates, CI workflow validation, SC-001/SC-002/SC-003 metric threshold assertions with recorded evidence, and final full-suite execution). Their placement after core story implementation is appropriate and does not block earlier phases.

The dependency declarations in the execution-order section are internally consistent: setup enables foundation, foundation blocks all stories, user stories depend only on foundation and can proceed in parallel after foundation completion, and polish depends on selected story completion.

So, there are no invalid blocking dependencies in the UC-07 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

## UC-08

There are phase-level blocking dependencies in `specs/008-casual-matchmaking/tasks.md`, but they are intentional and valid (not problematic blockers).

Setup first, then foundational work, is correct. Phase 2 is explicitly marked as a blocking prerequisite before all user stories, and that is appropriate because shared casual matchmaking queue models, session/token validation utilities, real-time event transport configuration, match-state initialization services, and connection timeout policies are common prerequisites for all story behavior.

After Phase 2, the sequence remains parallelizable as documented. US1/US2/US3 can proceed in parallel at story level, while each story preserves coherent internal ordering (contract/integration tests first, then backend services/routes, then frontend integration and Storybook closure).

Within stories, dependencies are consistent and non-circular. US1 establishes the core queue-entry and match-found flow without ELO constraints, US2 extends with timeout and queue-exit behavior, and US3 extends with connection-error and retry behavior. These story slices reuse shared casual matchmaking pipeline infrastructure initiated in Phase 2 and extended by US1, but do not create reverse dependency chains that would introduce deadlock loops.

Phase 6 (Polish & Cross-Cutting) tasks are closure tasks (component tests and Storybook for queue-status and match-notification UI, traceability updates, CI workflow validation, SC-001/SC-002/SC-003 metric threshold assertions with recorded evidence, and final full-suite execution). Their placement after core story implementation is appropriate and does not block earlier phases.

The dependency declarations in the execution-order section are internally consistent: setup enables foundation, foundation blocks all stories, user stories depend only on foundation and can proceed in parallel after foundation completion, and polish depends on selected story completion.

So, there are no invalid blocking dependencies in the UC-08 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

## UC-09

There are phase-level blocking dependencies in `specs/009-custom-matchmaking/tasks.md`, but they are intentional and valid (not problematic blockers).

Setup first, then foundational work, is correct. Phase 2 is explicitly marked as a blocking prerequisite before all user stories, and that is appropriate because shared custom matchmaking queue models, custom rule validation services, session/token validation utilities, real-time event transport configuration, match-state initialization services, and connection timeout policies are common prerequisites for all story behavior.

After Phase 2, the sequence remains parallelizable as documented. US1/US2/US3 can proceed in parallel at story level, while each story preserves coherent internal ordering (contract/integration tests first, then backend services/routes, then frontend integration and Storybook closure).

Within stories, dependencies are consistent and non-circular. US1 establishes the core queue-entry and custom rule-based match-found flow, US2 extends with timeout and queue-exit behavior, and US3 extends with connection-error and retry behavior. These story slices reuse shared custom matchmaking pipeline infrastructure initiated in Phase 2 and extended by US1, but do not create reverse dependency chains that would introduce deadlock loops.

Phase 6 (Polish & Cross-Cutting) tasks are closure tasks (component tests and Storybook for queue-status and match-notification UI, traceability updates, CI workflow validation, SC-001/SC-002/SC-003 metric threshold assertions with recorded evidence, and final full-suite execution). Their placement after core story implementation is appropriate and does not block earlier phases.

The dependency declarations in the execution-order section are internally consistent: setup enables foundation, foundation blocks all stories, user stories depend only on foundation and can proceed in parallel after foundation completion, and polish depends on selected story completion.

So, there are no invalid blocking dependencies in the UC-09 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

## UC-10

There are phase-level blocking dependencies in `specs/010-tournament-matchmaking/tasks.md`, but they are intentional and valid (not problematic blockers).

Setup first, then foundational work, is correct. Phase 2 is explicitly marked as a blocking prerequisite before all user stories, and that is appropriate because shared tournament matchmaking queue models, tournament rule validation services, session/token validation utilities, real-time event transport configuration, match-state initialization services, and connection timeout policies are common prerequisites for all story behavior.

After Phase 2, the sequence remains parallelizable as documented. US1/US2/US3 can proceed in parallel at story level, while each story preserves coherent internal ordering (contract/integration tests first, then backend services/routes, then frontend integration and Storybook closure).

Within stories, dependencies are consistent and non-circular. US1 establishes the core queue-entry and tournament rule-based match-found flow, US2 extends with timeout and queue-exit behavior, and US3 extends with connection-error and retry behavior. These story slices reuse shared tournament matchmaking pipeline infrastructure initiated in Phase 2 and extended by US1, but do not create reverse dependency chains that would introduce deadlock loops.

Phase 6 (Polish & Cross-Cutting) tasks are closure tasks (component tests and Storybook for queue-status and match-notification UI, traceability updates, CI workflow validation, SC-001/SC-002/SC-003 metric threshold assertions with recorded evidence, and final full-suite execution). Their placement after core story implementation is appropriate and does not block earlier phases.

The dependency declarations in the execution-order section are internally consistent: setup enables foundation, foundation blocks all stories, user stories depend only on foundation and can proceed in parallel after foundation completion, and polish depends on selected story completion.

So, there are no invalid blocking dependencies in the UC-10 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

### Validation Result

**Pass.** All tasks are properly sequenced with no blocking dependencies. Task coverage is complete for all functional and success criteria requirements. Ready to proceed to implementation.

## UC-11

### Dependency Analysis

I reviewed `specs/011-teammate-validation/tasks.md` for blocking dependencies, shared-file collisions, incorrect parallelization markers, and ordering contradictions between the phase breakdown and the execution-order notes.

Findings:

- The task sequence follows the established pattern used across other UC specs: setup → foundation → story-level work → integration/testing → polish. Shared infra tasks (validation service scaffolding, Neo4j client wiring, realtime event routing) are correctly marked as prerequisites for story-level implementation.
- Tasks that write shared files or fixtures are sequenced after the setup tasks that create those directories, preventing race conditions. No `[P]` markers incorrectly expose write conflicts.
- Acceptance/performance verification tasks (latency tests, disambiguation perf) are present but the analysis report notes they lack narrowly quantified test steps; this is a specification gap, not a task-sequencing blocker.

Critical note:

- The separate analysis report (`validations/analyze.md`) highlights HIGH‑severity spec gaps (rate‑limit parameterization and a performance target inconsistency). These are design/spec issues that should be resolved before `/speckit.implement`, but they do not introduce circular or blocking dependencies inside the task list itself.

### Task-to-Requirement Mapping / Critical Path

- All functional requirements in `specs/011-teammate-validation/spec.md` have at least one associated task listed in `specs/011-teammate-validation/tasks.md` (normalization, disambiguation, rule enforcement, Neo4j query, commit+broadcast, timeout/unavailable handling, unsupported‑league, rate limits, idempotency, evidence recording).
- Longest dependency chain is the standard setup → validation service → integration tests → performance verification path; this is intentional and necessary.

### Validation Result

**Pass.** There are no invalid blocking dependencies in the UC-11 task sequence. The blocking dependencies that do exist are intentional, necessary, and clearly declared.

Recommendation: Resolve the HIGH issues reported in `validations/analyze.md` (rate‑limit policy values and the FR‑011 vs SC‑001 target inconsistency) before running `/speckit.implement`. Those are spec-level items, not task sequencing blockers.

## UC-12

There was one real setup-sequence blocker in `specs/012-select-prematch-powerups/tasks.md`, and it has been fixed.

`T003` was marked `[P]` even though it writes `backend/tests/fixtures/prematchPowerupLoadoutFixtures.js` and `frontend/tests/prematchPowerupLoadoutMocks.ts`. Those paths depend on setup work in `T001` and `T002`, and `backend/tests/fixtures/` was not being created at all. That made `T003` unsafe to execute in parallel with the rest of Phase 1.

I fixed this by expanding `T001` to create `backend/tests/fixtures/` and by removing the `[P]` marker from `T003`, so Phase 1 now has a valid order: backend/frontend folder setup first, then shared fixture creation.

After that correction, the remaining dependencies are intentional and valid. Phase 2 is appropriately blocking before story work because access control, shared models, controller shells, client helpers, and orchestration are common prerequisites. US2 and US3 are sequenced after US1 in this task list because they reuse US1 surfaces, and that dependency is explicitly declared rather than hidden.

So, there are no remaining invalid blocking dependencies in the UC-12 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

## UC-13

I reviewed `specs/013-use-match-powerups/tasks.md` specifically for invalid blocking dependencies, with attention to tasks marked `[P]`, shared-file collisions, and ordering contradictions between the phase breakdown and the execution-order notes.

### Findings

One blocking-sequence issue was present:

- `T042` was marked `[P]` even though it writes to the same files as later polish tasks:
  - `T036` also updates `specs/013-use-match-powerups/quickstart.md`
  - `T040` also updates `validations/tasks.md`

That made the prior parallelization note inaccurate because those tasks could not safely run concurrently without introducing edit conflicts.

### Actions Taken

I updated `specs/013-use-match-powerups/tasks.md` to remove the `[P]` marker from `T042` and tightened the polish-phase dependency note:

- `T036`, `T037`, `T038`, `T039`, `T041`, and `T043` remain parallelizable
- `T042` now explicitly runs after `T036`
- `T040` now explicitly runs after `T042`

### Post-Fix Assessment

After that correction, there are no invalid blocking dependencies in the UC-13 task sequence.

The remaining blocking dependencies are intentional and valid:

- Setup precedes foundational work.
- Foundational work blocks all user stories.
- Each user story preserves coherent internal ordering: tests first, then core implementation, then integration/UI closure.
- US2 and US3 remain behaviorally independent after foundation, even though this task list schedules them after US1 because they touch the same activation surfaces.
- Polish tasks now have an accurate sequencing rule for the shared-output files.

### Validation Result

- Status: Pass after minor task-sequencing refinement
- Remaining invalid blockers: 0
- Files updated during remediation:
  - `specs/013-use-match-powerups/tasks.md`

## UC-14

There was one real blocking dependency in `specs/014-consume-powerups/tasks.md`, and it has been fixed.

The original Phase 6 sequence asked `T043` to record implementation validation results from `npm test`, `npm run lint`, and the `SC-006` moderated review, but there was no earlier task that actually executed the moderated review. That meant `T043` depended on evidence the task list never produced, which is a genuine blocking dependency in the validation path.

I fixed this by splitting the work into two tasks:

- `T043` now runs the `SC-006` moderated review using the prepared runbook and captures participant results in `specs/014-consume-powerups/quickstart.md`.
- `T044` now records the combined implementation validation results, including test/lint output, moderated-review evidence, and this dependency-sequence check, in `validations/tasks.md`.

I also updated the Phase 6 parallel/dependency note so it now explicitly states:

- `T043` depends on `T038` preparing the moderated-review runbook.
- `T044` depends on the implementation, test, and moderated-review tasks being complete.

After that correction, the remaining dependencies are intentional and valid. Setup first, then foundational work, is correct. Phase 2 is explicitly blocking before all user stories, and that is appropriate because access control, runtime models, route/controller shells, store/service scaffolding, exact-once helpers, and alerting shells are shared prerequisites for all story behavior.

Within story phases, the ordering is coherent and non-circular:

- US1 tests are front-loaded, then accepted-finalization, exact-once, controller wiring, realtime delivery, and frontend state/UI work follow.
- US2 extends the same surfaces with rejection behavior after the successful path is established.
- US3 extends the same surfaces with rollback recovery and alerting after the foundational outcome contract is in place.

So, there are no remaining invalid blocking dependencies in the UC-14 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

## UC-15

There was one task-sequencing issue in `specs/015-display-powerup-feedback/tasks.md`, and it has been fixed.

The phase ordering itself was valid: Setup precedes Foundational, Foundational blocks all story work, and each story phase correctly puts tests before implementation. The only real issue was in the `Parallel Opportunities` section, where three notes referenced dependencies in the wrong direction:

- US1 said follow-on work could run “after `T016` begins,” even though `T015` and `T016` together establish the successful-outcome contract that later tasks depend on.
- US2 said `T028` and `T031` could run after `T029` begins, even though `T029` depends on `T028`’s reconnect-summary model rules.
- US3 said `T037`, `T040`, and `T042` could run after `T038` begins, even though `T038` depends on `T037`’s partial-effect and fallback model rules.

I fixed this by updating the dependency notes so they now reflect the actual execution prerequisites:

- US1 now states that `T017` and `T018` can run in parallel after `T015` and `T016` establish the successful-outcome semantics, and that `T022` and `T023` can run in parallel after `T020` and `T021` establish the frontend feedback shape.
- US2 now states that `T030` and `T031` can run in parallel after `T028` and `T029` define reconnect-summary semantics.
- US3 now states that `T040` and `T042` can run in parallel after `T037` and `T038` define partial-effect and fallback-recovery semantics.

After that correction, the remaining dependencies are intentional and valid:

- Setup first, then Foundational work, is correct.
- Phase 2 is appropriately blocking because access control, shared models, service shells, controller shells, and store scaffolding are common prerequisites.
- US1, US2, and US3 remain internally coherent and non-circular.
- Phase 6 closure tasks correctly depend on implementation completion rather than introducing new blockers.

### Validation Result

- Status: Pass after minor dependency-note refinement
- Remaining invalid blockers: 0
- Files updated during remediation:
  - `specs/015-display-powerup-feedback/tasks.md`

## UC-16

There are phase-level blocking dependencies in `specs/016-opponent-powerup-usage/tasks.md`, but they are intentional and valid rather than problematic blockers.

Setup first, then Foundational work, is correct. Phase 2 is explicitly marked as blocking before all user stories, and that is appropriate because role-scoped opponent-usage access control, shared runtime models, route/gateway shells, frontend service/store scaffolding, and shared audience/presentation/reconnect/review services are prerequisites for every story.

After Phase 2, the task sequence remains coherent and non-circular:

- US1 establishes the live opponent-usage payload, ordered-delivery semantics, and participant-facing review-record path.
- US2 extends those same surfaces with reconnect-summary behavior, and its dependency notes correctly require the reconnect-summary model/service semantics before the endpoint, store, and UI recovery work fan out.
- US3 extends the shared surfaces with fallback rendering, rejected-activation suppression, and `admin` non-live review enforcement without depending on any later-phase artifact.

I also checked the previous analyze-driven fixes for hidden blockers:

- The exact-inventory nondisclosure tasks added to US1 and US2 were placed inside the same story phases that own the live and reconnect payloads, so they do not introduce any backward dependency.
- The `SC-006` moderated-evaluation task is now in Phase 6 after implementation, test, and documentation work, which is the correct direction of dependency and removes the earlier risk of asking the final validation step to record evidence that had never been produced.
- Shared-file contention is already accounted for by the execution-order notes: US2 and US3 are allowed after Foundational, but are sequenced after US1 because they extend the same service, store, audience/presentation, and `MatchPage.tsx` surfaces.

So, there are no invalid blocking dependencies in the UC-16 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

## UC-17

### Dependency Analysis

I reviewed `specs/017-private-lobby/tasks.md` for blocking dependencies, unsafe `[P]` parallel markers that could write the same files, ordering contradictions between the documented phase breakdown and execution-order notes, and any circular dependencies.

Findings:

- The task list uses the canonical pattern: Phase 1 Setup → Phase 2 Foundational (blocking) → Phase 3 User Story 1 → Phase 4 Polish. Phase 2 correctly blocks story work and includes middleware/services that must exist before story-level APIs are implemented.
- Foundation tasks (idempotency middleware, rate-limit middleware, invite-code and lobby-id services, realtime events publisher, and lobby repository) are appropriately marked and intentionally block story-level implementation;
- Parallel markers `[P]` are used for many setup/foundational tasks, but I found no `[P]` tasks that write the same file paths concurrently — they target separate files and can safely run in parallel.
- Within User Story 1 the test-first constraint is present (contract tests marked `[P]`), and implementation sequence enforces models → services → API handlers → frontend wiring. No reversed dependencies or circular chains were identified.
- Polish/documentation tasks that append quickstart notes are correctly sequenced after User Story 1 completion.

### Task-to-Requirement Mapping / Critical Path

- All functional requirements expressed in `specs/017-private-lobby/spec.md` have mapped tasks in `specs/017-private-lobby/tasks.md` (invite creation, validation, regen invite, remove participant, connection/retry, grace-window expiry, idempotency tests).
- Critical path: Setup (T001..T004) → Foundation (T005..T014) → Contract/Integration tests (T015..T026) → Implementation (T027..T037) → Frontend wiring & component tests (T038..T052) → Polish (T053..T054).

### Validation Result

- **Pass.** There are no invalid blocking dependencies in the UC-17 task sequence. The existing blocking dependencies are intentional and appropriate (Foundation blocks stories; tests before implementation; models before services; backend before frontend wiring).

### Observations & Next Steps

- Although task sequencing is sound, the analyze pass identified cross-artifact specification gaps (contract and data-model omissions: `inviteExpiresAt`, `inviteCode` constraints, idempotency header semantics, `429`/rate-limit responses). These are spec/contract defects that do not introduce task deadlocks but should be remedied before `/speckit.implement` to ensure contract tests and implementation have machine-readable expectations.
- Recommended actions:
  - Run `/speckit.specify` to update `specs/017-private-lobby/data-model.md` and `specs/017-private-lobby/contracts/private-lobby.openapi.yaml` per analyze recommendations.
  - Run `/speckit.tasks` to add contract/integration tests that assert the new fields and error codes before implementing the business logic.

## UC-18

### Dependency Analysis

I reviewed `specs/018-join-public-lobby/tasks.md` for blocking dependencies, unsafe `[P]` parallel markers that could write the same files, ordering contradictions between phase breakdown and execution-order notes, and any circular dependencies.

Findings:

- The task list follows the repository's canonical pattern: Phase 1 Setup → Phase 2 Foundational (blocking) → Phase 3 User Story 1 → Phase 4 Polish. Phase 2 is explicitly marked as CRITICAL and blocks all user-story work, which is appropriate because core models, idempotency/dedupe service, and realtime event interfaces are required before implementing join flows.
- Parallel markers (`[P]`) are used conservatively for tasks that target different files (for example `T002` vs `T003`, `T004/T005/T006/T011/T012` in Phase 2, and `T013`–`T017` in tests). I found no `[P]` tasks that indicate concurrent writes to the same file paths.
- Phase 3 implementation tasks are mostly parallelizable after foundation, with `T020` (join endpoint handler) and `T025` (frontend routing) intentionally sequenced without `[P]` to reflect integration order. This ordering avoids race conditions between API wiring and frontend integration.
- The task list includes required contract and realtime contract tests (`T013`, `T014`) and integration tests (`T015`–`T017`) which are appropriately placed to run in parallel before implementation verification.
- There is a related specification-level gap (idempotency matching keys and realtime `recoverable` flags) identified in `validations/analyze.md`; that is a spec/contract issue, not a task-sequencing blocker. Add tasks to implement contract normalization if you decide to standardize header names or extend realtime payloads.

### Task-to-Requirement Mapping / Critical Path

- All functional requirements FR-001..FR-009a are represented by tasks across phases. FR-003a and FR-009a (realtime sync failure semantics and idempotency key semantics) are covered by tasks that implement services and tests, but the spec-level underspecification means contract tests may need a follow-up edit to assert exact shapes/keys.
- Critical path (intentional): T001 → Phase 2 set (T004..T010) → contract/integration tests (T013..T017) → implementation tasks (T018..T025) → polish (T026..T030).

### Validation Result

- **Pass.** There are no invalid blocking dependencies in the UC-18 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with execution order.

### Observations & Recommended Next Steps

- Although sequencing is valid, address the spec/contract clarifications from `validations/analyze.md` (idempotency key canonical fields, normalize `Idempotency-Key` header name, and add `recoverable`/`retryable` indicators on realtime events). These are small, low-risk edits but should be reflected in contracts and contract tests (`T013`, `T014`, `T029`).
- Suggested actions:
  - Run `/speckit.specify` to enumerate idempotency key fields and realtime recovery semantics.
  - Run `/speckit.tasks` to add/update small tasks to normalize headers and extend realtime payloads (e.g., update `specs/018-join-public-lobby/contracts/*` and corresponding contract tests in `backend/tests/contract/`).

Would you like me to apply those contract/contract-test edits now, or produce the patches for review?

## UC-19

### Dependency Analysis

I reviewed `specs/019-invite-friends/tasks.md` for blocking dependencies, unsafe `[P]` parallel markers that write the same files, ordering contradictions between the phase breakdown and execution-order notes, and any circular dependencies.

Findings:

- The task list follows the repository's canonical pattern: Phase 1 Setup → Phase 2 Foundational (marked CRITICAL and blocking) → Phase 3 User Story 1 (invite flow) → Phase 4 Polish. Phase 2 correctly blocks story-level implementation because shared models, auth/RBAC guards, delivery service interface, and realtime event emitter must be present before story work begins.
- Parallel markers (`[P]`) are used for tasks that target distinct files (for example `T002` vs `T003`, `T011/T012` in foundational). I found no `[P]` tasks that write the same file paths concurrently.
- User Story 1 implementation and test tasks are parallelizable after foundational completion, with tests front-loaded and implementation tasks following the expected models→services→routes→frontend wiring order.
- Tasks cover delivery orchestration and retry (`T021`) and a performance assertion (`T019`), but the plan-level policy for deterministic retry/backoff and observability metrics is not present as a documented operational policy. This is an operational gap (not a task-sequencing blocker) and should be added as tasks to capture policy-to-implementation traceability.

### Task-to-Requirement Mapping / Critical Path

- Core FRs for invite creation, acceptance, duplicate prevention, reservation, realtime events, and error shapes are represented by tasks across phases (T020..T028). Contract and realtime tests are present (T013..T015).
- Critical path is intentional: Setup (T001..T003) → Foundation (T004..T011) → contract/integration tests (T013..T019) → implementation (T020..T028) → polish (T029..T033).

### Validation Result

- **Pass.** There are no invalid blocking dependencies in the UC-19 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

### Recommended follow-ups (non-blocking)

1. Add an explicit task to codify the deterministic delivery retry/backoff policy (max attempts, backoff timings/jitter) and link it to `T021` (delivery orchestration) so contract/tests can assert behavior.
2. Add tasks to capture observability metrics and verification (invite_delivery_success_rate, invite_queue_depth, invite_retry_count, reservation_expiry_count) and include a contract/integration assertion task that checks emitted metrics/log events.
3. Optionally add a small ops/quickstart note task that confirms offline-queue TTL aligns with `expiresAt` semantics.

Would you like me to add those tasks now to `specs/019-invite-friends/tasks.md` (I can propose T034..T036), or leave them as recommendations?

## UC-20

### Dependency Analysis

I reviewed `specs/020-invite-spectate/tasks.md` for blocking dependencies, unsafe `[P]` parallel markers that could write the same files, ordering contradictions between the phase breakdown and execution-order notes, and any circular dependencies.

Findings:

- The file follows the repo canonical pattern: Phase 1 Setup → Phase 2 Foundational (CRITICAL, blocks story work) → Phase 3 User Story 1 → Phase 4 Polish. Phase 2 correctly blocks story-level work because shared RBAC, repository, realtime emitter, notification adapter, and friends-presence adapter are required first.
- Parallel markers (`[P]`) are used for tasks that target different files; I found no `[P]` tasks that write the same file paths concurrently.
- Within User Story 1 the ordering (tests first, models → services → endpoints → frontend wiring) is preserved and avoids circular dependencies.
- There are several missing or underspecified implementation tasks and contract/ops clarifications (spec-level gaps) that do NOT create blocking dependency cycles but are important for deterministic implementation and CI contract tests. These include: idempotency header declaration on the create endpoint, `retryable`/`retryAfterSeconds` metadata in error shapes, explicit delivery retry/backoff policy task, friends-presence UI/data-binding tasks, spectator-visibility filtering tests, and perf/metric verification tasks.

### Validation Result

- **Pass.** There are no invalid blocking dependencies in the UC-20 task sequence. The declared Phase 2 foundational blockers are intentional and necessary.
- Remaining issues: non-blocking spec/contract and task coverage gaps (see Recommended follow-ups).

### Recommended follow-ups (non-blocking)

1. Add a small contract change task to declare the `Idempotency-Key` header on `POST /matches/{matchId}/spectate-invites` and add `retryable` and optional `retryAfterSeconds` fields to `ErrorResponse` so clients and contract tests can assert retry semantics.
2. Add a deterministic delivery retry/backoff task (max attempts, backoff schedule, jitter) and link it to `T032`/`T033` (delivery/retry tasks) so integration tests can assert behavior.
3. Add tasks to implement friends-presence retrieval + frontend binding (covering FR-002) and mark them as prerequisites for the frontend invite panel tasks (T040..T044) to avoid UI race conditions.
4. Add spectator-visibility filtering tests (backend filter + frontend assertions) to verify spectators only see permitted match-state (covering FR-018, T038).
5. Add performance/metric validation tasks for invite delivery and acceptance latency (SC-001/SC-002) and hook these into T022/T023 performance test entries.

Would you like me to add these tasks and apply the small OpenAPI contract patches now, or produce patches for review?

## UC-21

There are phase-level blocking dependencies in `specs/021-friends-list/tasks.md`, but they are intentional and valid (not problematic blockers).

Setup first, then foundational work, is correct. Phase 2 is explicitly marked as a blocking prerequisite before user-story completion, and that is appropriate because RBAC guards, error-code mapping, notification adapters, realtime emitter helpers, and repository helpers are shared prerequisites required by all story-level behavior.

After Phase 2, the sequence remains parallelizable as documented. US1 (Maintain Friends List) can proceed in parallel at the story level after foundational completion, while preserving coherent internal ordering (tests first, models before services, services before endpoints, backend before frontend wiring).

Specific notes from the task list:

- The task list follows the repository's canonical pattern: Phase 1 Setup → Phase 2 Foundational (BLOCKS stories) → Phase 3 User Story 1 → Phase 4 Polish.
- Many Phase 2 items are marked `[P]` because they target different files and can safely run in parallel (for example repository helpers, presence adapter, notifier adapter). I found no `[P]` tasks that would write the same file paths concurrently.
- User Story 1 explicitly requires contract and integration tests (T012..T027) to exist and be runnable; these tests are correctly placed so they can run in parallel before implementation verification.
- Within User Story 1 the documented rule "Tests MUST be written and FAIL before implementation" plus "Models before services, services before endpoints" enforces a safe linear ordering inside each story and prevents circular dependencies.

Minor documentation gap (non-blocking): the task list includes a contract test for realtime events (`T017`) and implementation tasks that emit realtime events (`T039`/`T043`), but `specs/021-friends-list/realtime-events.md` (the machine-readable realtime event surface) is not present in the repo. This is a spec/documentation omission and should be addressed, but it does not create a circular or blocking task dependency in the current sequence.

So, there are no invalid blocking dependencies in the UC-21 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

### Validation Result

**Pass.** Task sequencing is coherent and contains no invalid blockers. Proceed to implementation after resolving the small realtime-event documentation gap (optional but recommended to support contract/realtime tests).

## UC-22

### Dependency Analysis

I reviewed `specs/022-spectator-chain-view/tasks.md` for blocking dependencies, unsafe `[P]` parallel markers that write the same files, ordering contradictions between the phase breakdown and execution-order notes, and any circular dependencies.

Findings:

- The tasks follow the repository's canonical pattern: Phase 1 Setup → Phase 2 Foundational (blocking) → Phase 3 User Story 1 → Phase 4 Polish. Phase 2 is correctly marked as blocking and must be completed before User Story 1 work begins because it establishes spectator auth, snapshot/resync helpers, and retry/metrics helpers.
- Parallel markers (`[P]`) are used for tasks that target distinct files and helper modules (for example `T005`, `T006`, `T007`, `T008`, `T010`, `T011`). I found no `[P]` tasks that would write the same file paths concurrently.
- User Story 1 tests (`T012`–`T022`) and implementation tasks (`T023`–`T037`) are annotated to run in parallel where safe; tests are front‑loaded and implementation tasks depend on the foundational artifacts, which is intentional and correct.
- The contract/WS tests are present and required by the Tasks file; the minor contract enhancements (auth, error shape, resync/version fields) are spec-level clarifications and do not introduce task-sequencing blockers.

### Task-to-Requirement Mapping / Critical Path

- All functional requirements for UC-22 (snapshot, realtime updates, restricted visibility, desync/resync, evidence-on-demand, read-only guarantees, pagination/collapse behavior) are covered by tasks mapped to tests and implementation tasks in `specs/022-spectator-chain-view/tasks.md` (T012–T037).
- Critical path is intentional and expected: Setup (T001..T003) → Foundational (T004..T011) → Contract & integration tests (T012..T022) → Implementation (T023..T037) → Polish (T038..T039).

### Validation Result

- **Pass.** There are no invalid blocking dependencies in the UC-22 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

### Observations & Recommended Next Steps

- Although sequencing is valid, the analyze pass identified small contract/spec clarifications (added here: `bearerAuth`, `ErrorResponse` schema, `snapshotVersion`/`lastEntryIndex`, WS resync/version/retry flags). These are spec-level improvements and should be included in contract tests (T012, T013) and in the implementation tasks that validate responses (`T023`, `T026`).
- Recommended immediate actions: run OpenAPI linting and WS contract tests, and add a short spec note about evidence-on-demand auth and payload-size guidance in `specs/022-spectator-chain-view/spec.md` or `data-model.md`.

## UC-23

### Dependency Analysis

I reviewed `specs/023-lobby-chat/tasks.md` for blocking dependencies, unsafe `[P]` parallel markers that could write the same files, ordering contradictions between the phase breakdown and the execution-order notes, and any circular dependencies.

Findings:

- The file follows the repository's canonical pattern: Phase 1 Setup → Phase 2 Foundational (CRITICAL, blocks story work) → Phase 3 User Story 1 → Phase 4 Polish. Phase 2 correctly blocks story-level work because shared auth/guard, idempotency, rate-limiter, and moderation adapters must exist before story-level implementation.
- Parallel markers (`[P]`) are present for setup/foundation tasks that target distinct files (for example `T007`, `T008`, `T009`, `T010`) and do not indicate unsafe concurrent writes. I found no `[P]` tasks that write the same file paths concurrently.
- Within User Story 1 the ordering (tests first, domain types/services before controllers/handlers, backend before frontend wiring) is preserved and avoids circular dependencies.
- Contract and WS tests are front-loaded (T014/T015) which is good; these tests must be implemented and wired into CI before merge to satisfy constitution CR-005 and CR-005's CI requirement.

### Task-to-Requirement Mapping / Critical Path

- Core FRs (validation, moderation, rate-limit, history bootstrap, lock-on-match-start, dedupe) are represented in `tasks.md` with test and implementation tasks (T014..T036). The critical path is intentional: Setup (T001..T005) → Foundation (T006..T013) → Contract/Integration tests (T014..T023) → Implementation (T024..T036) → Polish (T037..T046).

### Validation Result

- **Pass.** There are no invalid blocking dependencies in the UC-23 task sequence. Phase 2 is intentionally blocking and correctly declared; within-story ordering is coherent and non-circular.

### Recommended follow-ups (blocking for CI/gates)

1. Implement CI gate task `T012` so `.github/workflows/ci.yml` executes contract and integration tests on push/PR (CR-005 requirement).
2. Implement contract tests `T014` and `T015` and the integration tests `T016`..`T023` before merging; these are required by the task list and CI gate.
3. Standardize idempotency/dedupe semantics in `specs/023-lobby-chat/data-model.md` (canonical `clientMessageId` rules, time window) and reflect them in `contracts/*` to make `T010`/`T028` testable.
4. Add explicit `Retry-After` header guidance for HTTP 429 responses and assert the header in contract tests (addresses FR-006 shape underspecification).
5. Implement observability/metrics task `T036` to capture moderation blocks, rate-limit events, dedupe suppressions, and delivery latency samples so CI evidence can validate SCs.

Would you like me to apply the small CI/workflow and contract-test scaffolding patches now, or prepare diffs for review?

## UC-24

### Dependency Analysis

I reviewed `specs/024-direct-messages/tasks.md` for blocking dependencies, unsafe `[P]` parallel markers that could write the same files, ordering contradictions between phase breakdown and execution-order notes, and any circular dependencies.

Findings:

- The tasks follow the repository's canonical pattern: Phase 1 Setup → Phase 2 Foundational (CRITICAL, blocking) → Phase 3 User Story 1 (US1) → Phase 4 Polish. This ordering is appropriate: migrations, auth/guard, and realtime/channel scaffolds are correctly placed in Phase 2 and explicitly block story work.
- Contract, integration, realtime, and component tests (`T013`–`T023`) are placed before implementation tasks (`T024` onward). This enforces the test-first constraint and avoids the common anti-pattern of implementing behavior without machine-readable tests in place.
- Parallelization markers (`[P]`) are used conservatively and consistently. The marked parallel tasks target distinct files in practice (tests under `backend/tests/...` and `frontend/tests/...`, models under `backend/src/social/models/...`, repositories under `backend/src/social/repositories/...`). I found no `[P]` tasks that would write the same file paths concurrently.
- Within US1 the declared ordering is coherent: models & repositories precede services, services precede controllers/realtime/front-end consumers, and frontend composition follows backend contract/service completion.
- Phase-level dependencies (Phase 2 blocking Phase 3) are explicit and intentional; polish tasks depend on the story implementation as expected.

### Minor Notes

- The tasks include explicit model and repository work for idempotency and rate-limit state (e.g., `T026`, `T031`, `T033`) which is good. However, machine-readable HTTP/realtime contracts are checked in `T013`–`T016` tests; earlier analysis flagged that the `specs/*/contracts` artifacts need updates (idempotency header name, 429 semantics). That is a specification/contract artifact gap, not a task-sequencing blocker — it should be addressed via `/speckit.specify` and then the contract tests (`T013`..`T016`) can be updated to assert the canonical shapes.

### Validation Result

- **Pass.** There are no invalid blocking dependencies in the `specs/024-direct-messages/tasks.md` sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order.

### Recommended Next Steps

1. Run `/speckit.specify` to add the small machine-readable contract edits (idempotency field/header canonicalization, `429` / `Retry-After`, and dedupe response shape). This will make the contract tests (`T013`–`T016`) deterministic.
2. After spec updates, run `/speckit.tasks` to ensure test files and contract assertions match the updated schemas and headers.

Would you like me to apply the small contract/spec edits now (I can add `clientMessageId` to the `DirectMessageCreate` schema, define a canonical dedupe-response, and add `429`/`Retry-After`), or produce patch diffs for review first?

## UC-25

There were two real task-sequencing issues in `specs/025-maintain-player-elo/tasks.md`, and both have been fixed.

The first issue was hidden shared-file contention across the user-story phases. The prior dependency section said US2 and US3 could begin after the Foundational phase, but in practice those phases extend files already introduced earlier in the sequence:

- `backend/src/api/competitiveRating/competitiveRatingRoutes.js`
- `frontend/src/state/competitiveRating/competitiveRatingState.ts`
- `frontend/src/components/competitiveRating/CompetitiveRatingBadge/CompetitiveRatingBadge.tsx`
- `frontend/src/pages/CompetitiveProfilePage.test.tsx`
- `frontend/src/pages/RankedQueuePage.test.tsx`
- `frontend/src/pages/MatchPage.test.tsx`

That did not create a circular dependency, but it did create an unsafe execution model because US2 and US3 were described as parallelizable while still depending on shared surfaces established in earlier stories.

The second issue was in Phase 6. The prior task list marked `T049`, `T052`, and `T053` as parallelizable and the parallel-opportunities note implied that they could run together, even though all of them write to the same file:

- `validations/tasks.md`

That made the previous sequencing unsafe because those tasks would have competed for the same output artifact.

### Actions Taken

I updated `specs/025-maintain-player-elo/tasks.md` to make the real sequencing explicit:

- Phase dependencies now state:
  - **US2 depends on US1**
  - **US3 depends on US2**
- User-story dependency notes now explicitly call out the shared route/store/component/page-test files that force that order.
- The “Within Each User Story” section now states that later stories must wait when they extend shared files created earlier.
- The parallel-opportunities section now says:
  - US2 parallel work starts only **after US1 completes**
  - US3 parallel work starts only **after US2 completes**
  - Phase 6 tasks that append evidence to `validations/tasks.md` must run **sequentially**
- I removed the `[P]` markers from `T049`, `T052`, and `T053` so the checklist itself no longer claims unsafe parallel execution.

### Post-Fix Assessment

After those corrections, there are no invalid blocking dependencies in the UC-25 task sequence.

The remaining dependencies are intentional and valid:

- Setup first, then Foundational work, is correct.
- Phase 2 is appropriately blocking because repository, policy, routing, operational-event, match-projection, API-client, and shared-state scaffolding are common prerequisites.
- US1, US2, and US3 now have an explicit, non-circular order that matches the actual shared-file surfaces they extend.
- Phase 6 still allows genuinely independent documentation tasks to run in parallel, while evidence-writing tasks are now correctly serialized.

### Validation Result

- Status: Pass after task-sequencing refinement
- Remaining invalid blockers: 0
- Files updated during remediation:
  - `specs/025-maintain-player-elo/tasks.md`

## UC-26

There are phase-level blocking dependencies in `specs/026-update-match-elo/tasks.md`, but they are intentional and valid rather than problematic blockers.

Setup first, then foundational work, is correct. Phase 2 is explicitly marked as a blocking prerequisite before all user stories, and that is appropriate because the shared match-rating models, repository, request-policy enforcement, orchestration shell, API route scaffolding, and frontend state/client scaffolding are prerequisites for every story.

After Phase 2, the task sequence remains coherent and non-circular:

- US1 establishes the finalized-result processing path, finalized self-only retrieval behavior, and the initial post-match presentation surfaces.
- US2 extends those same backend and frontend surfaces with non-final states, rollback, adjudication, retry, and hold behavior. The task list explicitly sequences US2 after US1 because both stories modify `matchRatingProcessingOrchestrator.js`, `matchRatingOutcomeQueryService.js`, `matchRatingOutcomeApiClient.ts`, `matchRatingOutcomeState.ts`, and `MatchResultsPage.tsx`.
- US3 extends the same finalized-processing and presentation surfaces with provisional-policy behavior after US2 has stabilized the shared files.

I also checked the likely shared-file contention areas created by the recent analyze remediation:

- The new access-control tasks remain safe because the contract and integration test tasks write separate files, while the shared request-policy/controller/orchestrator files stay in non-parallel implementation tasks.
- The participant-rating-state retrieval and validation work is now explicitly tied to `T012` and validated by `T031`, which preserves the intended “foundation before story behavior” order instead of introducing a hidden dependency later in the sequence.
- The Phase 6 evidence-writing tasks remain correctly serialized. `T052`, `T053`, `T054`, and `T055` all append to `validations/tasks.md`, and the parallel-opportunities section already says those tasks must run sequentially. `T047` and `T051` both touch `quickstart.md`, but only `T047` is marked `[P]`, so the checklist itself does not claim unsafe concurrent execution there.

So, there are no invalid blocking dependencies in the UC-26 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

### Validation Result

- Status: Pass
- Remaining invalid blockers: 0
- Files updated during remediation:
  - None

## UC-27

There was one real blocking dependency in `specs/027-view-opponent-elo/tasks.md`, and it has been fixed.

The issue was in Phase 6. `T056` originally asked to record CI gate evidence for build, contract tests, integration tests, and lint coverage before the task list actually ran the contract tests, integration tests, and lint commands. That created a backward dependency because the summary task depended on outputs that would only be produced later by `T057`, `T058`, and `T059`.

I fixed this by reordering the final validation tasks so the sequence now matches the actual evidence flow:

- `T055` runs the CI-required build command(s)
- `T056` runs contract tests
- `T057` runs integration tests
- `T058` runs lint
- `T059` records the combined CI gate evidence after all required outputs exist

After that correction, the remaining dependencies are intentional and valid:

- Setup first, then foundational work, is correct.
- Phase 2 is appropriately blocking because the shared models, repository, authorization policy, controller and route scaffolding, response mapper, and frontend client and state scaffolding are prerequisites for all three stories.
- US2 is correctly sequenced after US1 because both stories extend the same query, response-mapper, badge, state, and page surfaces.
- US3 is correctly sequenced after US2 because it further extends those same shared backend and frontend files with restricted-display and retry behavior.
- The Phase 6 evidence-writing tasks are now aligned with the order of evidence production, so there is no remaining hidden blocker in the final validation path.

So, there are no remaining invalid blocking dependencies in the UC-27 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

### Validation Result

- Status: Pass after task-sequencing refinement
- Remaining invalid blockers: 0
- Files updated during remediation:
  - `specs/027-view-opponent-elo/tasks.md`

### Implementation Evidence (2026-03-24)

- Backend implementation completed the UC-27 match participant rating slice: match-scoped request and panel-state models, SQLite-backed participant rating repository behavior, visibility-policy evaluation, retry and reconnect orchestration, response mapping, and `GET /api/matches/{matchId}/participants/ratings` controller plus route wiring.
- Frontend implementation completed the UC-27 roster and participant-panel slice: match participant rating API client, shared state store, `ParticipantRatingBadge`, `ParticipantRatingStatusNotice`, `PreMatchRoomPage`, and `MatchPage` wiring for loading, exact rating, provisional or unrated, `rating hidden`, temporary-unavailable, retry, and reconnect flows.
- Requirement and acceptance coverage is traceable through the new automated suites:
  - `AT-27-01`, `FR-001`, `FR-001a`, `FR-001b`, `FR-002`, `FR-003`, `FR-010`, `FR-012`, `FR-013`, and `FR-013a` are exercised by `tests/contract/match-participant-ratings/get-match-participant-ratings.us1.contract.test.js`, `tests/integration/match-participant-ratings/test_at27_01_ranked_exact_display.integration.test.js`, `tests/integration/match-participant-ratings/test_loading_state_and_stale_value_suppression.integration.test.js`, `tests/integration/match-participant-ratings/test_participant_identity_alignment.integration.test.js`, and the related page/component tests in `frontend/src/pages/` and `frontend/src/components/matchRoster/`.
  - `AT-27-02`, `FR-004`, and `FR-016` are exercised by `tests/contract/match-participant-ratings/get-match-participant-ratings.us2.contract.test.js`, `tests/integration/match-participant-ratings/test_at27_02_provisional_unrated.integration.test.js`, and `tests/integration/match-participant-ratings/test_mixed_state_provisional_roster.integration.test.js`.
  - `AT-27-03`, `FR-007`, `FR-007a`, `FR-008`, `FR-008a`, `FR-009`, `FR-014`, and `FR-015` are exercised by `tests/contract/match-participant-ratings/get-match-participant-ratings.us3.retry.contract.test.js`, `tests/integration/match-participant-ratings/test_at27_03_temporary_unavailable_retry.integration.test.js`, `tests/integration/match-participant-ratings/test_reconnect_reload_and_roster_change.integration.test.js`, and the related retry/reconnect notice, badge, and page tests in `frontend/src/components/matchRoster/` and `frontend/src/pages/`.
  - `AT-27-04`, `FR-005`, and `FR-006` are exercised by `tests/contract/match-participant-ratings/get-match-participant-ratings.us3.restricted.contract.test.js`, `tests/integration/match-participant-ratings/test_at27_04_restricted_rating_hidden.integration.test.js`, and the related restricted-display badge, notice, and page tests in `frontend/src/components/matchRoster/` and `frontend/src/pages/`.
- Targeted backend UC-27 coverage passed at 100% statements, branches, functions, and lines with:
  - `cd backend && npx c8 --include='src/models/matchParticipantRatings/**' --include='src/services/matchParticipantRatings/**' --include='src/repositories/matchParticipantRatings/**' --include='src/api/matches/matchParticipantRatingsController.js' --include='src/api/matches/matchParticipantRatingsRoutes.js' --check-coverage --branches 100 --functions 100 --lines 100 --statements 100 node --test tests/unit/uc27-participant-ratings-models.test.js tests/unit/uc27-participant-ratings-services.test.js ../tests/contract/match-participant-ratings/*.test.js ../tests/integration/match-participant-ratings/*.test.js`

### Automated Validation Evidence (2026-03-24)

- `node --test backend/tests/unit/uc27-participant-ratings-models.test.js backend/tests/unit/uc27-participant-ratings-services.test.js` -> passed.
- `node --test tests/contract/match-participant-ratings/*.test.js` -> passed for the 4 UC-27 contract files.
- `node --test tests/integration/match-participant-ratings/*.test.js` -> passed for the 8 UC-27 integration files.
- `npm run build` -> passed for backend and frontend workspaces.
- `npm run lint` -> passed for the repository, including changed backend and frontend surfaces.
- `npm run test -w frontend` -> passed with 113 test files and 492 tests.
- `npm run coverage -w frontend` -> passed with 100% statements, branches, functions, and lines.
- `npm run prepush` -> passed, including repository build, lint, backend 100% coverage, and frontend 100% coverage.
- `npm run test -w backend -- <explicit UC-27 files>` was also rerun successfully, but the backend workspace `test` script always includes its full default suite globs before appended file arguments, so the authoritative UC-27 slice for T056 and T057 remains the focused `node --test tests/contract/match-participant-ratings/*.test.js` and `node --test tests/integration/match-participant-ratings/*.test.js` commands above.

### Outstanding Manual Validation

- `T053` remains open. Automated tests validate loading-state transitions, temporary-unavailable notices, retry scheduling, partial-success handling, and reconnect reload semantics, but the acceptance-scale timing populations required by `SC-001`, `SC-001a`, and `SC-004a` (100 ranked exact-display runs, 100 mixed-state pre-match or in-match runs, and 30 temporary-outage runs with measured latency thresholds) were not executed during this implementation session.
- `T054` remains open. `SC-006` requires a moderated player-comprehension review with at least 20 players, and that human-run validation has not yet been performed.

## UC-28

There was one real task-sequencing dependency issue in `specs/028-elo-matchmaking/tasks.md`, and it has been fixed.

The problem was in the story-dependency and team-strategy sections. The task file treated `US2` and `US3` as effectively independent after `US1`, but that was not actually true. `US2` and `US3` both refine the same queue-status and page surfaces:

- `backend/src/services/matchmaking/rankedMatchmakingStatusMapper.js`
- `frontend/src/components/matchmaking/RankedQueueStatus/RankedQueueStatus.tsx`
- `frontend/src/components/matchmaking/RankedQueueStatus/RankedQueueStatus.test.tsx`
- `frontend/src/components/matchmaking/RankedQueueStatus/RankedQueueStatus.stories.tsx`
- `frontend/src/pages/RankedQueuePage.tsx`

That created a hidden blocker because the dependency graph implied `US3` could start directly after `US1`, and the parallel team strategy assigned `US2` and `US3` to different developers at the same time even though they would contend on those shared files.

I fixed this by updating the sequence documentation in `tasks.md`:

- `US3` now explicitly follows `US2` in the User Story Dependencies section.
- The dependency graph now reflects `US1 -> US2 -> US3 -> US4`.
- The parallel team strategy no longer claims `US2` and `US3` can proceed simultaneously on those shared queue-status surfaces.
- The notes section now states that the recommended order sequences `US2` before `US3` specifically to avoid shared-file contention.

After that refinement, the remaining blocking dependencies are intentional and valid:

- Setup first, then foundational work, is correct.
- Phase 2 is appropriately blocking because the shared domain models, repository, authorization policy, status mapper, API client, controller, routes, and realtime publisher are common prerequisites for all user stories.
- `US1` correctly establishes the baseline queue-entry, status, and match-assignment path.
- `US2` extends the queue lifecycle with expansion, timeout, reconnect or resync, and fresh re-entry behavior.
- `US3` then extends those same stabilized queue-status and page surfaces with provisional-matchmaking behavior.
- `US4` correctly depends on the earlier queue, status, reservation, and notification behavior before layering recovery and duplicate-assignment safeguards.

So, there are no remaining invalid blocking dependencies in the UC-28 task sequence. The blocking dependencies that remain are necessary, clearly declared, and now consistent with the actual shared-file execution order.

### Validation Result

- Status: Pass after task-sequencing refinement
- Remaining invalid blockers: 0
- Files updated during remediation:
  - `specs/028-elo-matchmaking/tasks.md`

## UC-29

There were two real task-sequencing issues in `specs/029-competitive-leaderboard/tasks.md`, and both have been fixed.

The first issue was in `US2`. `T023` was marked `[P]` even though it extends the same two test files already owned by `T021` and `T022`:

- `tests/contract/leaderboards/competitiveLeaderboardOwnRank.contract.test.ts`
- `tests/integration/leaderboards/competitiveLeaderboardOwnRank.integration.test.ts`

That made the prior parallelization unsafe because `T021`, `T022`, and `T023` could not actually run concurrently without file contention.

The second issue was in Phase 6. `T040` was marked `[P]` even though it adds source-file purpose comments and function-level documentation to files that are still being finalized by earlier implementation and polish tasks, including:

- `backend/src/services/leaderboards/competitiveLeaderboardService.ts`
- `backend/src/api/leaderboards/competitiveLeaderboardController.ts`
- `frontend/src/components/leaderboard/CompetitiveLeaderboard/CompetitiveLeaderboard.tsx`

That created a hidden blocker because the task list implied `T040` could run in parallel with work that still mutates those same files.

I fixed this by updating `tasks.md`:

- Removed the `[P]` marker from `T023`.
- Removed the `[P]` marker from `T040`.
- Added an explicit within-story dependency note stating that follow-up tasks touching the same test or source files must run after the earlier file-owning task.
- Added a Phase 6 dependency note clarifying that `T038` and `T039` can run in parallel, `T040` follows completion of the touched implementation files, `T041` follows the documentation updates it records, and `T042` runs last.

After those refinements, the remaining dependencies are intentional and valid:

- Setup first, then foundational work, is correct.
- Phase 2 is appropriately blocking because the shared request/response types, policy helpers, repository interface, service skeleton, API client, and shared state container are prerequisites for all user stories.
- `US1` correctly establishes the baseline leaderboard retrieval and rendering path.
- `US2` extends those surfaces with own-rank and `admin`-parity behavior without introducing circular dependencies.
- `US3` then adds failure-recovery and empty-state behavior on top of the shared service, controller, state, and leaderboard surface established earlier.
- The final validation task now clearly depends on the implementation, documentation, and quickstart updates being complete.

So, there are no remaining invalid blocking dependencies in the UC-29 task sequence. The blocking dependencies that remain are necessary, clearly declared, and now consistent with the actual shared-file execution order.

### Validation Result

- Status: Pass after task-sequencing refinement
- Remaining invalid blockers: 0
- Files updated during remediation:
  - `specs/029-competitive-leaderboard/tasks.md`

## UC-30

There are phase-level blocking dependencies in `specs/030-single-player-practice/tasks.md`, but they are intentional and valid (not problematic blockers).

Setup first, then foundational work, is correct. Phase 2 is explicitly marked as a blocking prerequisite before all user stories, and that is appropriate because shared practice types/repository, NHL validation gateway, startup retry/timeout policy, structured rejection payload builder, and access guard middleware are common prerequisites for all story behavior.

After Phase 2, the sequence remains parallelizable as documented. US1/US2/US3 can proceed in parallel at story level, while each story preserves coherent internal ordering (contract/integration tests first, then backend services/endpoints, then frontend integration and traceability updates).

The dependencies are internally consistent and non-circular. Story-level tasks that rely on shared middleware/policies are correctly placed after foundation, and cross-cutting remediation tasks from the UC-30 analyze findings (auth/authz coverage, component test + Storybook work, CI gate, and SC-001/SC-005/SC-007 evidence tasks) are positioned in Phase 6 as closure tasks without creating deadlock loops.

The dependency declarations in the execution-order section are coherent: setup enables foundation, foundation blocks all stories, user stories depend only on foundation and can run in parallel afterward, and polish depends on selected story completion.

So, there are no invalid blocking dependencies in the UC-30 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

## UC-31

There are phase-level blocking dependencies in `specs/031-view-solution-steps/tasks.md`, but they are intentional and valid (not problematic blockers).

Setup first, then foundational work, is correct. Phase 2 is explicitly marked as a blocking prerequisite before all user stories, and that is appropriate because shared availability constants, ownership/authz guard middleware, read-condition signature logic, response schema validation, and telemetry hooks are common prerequisites for all story behavior.

After Phase 2, the sequence remains parallelizable as documented. US1/US2/US3 can proceed with story-level independence after foundation, while each story preserves coherent internal ordering (contract/integration tests first, then backend services/routes, then frontend client/component integration and test/story updates).

Within stories, dependencies are consistent and non-circular. US3 depends on stable endpoint semantics introduced by US1/US2 (explicitly declared), which is valid sequencing and does not create deadlock loops.

Cross-cutting tasks added from UC-31 analyze outcomes (component Storybook + component test coverage, unauthorized/cross-session access test coverage, SC-003 usability evidence tasks, strengthened traceability checks, and explicit targeted test-run recording) are placed in consistent late phases and function as closure gates without introducing circular dependencies.

The dependency declarations in the execution-order section are internally consistent: setup enables foundation, foundation blocks all stories, user stories depend on foundation and can proceed in parallel afterward, and polish depends on selected story completion.

So, there are no invalid blocking dependencies in the UC-31 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

## UC-32

There are phase-level blocking dependencies in `specs/032-validate-connection-steps/tasks.md`, but they are intentional and valid (not problematic blockers).

Setup first, then foundational work, is correct. Phase 2 is explicitly marked as a blocking prerequisite before all user stories, and that is appropriate because shared submission-outcome constants, active-rule-profile policy helpers, challenge-owner authorization middleware, authoritative teammate-data provider interfaces, response mapping utilities, traceability scaffolding, CR-002 boundary-verification documentation, and CI workflow setup are common prerequisites for all story behavior.

After Phase 2, the sequence remains parallelizable as documented. US1/US2/US3 can proceed with story-level independence after foundation completion, while each story preserves coherent internal ordering (contract/integration tests first, then backend models/services/routes/controllers, then frontend components/tests/Storybook, then API service wiring).

Within stories, dependencies are consistent and non-circular:

- US1 establishes the core challenge-state retrieval and valid-step acceptance flow.
- US2 extends submission handling with rejection paths (invalid/unrecognized/temporary-unavailable), retry-window boundary precedence (FR-015a), and unchanged-state guarantees, building on the submission pipeline created in US1. This is valid sequencing because US2 rejection logic depends on the shared submission service infrastructure initialized in US1.
- US3 handles cancel-before-submit lifecycle without validation execution, depending only on foundational draft-submission primitives and the shared submission service interface established in Phase 2 and extended by US1. US3 is independent of US2 rejection logic and can proceed in parallel with US2 after US1 completion.

Phase 6 (Polish & Cross-Cutting) tasks include constitution-compliant evidence collection (SC-001 through SC-010 sample-threshold validations with recorded results, quickstart execution notes, plan-validation updates, explicit contract/integration suite command execution with output capture, and constitution-gate evidence checklist validation). These tasks are positioned after core story implementation and function as closure gates without introducing circular or deadlocking dependencies.

The dependency declarations in the execution-order section are internally consistent: setup enables foundation, foundation blocks all stories, US1 enables US2/US3 (with US2 depending explicitly on US1 submission pipeline while US3 can proceed independently after foundational readiness), and polish depends on selected story completion.

The documented parallel execution examples explicitly show which tasks can run concurrently within and across stories (e.g., US1 tests T014/T015/T016 can run in parallel, US1 models/components T017/T018/T021/T022 can run in parallel; US2/US3 follow similar patterns after US1 pipeline readiness).

So, there are no invalid blocking dependencies in the UC-32 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

### UC-32 execution evidence

- Added focused backend UC-32 contract tests for active-state access, accepted submissions, invalid recognized submissions, and unrecognized-player submissions.
- Added focused backend UC-32 contract tests for dependency-unavailable retry-window boundary semantics, including automatic recovery before the boundary and finalized temporary-unavailable responses at the boundary.
- Added focused backend UC-32 integration tests for consecutive valid progression and invalid-then-valid unchanged-state behavior with authorization denials.
- `node --test backend/tests/unit/uc30-practice-services.test.js backend/tests/contract/uc32-*.test.js backend/tests/integration/uc32-*.test.js` -> passed with 8 tests passed, 0 failed.
- `npm run prepush` -> passed, including repository build, lint, backend 100% coverage, and frontend 100% coverage.

## UC-33

There are phase-level blocking dependencies in `specs/033-view-connection-path/tasks.md`, but they are intentional and valid (not problematic blockers).

Setup first, then foundational work, is correct. Phase 2 is explicitly marked as a blocking prerequisite before all user stories, and that is appropriate because shared path-view domain models, ownership authorization middleware, response/error mappers, route wiring, frontend API wrappers, and shared fixtures are common prerequisites for all story behavior.

After Phase 2, the sequence remains parallelizable as documented. US1/US2/US3 can proceed with story-level independence after foundation, while each story preserves coherent internal ordering (tests first, then backend services/controllers/routes, then frontend state/components and Storybook coverage).

Within stories, dependencies are consistent and non-circular. US2 and US3 both build on the same foundational and US1-established retrieval/view primitives, but there is no reverse dependency chain that would create deadlock loops. The recommended completion order (`US1 -> US2 -> US3`) is valid for incremental delivery and does not conflict with the stated parallel execution model.

Phase 6 (Polish & Cross-Cutting) tasks are closure tasks (SC-007 latency evidence, SC-006 usability evidence, CI workflow gate, documentation updates, and full-suite result capture). Their placement after core story implementation is appropriate and does not block earlier phases or create circular dependencies.

So, there are no invalid blocking dependencies in the UC-33 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

## UC-34

There are phase-level blocking dependencies in `specs/034-view-optimal-solution/tasks.md`, but they are intentional and valid (not problematic blockers).

Setup first, then foundational work, is correct. Phase 2 is explicitly marked as a blocking prerequisite before all user stories, and that is appropriate because shared optimal-solution domain types, ownership/non-disclosure policy helpers, FR-015 policy evaluator, shared response DTO builders, and route wiring are common prerequisites for all story behavior.

After Phase 2, the sequence remains parallelizable as documented. US1/US2/US3 can proceed in parallel at story level, while each story preserves coherent internal ordering (contract/integration/component tests first, then backend services/controllers/routes, then frontend API/state/component integration).

Within stories, dependencies are consistent and non-circular. US1 provides the MVP retrieval and ownership-denial semantics, US2 extends retrieval outcomes with unavailable/temporary-unavailable handling and policy-window evaluation, and US3 adds close/cancel lifecycle behavior. US2 and US3 both reuse shared retrieval/service/UI surfaces, but there is no reverse dependency chain that would create deadlock loops.

Phase 6 (Polish & Cross-Cutting) tasks are closure tasks (player-facing guidance, Storybook state coverage, full-suite execution with SC evidence capture, traceability/constitution evidence updates, and source-file/function documentation updates). Their placement after core story implementation is appropriate and does not block earlier phases or create circular dependencies.

The dependency declarations in the execution-order section are internally consistent: setup enables foundation, foundation blocks all stories, user stories depend on foundation and can proceed in parallel after completion, and polish depends on selected story completion. Recommended merge order (`US1 -> US2 -> US3`) is a sequencing preference, not a blocking deadlock.

So, there are no invalid blocking dependencies in the UC-34 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

## UC-35

There was one real blocking dependency in `specs/035-real-game-validation/tasks.md`, and it has been fixed.

The original Phase 6 order placed `T048` before `T056`. That was backwards for UC-35 because `T048` runs the contract and integration suites and records execution notes, while `T056` adds the authoritative latency instrumentation explicitly required to support `FR-014a` and the `T017` timing-validation path. In that order, the final validation step could have run before the measurement support it depends on existed.

I fixed this by reordering the Phase 6 tasks so `T056` now comes before `T048`.

After that correction, the remaining dependencies are intentional and valid:

- Setup first, then foundational work, is correct.
- Phase 2 is explicitly blocking before all user stories, and that is appropriate because schema definitions, auth/session guards, identity resolution, evidence lookup, evidence persistence, real-time publishing, and shared frontend state/client scaffolding are common prerequisites.
- Within each user story, tests still come first, then backend implementation, then frontend integration, which is coherent and non-circular.
- US2 and US3 remain valid after Phase 2 because they extend the shared validation pipeline without depending on future-phase artifacts.
- The added UC-35 remediation tasks (`T049`-`T056`) now fit the declared execution model: evidence-review access and convergence tests sit inside their owning story phases, and the latency instrumentation now precedes final suite execution.

So, there are no remaining invalid blocking dependencies in the UC-35 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

### Validation Result

- Status: Pass after minor task-sequencing refinement
- Remaining invalid blockers: 0
- Files updated during remediation:
  - `specs/035-real-game-validation/tasks.md`

## UC-36

There was one real blocking dependency in `specs/036-display-connection-metadata/tasks.md`, and it has been fixed.

In Phase 5, the original US3 ordering put `T032` before `T033`:

- `T032` implemented missing-field detection and review-flag creation in `backend/src/services/connectionMetadataService.js`
- `T033` persisted review-flag records and transparency notice text in `backend/src/services/connectionMetadataRepository.js`

That sequence was backwards for the declared execution model. The service task depends on repository persistence support being available first, and the task rules in the file already say persistence helpers should come before service orchestration. Leaving the order as-is would have made the service task depend on a later task in the same story phase.

I fixed this by swapping the two tasks:

- `T032` now persists review-flag records and transparency notice text in `backend/src/services/connectionMetadataRepository.js`
- `T033` now implements missing-field detection and review-flag creation in `backend/src/services/connectionMetadataService.js`

After that correction, the remaining dependencies are intentional and valid:

- Setup first, then Foundational work, is correct.
- Phase 2 is explicitly blocking before all user stories, and that is appropriate because shared models, repository helpers, access helpers, realtime plumbing, and frontend client adapters are common prerequisites.
- Within each user story, tests still come first, then backend implementation, then frontend integration and Storybook closure, which is coherent and non-circular.
- US2 and US3 validly depend on US1’s primary snapshot and live-display pipeline, and US4 validly depends on US1 with declared integration points from US2 and US3.
- Phase 7 remains a closure phase and does not introduce any reverse dependency on later artifacts.

So, there are no remaining invalid blocking dependencies in the UC-36 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

### Validation Result

- Status: Pass after minor task-sequencing refinement
- Remaining invalid blockers: 0
- Files updated during remediation:
  - `specs/036-display-connection-metadata/tasks.md`

## UC-37

There are phase-level blocking dependencies in `specs/037-player-relationship-graph/tasks.md`, but they are intentional and valid rather than problematic blockers.

Setup first, then Foundational work, is correct. Phase 2 is explicitly marked as blocking before all user-story implementation, and that is appropriate because shared batch-state enums, graph repository primitives, request validation, RBAC-protected route shells, and observability helpers are common prerequisites for every story.

After Phase 2, the task sequence remains coherent and non-circular:

- US1 establishes the base ingestion, graph upsert, batch submission, validation-query, and query-ready timing flow.
- US2 depends on US1's ingestion path, and that dependency is explicitly declared in both the phase dependency notes and the user-story dependency notes.
- US3 depends on US1's ingestion/query path, and that dependency is also explicitly declared rather than hidden.

I also checked the parallel markers and polish tasks for hidden blockers:

- `T003`, `T005`, `T006`, `T008`, and `T009` are safe `[P]` tasks because they target different files after the required setup step.
- The test-first tasks in each story phase are intentionally front-loaded and do not create deadlocks; they are expected to fail before implementation.
- Phase 6 does not introduce a blocking loop. `T030` and `T031` can run after implementation completes, and `T032` correctly sits at the end as the full-suite validation step.
- The earlier dependency wording for US2 and US3 already matches the real execution model: both are independently verifiable after the shared ingestion/query path exists.

So, there are no invalid blocking dependencies in the UC-37 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

## UC-38

There was one real task-sequencing inconsistency in `specs/038-daily-connection-refresh/tasks.md`, and it has been fixed.

The implementation phases themselves were mostly sound: Setup precedes Foundational, Foundational blocks all story work, and each user story preserves a coherent internal order with tests before implementation. The real issue was in the execution-order notes and the parallel team guidance.

The prior task file said:

- US2 depends functionally on US1 refresh orchestration surfaces
- US3 depends functionally on US1 publication surfaces and foundational dataset-binding infrastructure

But it also said:

- user stories can proceed in parallel after Foundational
- the parallel team strategy could assign Developer B to US2 and Developer C to US3 immediately after Foundational

That was inconsistent. It did not create a circular dependency, but it did create an unsafe execution model because US2 and US3 both extend shared US1 publication surfaces. As written, the dependency notes and team strategy could cause premature parallel work on shared files before US1 stabilized them.

### Actions Taken

I updated `specs/038-daily-connection-refresh/tasks.md` to make the real sequencing explicit:

- The phase dependency section now states that US1 starts first as the MVP slice.
- It explicitly states that US2 depends on US1 refresh orchestration/publication surfaces.
- It explicitly states that US3 depends on US1 publication surfaces and foundational dataset-binding infrastructure.
- It clarifies that US2 and US3 may overlap only after the shared US1 surfaces they extend are stable enough to avoid blocking file contention.
- The `Parallel Opportunities` section now includes a shared-surface note explaining that US2 and US3 are not fully parallel story tracks until US1 stabilizes the shared files.
- The `Parallel Team Strategy` section now sequences the team correctly: finish Setup + Foundational, implement US1 first, then branch US2 and US3 after US1 shared publication surfaces stabilize.

### Post-Fix Assessment

After that refinement, there are no invalid blocking dependencies in the UC-38 task sequence.

The remaining dependencies are intentional and valid:

- Setup first, then Foundational work, is correct.
- Phase 2 is appropriately blocking because shared models, repositories, authorization, response mapping, traceability support, and authoritative dataset binding are common prerequisites.
- US1 is correctly first because it establishes the refresh and publication surfaces extended later by US2 and US3.
- US2 extends the failure/fallback path on top of the same refresh lifecycle established in US1.
- US3 extends overlap-safe dataset binding after the publication lifecycle and binding infrastructure are established.
- Phase 6 validation and documentation tasks remain correctly placed after implementation work.

### Validation Result

- Status: Pass after task-sequencing refinement
- Remaining invalid blockers: 0
- Files updated during remediation:
  - `specs/038-daily-connection-refresh/tasks.md`

## UC-39

There are phase-level blocking dependencies in `specs/039-explain-valid-connection/tasks.md`, but they are intentional and valid rather than problematic blockers.

The sequence is coherent and non-circular:

- Phase 1 setup creates the backend, frontend, client, and test scaffolding needed by all later work.
- Phase 2 is correctly blocking because the shared explanation models, repository helpers, access helpers, orchestration service, realtime channel, and frontend payload adapters are common prerequisites for every user story.
- User Story 1 is correctly first because it establishes the accepted-explanation lifecycle, live publication path, and history retrieval surfaces reused by the later stories.
- User Story 2 validly depends on User Story 1 because rejection suppression is defined relative to the accepted-explanation interfaces established there.
- User Story 3 validly depends on User Story 1 because additional supporting-record review extends the accepted explanation snapshot and live-display pipeline rather than introducing a separate workflow.
- User Story 4 validly depends on User Story 1 and no longer has a hidden dependency on User Story 3; its warning and history-replay behavior can be implemented after the accepted-explanation lifecycle exists.

I also checked the task list for hidden blockers caused by file contention or contradictory sequencing notes:

- The tests-first tasks in each story are intentionally front-loaded and do not create deadlocks; they are expected to fail before implementation.
- Tasks marked `[P]` that run in the same phase write to different files or to shared scaffolds that are already created earlier in the sequence.
- The polish tasks are closure tasks only. They do not ask for later-phase evidence to exist before the sequence produces it, and they do not create a backward dependency into earlier phases.
- The dependency notes and parallel-opportunity guidance are internally consistent with the current US4 dependency wording.

So, there are no invalid blocking dependencies in the UC-39 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

### Validation Result

- Status: Pass
- Remaining invalid blockers: 0
- Files updated during remediation:
  - None

## UC-40

There are phase-level blocking dependencies in `specs/040-update-match-realtime/tasks.md`, but they are intentional and valid (not problematic blockers).

Setup first, then foundational work, is correct. Phase 2 is explicitly marked as a blocking prerequisite before all user stories, and that is appropriate because shared versioning, connection/action schemas, event/version guard utilities, session-role middleware, and reliability/traceability primitives are common prerequisites for all story behavior.

After Phase 2, the sequence remains parallelizable as documented. US1/US2/US3 can proceed in parallel at story level, while each story keeps coherent internal ordering (tests/contracts first, then core services/endpoints, then frontend integration where applicable).

Cross-cutting tasks added from analysis outcomes (Storybook/component-structure tasks, CI workflow gate task, and explicit SC-001/SC-003 latency-threshold assertion tasks) are positioned in Phase 6 and do not introduce circular or deadlocking dependencies with core story implementation.

The dependency declarations in the execution-order section are internally consistent: user stories are independent after foundation, polish depends on desired story completion, and no task requires a later phase artifact to unblock earlier phases.

So, there are no invalid blocking dependencies in the UC-40 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

## UC-41

There are phase-level blocking dependencies in `specs/041-concurrent-match-handling/tasks.md`, but they are intentional and valid (not problematic blockers).

Setup first, then foundational work, is correct. Phase 2 is explicitly marked as a blocking prerequisite before all user stories, and that is appropriate because shared policy constants, availability/precedence evaluators, repositories, and traceability scaffolding are common prerequisites for all story behavior.

After Phase 2, the sequence remains parallelizable as documented. US1/US2/US3 can proceed in parallel at story level, while each story still preserves coherent internal ordering (tests/contracts first, then domain/service implementation, then controller wiring, then frontend integration).

Cross-cutting tasks that were identified in UC-41 analysis (explicit RBAC/authz guard and verification, active-match continuity validation, and Storybook/component-structure work) are now placed in Phase 6 and do not introduce circular or deadlocking dependencies with core story implementation.

The dependency declarations in the execution-order section are internally consistent: user stories depend only on the foundational phase, user stories are independent from one another, and polish depends on selected story completion rather than on future-phase artifacts.

So, there are no invalid blocking dependencies in the UC-41 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

## UC-42

There are phase-level blocking dependencies in `specs/042-synchronize-turn-timers/tasks.md`, but they are intentional and valid (not problematic blockers).

Setup first, then foundational work, is correct. Phase 2 is explicitly marked as a blocking prerequisite before all user stories, and that is appropriate because shared synchronization state-version utilities, connection lifecycle policy helpers (30-second reconnect window), desync policy constants (3-second persistent-desync threshold), WebSocket channel middleware, and diagnostics repository abstractions are common prerequisites for all story behavior.

After Phase 2, the sequence remains parallelizable as documented. US1/US2/US3 can proceed in parallel at story level, while each story preserves coherent internal ordering (contract/integration tests first, then domain models, then services/endpoints, then UI integration). The documented parallelization examples for US1/US2/US3 explicitly show which tasks can run concurrently across stories.

Within each story, the order (tests first, models before services, services before routes/UI) is coherent and does not create circular dependencies. Each user story has an independent test criterion and checkpoint.

Phase 7 (Analyze Remediation) tasks are positioned after story implementation and address constitution/coverage gaps identified in the analyze report (RBAC/session-validation guards, component tests/Storybook, overlap-boundary test, and loss-of-sync feedback assertions). These tasks do not block story implementation but rather formalize closure of critical issues before the global implementation start.

The dependency declarations in the execution-order section are internally consistent: setup enables foundation, foundation blocks all stories, user stories depend only on foundation and can proceed in parallel after foundation completion, polish depends on selected story completion, and remediation tasks close identified gaps without creating deadlock loops.

So, there are no invalid blocking dependencies in the UC-42 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

## UC-43

There are phase-level blocking dependencies in `specs/043-server-authoritative-state/tasks.md`, but they are intentional and valid (not problematic blockers).

Setup first, then foundational work, is correct. Phase 2 is explicitly marked as a blocking prerequisite before all user stories, and that is appropriate because shared action fingerprinting, replay policy, concurrent ordering policy, validation schemas, suspicious thresholds, authoritative mutation guards, and session/token authorization are common prerequisites for all story behavior.

After Phase 2, the sequence remains parallelizable as documented. US1/US2/US3 can proceed with story-level independence, while each story preserves coherent internal ordering (contract/integration tests first, then domain/service implementation, then route/realtime wiring, then frontend integration where applicable).

Within stories, the documented order (tests first, models/services before routes, routes before frontend integration) is coherent and does not create circular dependencies. The dependency graph explicitly notes:

- US2 depends on US1 action submission route (T021) for rejection flow integration, which is valid sequencing.
- US3 depends on US1 authoritative state versioning (T018/T020) for resync snapshot construction, which is valid sequencing.

These inter-story dependencies are necessary and do not create deadlock loops because US1 completes its MVP checkpoint before US2/US3 integration points are reached.

Phase 6 (Polish & Cross-Cutting) includes tasks added from analyze/checklist validation outcomes:

- T049-T051: Component tests and Storybook for ActionFeedbackPanel/GameplayInputGate (addresses C2 CRITICAL constitution gap).
- T052: Per-component folder refactoring (addresses C2 constitution requirement).
- T053: CI workflow gate (addresses constitution Principle IV test/CI mandate).
- T054-T056: Measurable SC assertions and edge-case integration coverage (addresses G2 AT traceability gap).

These polish tasks are positioned after core story implementation and do not introduce circular or deadlocking dependencies with story work. They function as closure gates for identified critical/high-severity issues from the analyze report.

The dependency declarations in the execution-order section are internally consistent: setup enables foundation, foundation blocks all stories, user stories depend only on foundation plus explicit inter-story integration points (US2→US1 route, US3→US1 versioning), and polish depends on target story completion rather than future-phase artifacts.

So, there are no invalid blocking dependencies in the UC-43 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

## UC-44

There are phase-level blocking dependencies in `specs/044-invalid-player-errors/tasks.md`, but they are intentional and valid (not problematic blockers).

Setup first, then foundational work, is correct. Phase 2 is explicitly marked as a blocking prerequisite before all user stories, and that is appropriate because normalization/guidance policies, retry-boundary evaluation, operational-signal service, validation orchestration, schemas, and access guards are shared prerequisites for all story behavior.

After Phase 2, the sequence remains parallelizable as documented. US1/US2/US3 can proceed in parallel at story level, while each story preserves coherent internal ordering (contract/integration/component tests first, then backend controllers/services, then frontend state/components/storybook integration).

Within stories, the dependencies are consistent and non-circular. US1 establishes core rejection flow, US2 extends reason aggregation/display semantics, and US3 adds retry-boundary/integrity/observability/access-control behaviors without introducing deadlock loops. Realtime reconnect/resync tasks (T046-T048) are placed after foundational and core rejection-flow tasks, which is valid sequencing.

Phase 6 (Polish & Cross-Cutting) tasks are closure tasks (source-file/function docs, CR-002 verification notes, SC-004 evidence capture, constitutional evidence summary, and user-facing help updates). Their placement after story implementation is appropriate and does not block earlier implementation phases or create circular dependencies.

The dependency declarations in the execution-order section are internally consistent: setup enables foundation, foundation blocks all stories, user stories can proceed in parallel after foundation, and polish depends on selected story completion.

So, there are no invalid blocking dependencies in the UC-44 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

## UC-45

There are phase-level blocking dependencies in `specs/045-prevent-duplicate-submissions/tasks.md`, but they are intentional and valid (not problematic blockers).

Setup first, then foundational work, is correct. Phase 2 is explicitly marked as a blocking prerequisite before all user stories, and that is appropriate because shared schema/middleware, canonical identity dependency handling, used-player reservation store, fail-closed dependency policy, deterministic conflict precedence policy, and realtime publisher contracts are common prerequisites for all story behavior.

After Phase 2, the sequence remains parallelizable as documented. US1/US2/US3 can proceed in parallel at story level, while each story preserves coherent internal ordering (contract/integration tests first, then backend services/routes, then frontend state/components/storybook integration where applicable).

Within stories, dependencies are consistent and non-circular. US2 and US3 reuse shared submission flow files after foundation, but there is no reverse dependency chain that would create deadlock loops. Story checkpoints and the declared completion order (US1 → US2 → US3) are valid for incremental delivery and do not conflict with the parallel execution model.

Phase 6 (Polish & Cross-Cutting) tasks are closure tasks (SC-006 latency assertion + measurement utility, CI workflow gate, frontend documentation update, contract/quickstart/traceability updates, and final suite execution). Their placement after core story implementation is appropriate and does not block earlier phases.

The dependency declarations in the execution-order section are internally consistent: setup enables foundation, foundation blocks all stories, user stories depend only on foundation, and polish depends on completed story scope.

So, there are no invalid blocking dependencies in the UC-45 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

## UC-46

There are phase-level blocking dependencies in `specs/046-graceful-disconnect-handling/tasks.md`, but they are intentional and valid (not problematic blockers).

Setup first, then foundational work, is correct. Phase 2 is explicitly marked as a blocking prerequisite before all user stories, and that is appropriate because shared connection-state lifecycle rules, timeout dissemination timing policy, reconnect identity guard, realtime publisher abstractions, and diagnostics scaffolding are common prerequisites for all story behavior.

After Phase 2, the sequence remains parallelizable as documented. US1/US2/US3 can proceed in parallel at story level, while each story preserves coherent internal ordering (contract/integration tests first, then backend services/controllers/realtime gateways, then frontend state/components/storybook integration).

Within stories, dependencies are consistent and non-circular. US1 handles disconnect continuity and status messaging, US2 handles reconnect + resync + identity protection, and US3 handles timeout/fallback outcome resolution including FR-007 dissemination latency guarantees. These story slices share foundational primitives but do not create reverse dependency chains that could deadlock execution.

Phase 6 (Polish & Cross-Cutting) tasks are closure tasks (traceability updates, targeted contract/integration command runs with recorded outputs, SC-005/SC-006 metric evaluation, documentation updates, and constitution-evidence checklist validation). Their placement after story implementation is appropriate and does not block earlier phases.

The dependency declarations in the execution-order section are internally consistent: setup enables foundation, foundation blocks all stories, user stories depend only on foundation and can proceed in parallel after foundation completion, and polish depends on selected story completion.

So, there are no invalid blocking dependencies in the UC-46 task sequence. The blocking dependencies that do exist are necessary, clearly declared, and consistent with the execution order section.

### UC-46 Traceability & Review

- Traceability: UC-46 / SC-46 / AT-46 mappings confirmed via spec, contract, and integration coverage.
- Data ownership boundary verified: SQLite identity/profile ownership unchanged; Neo4j gameplay graph ownership unchanged.

#### UC-46 Task Evidence Matrix

| Task | FR/SC/AT Coverage | Status | Notes |
|------|--------------------|--------|-------|
| T011-T014 | FR-001/FR-002/FR-003/FR-011/FR-013/FR-015, AT-46-01/AT-46-02, SC-006 | complete | Contract + integration tests added. |
| T022-T025 | FR-004/FR-005/FR-010/FR-014, AT-46-03/AT-46-04, SC-005/SC-007 | complete | Reconnect contract + integration tests added. |
| T034-T039 | FR-006/FR-007/FR-009/FR-012, AT-46-05/AT-46-06 | complete | Timeout contract + integration tests added. |
| T046-T047 | Contract + integration test runs | pending | Awaiting manual execution by user. |
| T048-T049 | SC-005/SC-006 metric evaluation | pending | Awaiting manual execution by user. |

## UC-26

### Validation Evidence

- Contract tests: `npm test -- tests/contract/match-rating-outcomes` (user reported pass; no summary output available).
- Integration tests: `npm test -- tests/integration/match-rating-outcomes`
  - Summary: tests 1208, pass 1208, fail 0, duration_ms 516978.853199
- Lint: `npm run lint` (completed successfully after fixing unused catch bindings).

### UC-26 Traceability & Review

- Traceability: UC-26 / SC-26 / AT-26 mappings confirmed via spec and test coverage (contract + integration suites).
- AT-26 automated coverage:
  - AT-26-01: tests/integration/match-rating-outcomes/test_at26_01_valid_finalized_rating_update.integration.test.js
  - AT-26-02: tests/integration/match-rating-outcomes/test_at26_02_invalidation_hold.integration.test.js
  - AT-26-03: tests/integration/match-rating-outcomes/test_at26_03_persistence_recovery.integration.test.js
  - AT-26-04: tests/integration/match-rating-outcomes/test_at26_04_provisional_processing.integration.test.js
- SC-006 moderated player-comprehension review: not run yet (pending manual study).

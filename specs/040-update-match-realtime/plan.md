# Implementation Plan: Update Matches in Real Time

**Branch**: `040-update-match-realtime` | **Date**: 2026-03-01 | **Spec**: [/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/040-update-match-realtime/spec.md](/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/040-update-match-realtime/spec.md)
**Input**: Feature specification from `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/040-update-match-realtime/spec.md`

## Summary

Implement UC-40 end-to-end so runtime behavior, API contracts, and tests are congruent with the latest FR semantics, including canonical NHL validation at action-receive time (FR-014), operational-signal retention/queryability (FR-016), quantified degraded-network reliability guarantees (FR-017), and measurable load-consistency behavior (FR-008), while preserving existing server-authoritative real-time behavior.

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend web framework, session/token validation utilities, real-time multiplayer transport layer, match-state service, React gameplay UI layer  
**Storage**: SQLite for identity/profile ownership; Neo4j ownership unchanged for NHL graph/gameplay validation; live match state and operational signals are session-domain runtime data for active matches and post-match review  
**Testing**: `npm test` and `npm run lint`, plus integration coverage for AT-40 flows and contract tests for real-time update, action validity, and operational signal interfaces  
**Target Platform**: Linux-hosted web game platform  
**Project Type**: Web application (frontend + backend split)  
**Performance Goals**: At least 95% of normal-play updates reflected to all connected players within 1 second and 100% within 3 seconds; at least 95% reconnect resync within 5 seconds; for a 5-minute degraded-network interval affecting one participant, resync within 10 seconds after recovery in at least 95% of validated sessions with 100% authoritative-state consistency  
**Constraints**: Normal expected load is 2-8 active participants per match and up to 100 concurrent active matches; conflict validity must be evaluated at receive time using turn ownership + timer-state eligibility + session validity + gameplay-rule constraints + canonical NHL relationship-data checks; outage action retries require explicit reason and retry condition semantics; operational signals must be retained >=30 days and queryable post-match by match/participant/type/time filters; role-based access behavior must be explicitly verified for `admin`, `registered_user`, and `guest_user` endpoints/actions  
**Scale/Scope**: UC-40 / SC-40 / AT-40 only; includes real-time propagation, ordering, join/rejoin bootstrap, reconnect/resync, temporary outage behavior, rapid-update batching, conflict resolution, stale-version prevention, operational signal availability/retention, and quantified degraded-network/load-consistency behavior

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves React frontend and Node.js backend boundaries and keeps SQLite/Neo4j ownership unchanged while modeling live match synchronization and review signals as session-domain runtime behavior.
- [x] **Security Gate**: AuthN/AuthZ impact is defined through valid session participation and explicit role alignment (`admin`, `registered_user`, `guest_user`); secret handling remains `.env`/secret-store based.
- [x] **Real-Time Integrity Gate**: Server-authoritative ordering, deterministic conflict validity checks (including canonical NHL validation), reconnect resync, outage handling, stale-version rejection, and timer-driven disconnection behavior are explicitly defined.
- [x] **Quality Gate**: Required automated integration and contract tests are specified for main/extension AT-40 flows plus operational-signal and quantified reliability policy coverage.
- [x] **Traceability Gate**: Requirements and acceptance behavior are mapped to UC-40, SC-40, and AT-40, including clarified timer-driven interpretation of AT-40-14.
- [x] **Documentation Gate**: Plan, research, data model, contracts, quickstart, and agent-context update are included.

## Project Structure

### Documentation (this feature)

```text
/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/040-update-match-realtime/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── live-match-sync-api.md
└── tasks.md
```

### Source Code (repository root)

```text
/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── services/
│   └── tests/
└── backend/
    ├── src/
    │   ├── api/
    │   ├── services/
    │   └── models/
    └── tests/
        ├── integration/
        └── contract/
```

**Structure Decision**: Keep the canonical web-app split architecture from the constitution; interfaces/models are refined for congruence without changing architectural boundaries.

## Phase 0: Research Plan

- Confirm explicit receive-time action validity semantics for FR-014 and represent them as externally visible contract rules.
- Confirm best-practice interface pattern for post-match operational-signal availability required by FR-016.
- Confirm quantified policy representation for FR-017 so reliability targets are interface-observable and reviewable.
- Confirm data-model representation of quantified reliability policy values and measured outcomes.

## Phase 1: Design Plan

- Produce `data-model.md` with explicit FR-014 validity criteria model elements and FR-017 quantified reliability policy entities.
- Produce `contracts/live-match-sync-api.md` with explicit FR-014 action-validity semantics, operational-signal retrieval/query interface for FR-016, and quantified FR-017 guarantee visibility.
- Produce `quickstart.md` with implementation/testing flow that includes operational-signal and quantified reliability checks.
- Run `.specify/scripts/bash/update-agent-context.sh codex`.

## Phase 2: Implementation Execution Plan

- Implement backend services/endpoints for propagation, ordering, join/rejoin bootstrap, outage handling, conflict resolution, and timer-driven policies.
- Enforce receive-time validity through session/role guards and canonical NHL relationship-data validation integration in action handling.
- Implement frontend realtime consumers for version-guarded state application, reconnect retry policy, and user-visible conflict/outage feedback.
- Deliver integration and contract tests per user story, including role-access matrix checks, load-consistency checks, and operational-signal retention/query filters.
- Complete documentation and CI gate updates with traceability evidence to UC-40 / SC-40 / AT-40.

## Post-Design Constitution Re-Check

- [x] **Architecture Gate**: Design artifacts preserve backend authoritative logic and frontend presentation boundaries.
- [x] **Security Gate**: Contracts enforce valid-session participation and explicit receive-time validity checks.
- [x] **Real-Time Integrity Gate**: Design captures deterministic ordering, validity rules, batching, outage handling, stale-version rejection, reconnect/resync, and timer-driven outcomes.
- [x] **Quality Gate**: Integration and contract tests include operational signal availability and FR-017 quantified reliability coverage.
- [x] **Traceability Gate**: Artifacts explicitly reference UC-40/SC-40/AT-40 and FR-level congruence updates.
- [x] **Documentation Gate**: Required planning/design artifacts are generated and linked.

## Complexity Tracking

No constitutional violations requiring justification.

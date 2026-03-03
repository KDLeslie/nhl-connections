# Implementation Plan: Synchronize Turns and Timers via WebSocket

**Branch**: `042-synchronize-turn-timers` | **Date**: 2026-03-02 | **Spec**: [/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/042-synchronize-turn-timers/spec.md](/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/042-synchronize-turn-timers/spec.md)
**Input**: Feature specification from `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/042-synchronize-turn-timers/spec.md`

## Summary

Refine UC-42 planning artifacts for full requirement congruence by explicitly modeling FR-009b persistent-desynchronization policy as a normative 3-second threshold in the data model, while preserving server-authoritative turn/timer synchronization, deterministic reconnect behavior, stale-update rejection, and match-level observability.

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend web framework, real-time multiplayer transport (WebSocket channel), match-state service, session/token validation utilities, React gameplay UI state layer  
**Storage**: SQLite ownership unchanged for identity/profile; Neo4j ownership unchanged for NHL graph validation; turn/timer synchronization and connection lifecycle state remain session-domain runtime data  
**Testing**: `npm test` and `npm run lint`, plus integration coverage aligned with `ATs/AT-42.md` and contract tests for ordering guard, reconnect-window behavior, timer-driven disconnect outcomes, and synchronization diagnostics  
**Target Platform**: Linux-hosted multiplayer web game environment  
**Project Type**: Web application (frontend + backend split)  
**Performance Goals**: 100% turn-owner consistency at observed turn boundaries; >=95% timer alignment within 1 second; >=95% reconnect resync success within 5 seconds after connectivity returns; persistent-desync incidents evaluated against 3-second threshold policy  
**Constraints**: server-authoritative turn/timer state; reconnect exponential backoff up to 30 seconds; stale/out-of-order updates ignored by monotonic version guard; timer expiry determines disconnect-time turn outcome; persistent desynchronization defined as unresolved mismatch >3 seconds after newer authoritative update receipt; frontend components implemented in per-component subfolders that co-locate component, tests, and Storybook artifacts  
**Scale/Scope**: UC-42 / SC-42 / AT-42 only; includes connection lifecycle, synchronization ordering, reconnect/resync behavior, latency correction, prolonged disconnect handling, and observability policy congruence

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves React frontend and Node.js backend boundaries and keeps SQLite/Neo4j ownership unchanged while modeling synchronization state as runtime session-domain data.
- [x] **Security Gate**: Existing session/token validation and RBAC role behavior (`admin`, `registered_user`, `guest_user`) remain explicit; secret handling stays `.env`/secret-store based.
- [x] **Real-Time Integrity Gate**: Turn/timer state remains server-authoritative with deterministic reconnect/resync, stale-update rejection, and timer-driven disconnect outcomes.
- [x] **Quality Gate**: Required integration and contract tests are defined for UC-42 main/extension flows, including FR-009b threshold-policy observability.
- [x] **Traceability Gate**: Requirements and design artifacts map to UC-42, SC-42, and AT-42 including clarified FR-009b semantics.
- [x] **Documentation Gate**: Plan, research, data model, contract, quickstart, and agent-context update are included.

## Project Structure

### Documentation (this feature)

```text
/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/042-synchronize-turn-timers/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── traceability-implementation.md
├── contracts/
│   └── turn-timer-sync-api.md
└── tasks.md
```

### Source Code (repository root)

```text
/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/
├── validations/
│   └── plans.md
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

**Structure Decision**: Keep constitution-aligned web-app split with no boundary changes; this iteration only closes requirement-to-design congruence gaps.

## Phase 0: Research Plan

- Confirm normative representation of FR-009b 3-second persistent-desync threshold in model policy semantics.
- Confirm observability semantics needed to query/report persistent-desync incidents using a stable policy constant.
- Confirm no conflicting interpretation between reconnect-window logic and persistent-desync policy evaluation windows.

## Phase 1: Design Plan

- Update `data-model.md` to encode FR-009b threshold as explicit normative policy value in `DesynchronizationIncident` fields/validation.
- Update `contracts/turn-timer-sync-api.md` to expose persistent-desync threshold policy visibility in diagnostics outputs.
- Update `quickstart.md` to validate threshold-policy behavior in desync diagnostics checks.
- Run `.specify/scripts/bash/update-agent-context.sh codex`.

## Phase 2: Task Planning Approach

- Slice tasks by user-story priority: synchronization broadcast integrity, reconnect/resync lifecycle, latency/degraded-network handling.
- Include integration tests for AT-42-01 through AT-42-08, plus FR-009b persistent-desync threshold evaluation.
- Include contract tests for version-guard behavior, reconnect-window enforcement, and diagnostics policy-field outputs.
- Include documentation tasks for synchronization-policy definitions and operational diagnostics interpretation.

## Post-Design Constitution Re-Check

- [x] **Architecture Gate**: Design artifacts maintain frontend/backend boundaries and unchanged data ownership split.
- [x] **Security Gate**: Contracts preserve valid-session and role-scoped access expectations.
- [x] **Real-Time Integrity Gate**: Server-authoritative ordering, reconnect policy, timer-driven outcomes, and FR-009b threshold semantics are deterministic.
- [x] **Quality Gate**: Updated data model/contract/quickstart artifacts support testable coverage for all clarified FR constraints.
- [x] **Traceability Gate**: Design-level policy values and behaviors map to UC-42/SC-42/AT-42 and FR-009b.
- [x] **Documentation Gate**: Required plan-phase artifacts are present and synchronized.

## Complexity Tracking

No constitutional violations requiring justification.

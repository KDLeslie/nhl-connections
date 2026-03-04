# Implementation Plan: Validate Each Step of Connection (UC-32)

**Branch**: `032-validate-connection-steps` | **Date**: 2026-03-04 | **Spec**: [/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/032-validate-connection-steps/spec.md](/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/032-validate-connection-steps/spec.md)
**Input**: Feature specification from `/specs/032-validate-connection-steps/spec.md`

## Summary

Implement server-authoritative solo-step validation so recognized valid teammate submissions advance the chain, invalid or unavailable outcomes keep state unchanged with corrective guidance, and cancel-before-submit exits without validation. The plan enforces the active challenge rule profile policy, FR-015a retry-window boundary-precedence behavior, and measurable validation outcomes from UC-32/SC-32/AT-32.

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend web framework, solo challenge state service, gameplay validation service, session/token validation middleware, NHL graph teammate-validation service, React gameplay submission UI  
**Storage**: Session-domain runtime state for active challenge, draft submission, validation outcomes, retry-window records, and feedback timing; SQLite identity/profile ownership unchanged; Neo4j gameplay graph ownership unchanged  
**Testing**: Contract tests for challenge-state, submit, reject, temporary-unavailable, and cancel semantics; integration tests for valid progression, invalid unchanged-state behavior, cancel flow, retry-boundary precedence, and security access controls; scenario-metric validation tasks for SC-001 through SC-010 thresholds  
**Target Platform**: Web application (backend services + browser clients)  
**Project Type**: Web application (React frontend + Node.js backend)  
**Performance Goals**: At least 95% of finalized submissions show feedback within 1 second in normal operation (SC-007); short outages (<2s) resolve automatically in at least 95% of simulated cases (SC-008); long outages (>2s) return temporary-unavailable in 100% of simulated cases with unchanged state (SC-009)  
**Constraints**: Recognized-player gating required before final submit; per-challenge active rule profile remains fixed for challenge lifetime; retry window is fixed at 2 seconds with FR-015a boundary precedence (late results cannot override finalized temporary_unavailable); one authoritative outcome per submission  
**Scale/Scope**: Solo practice challenge submissions only; includes valid progression, invalid/unrecognized rejection, temporary dependency handling, cancel flow, and visibility of active challenge rule profile

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves React frontend + Node.js backend boundaries and unchanged data ownership boundaries (SQLite identity/profile, Neo4j gameplay graph).
- [x] **Security Gate**: AuthN/AuthZ impacts are defined through challenge-owner authorization middleware and explicit role boundaries (`guest_user`, `registered_user`, `admin` no privileged submission path).
- [x] **Real-Time Integrity Gate**: Submission outcome handling remains server-authoritative with deterministic one-outcome-per-submission and FR-015a boundary-precedence rule.
- [x] **Quality Gate**: Required contract + integration tests plus measurable scenario metrics are defined for all user stories and SC thresholds.
- [x] **Traceability Gate**: Requirement mapping remains explicit across `UCs/UC-32.md`, `SCs/SC-32.md`, and `ATs/AT-32.md`.
- [x] **Documentation Gate**: Plan includes player-facing guidance updates and per-component documentation/testing/storybook obligations for changed frontend components.

## Project Structure

### Documentation (this feature)

```text
specs/032-validate-connection-steps/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── step-validation-api.md
└── tasks.md
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── api/
│   ├── middleware/
│   ├── models/
│   └── services/
└── tests/
    ├── contract/
    └── integration/

frontend/
├── src/
│   ├── components/
│   │   └── practice/
│   └── services/
└── tests/
```

**Structure Decision**: Use the repository-standard web split (`backend/`, `frontend/`), with per-component frontend folders for each changed practice UI component (component code + tests + story files).

## Phase 0: Research and Decisions

- Completed in `research.md`.
- All clarification-derived unknowns resolved (recognized-player gating, rule-profile policy, retry behavior, latency target, cancel semantics).
- No `NEEDS CLARIFICATION` items remain.

## Phase 1: Design and Contracts

- `data-model.md` defines challenge/session entities, rule-profile policy constraints, submission outcomes, retry-window boundary semantics, and non-mutating late-result behavior.
- `contracts/step-validation-api.md` defines challenge-state retrieval, submission/cancel interfaces, canonical outcome payloads, FR-015a boundary-precedence guarantees, and terminology/rule-precedence policy guarantees.
- `quickstart.md` defines validation flows and threshold-oriented checks for SC-007/SC-008/SC-009.
- Agent context refreshed using `.specify/scripts/bash/update-agent-context.sh codex`.

## Post-Design Constitution Re-check

- [x] **Architecture Gate**: Design artifacts preserve backend/frontend split and ownership boundaries.
- [x] **Security Gate**: Challenge-owner authorization and role constraints remain explicit in contract/policy.
- [x] **Real-Time Integrity Gate**: Deterministic outcome semantics and boundary-precedence behavior are explicit and testable.
- [x] **Quality Gate**: Design includes contract/integration coverage plus measurable scenario thresholds.
- [x] **Traceability Gate**: Spec traceability section maps FR groups to SC/quickstart validation evidence.
- [x] **Documentation Gate**: Planned tasks include player-facing guidance plus component tests/storybook updates.

## Phase 2: Planning Readiness

- Planning prerequisites are complete for `/speckit.tasks`.
- Constitution gates remain satisfied post-design.
- No unresolved clarifications or gate violations remain.

## Complexity Tracking

No constitutional violations requiring justification.

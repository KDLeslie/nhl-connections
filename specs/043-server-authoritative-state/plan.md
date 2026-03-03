# Implementation Plan: Enforce Server-Authoritative Game State (UC-43)

**Branch**: `043-server-authoritative-state` | **Date**: 2026-03-02 | **Spec**: [/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/043-server-authoritative-state/spec.md](/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/043-server-authoritative-state/spec.md)
**Input**: Feature specification from `/specs/043-server-authoritative-state/spec.md`

## Summary

Enforce server-authoritative gameplay state so only server-validated actions can mutate match state, invalid/suspicious/replay actions are rejected without partial updates, reconnecting clients resynchronize to current authoritative state, and concurrent valid/invalid submissions are handled with deterministic per-submission ordering and outcomes.

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend web framework, real-time multiplayer transport (WebSocket channel), match-state service, session/token validation utilities, React gameplay UI state layer  
**Storage**: Session-domain runtime data for authoritative match state and action outcomes; SQLite ownership unchanged for identity/profile data; Neo4j ownership unchanged for gameplay graph validation  
**Testing**: Automated integration tests per user story plus contract tests for action submission, rejection semantics, replay policy, reconnect resync, and suspicious audit interfaces  
**Target Platform**: Web multiplayer application (backend services + browser clients)  
**Project Type**: Web application (React frontend + Node.js backend)  
**Performance Goals**: Reconnect resynchronization for missing-update scenarios within 5 seconds for at least 95% of validated sessions; deterministic action processing behavior under near-simultaneous submissions  
**Constraints**: Server-authoritative state only; gameplay relationship validation against canonical NHL graph required before transitions; replay duplicate rejection window fixed at 100ms; suspicious high-severity threshold fixed at 5 events in 10 minutes per player/session; deterministic concurrent-submission ordering (`serverReceivedAt` then `ingressSequence`) required; disconnect timeout outcomes must be deterministic and specified  
**Scale/Scope**: Active multiplayer match sessions with connected participants and operational audit visibility for suspicious rejections

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves React frontend + Node.js backend boundaries and data ownership (SQLite for identity/profile data, Neo4j for gameplay graph validation).
- [x] **Security Gate**: AuthN/AuthZ impacts are defined, RBAC roles (`admin`, `registered_user`, `guest_user`) are identified, and secrets handling via `.env` or secret store is documented.
- [x] **Real-Time Integrity Gate**: Turn state, timers, and move validation are server-authoritative; disconnect and resynchronization behavior is defined.
- [x] **Real-Time Integrity Gate Detail**: Canonical NHL graph validation and deterministic disconnect timeout outcomes are explicitly defined for this feature.
- [x] **Quality Gate**: Required automated tests are specified (integration per user story and contract tests for API/WebSocket contract changes).
- [x] **Traceability Gate**: Requirements traceability is mapped across user stories, `UCs/`, `SCs/`, and acceptance tests in `ATs/`.
- [x] **Documentation Gate**: Applicable style-guide, file/function documentation, and Storybook update tasks are included.

## Project Structure

### Documentation (this feature)

```text
specs/043-server-authoritative-state/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── server-authoritative-state-api.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
\u251c\u2500\u2500 backend/
\u2502   \u251c\u2500\u2500 services/
\u2502   \u251c\u2500\u2500 realtime/
\u2502   \u251c\u2500\u2500 validation/
\u2502   \u2514\u2500\u2500 api/
\u2514\u2500\u2500 frontend/
    \u251c\u2500\u2500 components/
    \u251c\u2500\u2500 state/
    \u2514\u2500\u2500 services/

tests/
\u251c\u2500\u2500 integration/
\u2514\u2500\u2500 contract/
```

**Structure Decision**: Use existing React frontend + Node.js backend structure, with backend authoritative validation and real-time broadcast interfaces separated from frontend UI state consumption.

## Phase 0: Research and Decisions

- Completed and documented in `research.md`.
- All `NEEDS CLARIFICATION` items resolved.
- Added explicit decisions for deterministic concurrent-submission ordering and rejection next-action guidance semantics.

## Phase 1: Design and Contracts

- `data-model.md` defines authoritative entities, replay policy, suspicious threshold policy, and explicit deterministic concurrent submission ordering policy.
- `contracts/server-authoritative-state-api.md` defines endpoint behavior and payload guarantees, including deterministic concurrent processing semantics and required `nextActionGuidance` in rejection responses.
- `quickstart.md` defines scenario-driven validation flows aligned with UC/AT mappings.
- Agent context updated via `.specify/scripts/bash/update-agent-context.sh codex`.

## Phase 2: Planning Readiness

- Implementation planning artifacts are complete for task generation.
- No unresolved clarification markers remain.
- FR-009a and FR-010a congruence requirements are explicitly represented in data model and contract artifacts.

## Complexity Tracking

No constitutional violations requiring justification.

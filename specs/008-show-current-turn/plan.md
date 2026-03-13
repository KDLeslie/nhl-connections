# Implementation Plan: See Whose Turn It Is

**Branch**: `008-show-current-turn` | **Date**: 2026-03-11 | **Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\008-show-current-turn\spec.md`
**Input**: Feature specification from `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\008-show-current-turn\spec.md`

## Summary

Provide a clear, real-time turn indicator with timer and active-player highlight across all participants, including reconnect/resync handling, spectator mode behavior, and server-authoritative disconnect policy display. The plan preserves real-time integrity, session-based access control, and consistent UI feedback during desync recovery.

## Technical Context

**Language/Version**: JavaScript/TypeScript (Node.js 20 LTS backend, React frontend)  
**Primary Dependencies**: React UI, Node.js backend framework, realtime transport (WebSocket)  
**Storage**: SQLite (identity/profile/leaderboards), Neo4j (NHL graph validation), session-domain runtime data for turn state and timers  
**Testing**: `npm test && npm run lint`  
**Target Platform**: Web application (browser client + Node.js server)  
**Project Type**: Web application  
**Performance Goals**: 99% of clients update turn indicator within 1 second of server advance; 95% of reconnecting clients sync within 2 seconds  
**Constraints**: Turn indicator is server-authoritative; desync shows resyncing state; active-player disconnect pauses turn until reconnect/timeout  
**Scale/Scope**: Classroom-scale concurrency (assume up to 200 concurrent players)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves React frontend + Node.js backend boundaries and data ownership (SQLite for identity/social/leaderboards, Neo4j for player-graph gameplay validation).
- [x] **Security Gate**: AuthN/AuthZ impacts are defined, RBAC roles (`admin`, `registered_user`, `guest_user`) are identified, and secrets handling via `.env` or secret store is documented.
- [x] **Real-Time Integrity Gate**: Turn state, timers, and move validation are server-authoritative; disconnect and resynchronization behavior is defined.
- [x] **Quality Gate**: Required automated tests are specified (integration per user story and contract tests for API/WebSocket contract changes).
- [x] **Traceability Gate**: Requirements traceability is mapped across user stories, `UCs/`, `SCs/`, and acceptance tests in `ATs/`.
- [x] **Documentation Gate**: Applicable style-guide, file/function documentation, and Storybook update tasks are included.

## Project Structure

### Documentation (this feature)

```text
C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\008-show-current-turn\
|-- plan.md
|-- research.md
|-- data-model.md
|-- quickstart.md
|-- contracts\
|-- tasks.md
```

### Source Code (repository root)

```text
C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\
|-- backend\
|   |-- src\
|   |   |-- api\
|   |   |-- services\
|   |   `-- models\
|   `-- tests\
|       |-- contract\
|       `-- integration\
|-- frontend\
|   |-- src\
|   |   |-- components\
|   |   |-- pages\
|   |   `-- services\
|   `-- tests\
`-- tests\
```

**Structure Decision**: Web application with separate `backend/` and `frontend/` directories per constitution. Create these folders if they do not yet exist.

## Phase 0: Research

- Confirm turn-disconnect pause policy and timeout handling text for UI status.
- Confirm resync UX behavior and error messaging for snapshot failures.
- Consolidate spectator-role access constraints for turn indicator visibility and input disablement.

## Phase 1: Design & Contracts

- Define turn indicator entities, resync status, and presence state in `data-model.md`.
- Create HTTP and realtime event contracts under `contracts/`.
- Draft `quickstart.md` for a minimal turn-indicator flow with resync and spectator validation.
- Update agent context: `.specify/scripts/powershell/update-agent-context.ps1 -AgentType codex` (using bash equivalent in this repo).

## Constitution Re-Check (Post-Design)

- [x] Architecture Gate
- [x] Security Gate
- [x] Real-Time Integrity Gate
- [x] Quality Gate
- [x] Traceability Gate
- [x] Documentation Gate

## Complexity Tracking

No constitutional violations.
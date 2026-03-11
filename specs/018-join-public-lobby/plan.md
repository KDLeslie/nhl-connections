# Implementation Plan: Join Public Lobby

**Branch**: `018-join-public-lobby` | **Date**: 2026-03-11 | **Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\018-join-public-lobby\spec.md`
**Input**: Feature specification from `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\018-join-public-lobby\spec.md`

## Summary

Implement public lobby matchmaking and join flows that assign available lobbies, handle no-availability outcomes with user choices, prevent ghost participants on connection failures, enforce authentication and late-join policy, and deduplicate rapid repeat join attempts.

## Technical Context

**Language/Version**: JavaScript/TypeScript (Node.js 20 LTS backend, React frontend)  
**Primary Dependencies**: React UI, Node.js backend framework, realtime transport (WebSocket), session/token utilities  
**Storage**: SQLite (identity/profile/leaderboards), Neo4j (NHL graph validation), session-domain runtime data for lobbies  
**Testing**: `npm test && npm run lint`  
**Target Platform**: Web application (browser client + Node.js server)  
**Project Type**: Web application  
**Performance Goals**: 95% of join attempts complete within 5 seconds; 95% of state syncs complete within 2 seconds  
**Constraints**: Late-join denied for in-progress lobbies; guest continuation allowed on auth failure; public lobby creation requires explicit player confirmation; spectators not supported; duplicate join requests deduplicated within a 30-second window  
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
C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\018-join-public-lobby\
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

- Confirm matchmaking compatibility criteria (region + settings) and retry behavior when lobbies fill during join.
- Confirm duplicate join deduplication window and idempotency signaling.
- Confirm connection failure cleanup requirements to avoid ghost participants.
- Confirm no-lobby option behaviors and wording for user choices.

## Phase 1: Design & Contracts

- Define public lobby, matchmaking request, assignment, and join-attempt entities in `data-model.md`.
- Create API contracts for join matchmaking and error outcomes with machine-readable guarantees.
- Define realtime events for lobby assignment, retrying, no-lobby outcomes, and connection failure.
- Draft `quickstart.md` for join, no-lobby, retry, and failure flows.
- Update agent context: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\.specify\scripts\bash\update-agent-context.sh codex`

## Constitution Re-Check (Post-Design)

- [x] Architecture Gate
- [x] Security Gate
- [x] Real-Time Integrity Gate
- [x] Quality Gate
- [x] Traceability Gate
- [x] Documentation Gate

## Complexity Tracking

No constitutional violations.

# Implementation Plan: Create Private Lobby

**Branch**: `017-private-lobby` | **Date**: 2026-03-11 | **Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\017-private-lobby\spec.md`
**Input**: Feature specification from `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\017-private-lobby\spec.md`

## Summary

Implement private lobby creation with optional settings, invite-only access, host assignment, and robust handling for invalid configuration, ID collisions, realtime connection failures, and host disconnect grace periods. The plan preserves server-authoritative lobby creation, role-based access, and visibility rules while adding clear contracts and data model definitions.

## Technical Context

**Language/Version**: JavaScript/TypeScript (Node.js 20 LTS backend, React frontend)  
**Primary Dependencies**: React UI, Node.js backend framework, realtime transport (WebSocket), session/token utilities  
**Storage**: SQLite (identity/profile/leaderboards), Neo4j (NHL graph validation), session-domain runtime data for lobbies  
**Testing**: `npm test && npm run lint`  
**Target Platform**: Web application (browser client + Node.js server)  
**Project Type**: Web application  
**Performance Goals**: 95% of lobby creations complete within 5 seconds; 95% of reconnect attempts succeed without lobby re-creation  
**Constraints**: Registered users host; guests join by invite; private lobbies never appear in public matchmaking; 4-player max; 10-minute host-disconnect grace window; invite codes expire after 24 hours if unused; create-lobby idempotency window 30 seconds  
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
C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\017-private-lobby\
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

- Confirm lobby ID generation and collision handling patterns for invite-only lobbies.
- Confirm invite regeneration behavior and invalidation semantics.
- Confirm host-disconnect grace window handling for pre-match lobbies.
- Confirm public matchmaking exclusion behavior for private lobbies.

## Phase 1: Design & Contracts

- Define lobby entities, settings, invite credentials, idempotency, and participant roles in `data-model.md`.
- Create API contracts for create lobby, regenerate invite, remove participant, and reconnect-to-lobby flows with machine-readable guarantees.
- Define realtime events for lobby created, participant removed, invite regenerated, and connection failure.
- Draft `quickstart.md` for private lobby creation and retry flows.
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

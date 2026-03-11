# Implementation Plan: Turn Timeout Loss

**Branch**: `010-turn-timeout-loss` | **Date**: 2026-03-11 | **Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\010-turn-timeout-loss\spec.md`
**Input**: Feature specification from `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\010-turn-timeout-loss\spec.md`

## Summary

Apply server-authoritative timeout loss when a player fails to submit before expiry, broadcast deterministic results, and advance match state or end the match per elimination rules, with resync handling and idempotent resolution under race conditions.

## Technical Context

**Language/Version**: JavaScript/TypeScript (Node.js 20 LTS backend, React frontend)  
**Primary Dependencies**: React UI, Node.js backend framework, realtime transport (WebSocket), timer service  
**Storage**: SQLite (identity/profile/leaderboards), Neo4j (NHL graph validation), session-domain runtime data for timers and timeout outcomes  
**Testing**: `npm test && npm run lint`  
**Target Platform**: Web application (browser client + Node.js server)  
**Project Type**: Web application  
**Performance Goals**: 99% timeout results broadcast within 1 second; 95% resync within 2 seconds  
**Constraints**: Server-authoritative timer and timestamp comparison; no disconnect grace period; idempotent timeout resolution  
**Scale/Scope**: Match sessions with 2+ players and active turn timers

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves React frontend + Node.js backend boundaries and data ownership (SQLite for identity/social/leaderboards, Neo4j for player-graph gameplay validation).
- [x] **Security Gate**: AuthN/AuthZ impacts are defined, RBAC roles (`admin`, `registered_user`, `guest_user`) are identified, and secrets handling via `.env` or secret store is documented.
- [x] **Real-Time Integrity Gate**: Timer and timeout resolution are server-authoritative; disconnect and resynchronization behavior is defined.
- [x] **Quality Gate**: Required automated tests are specified (integration per user story and contract tests for API/WebSocket contract changes).
- [x] **Traceability Gate**: Requirements traceability is mapped across user stories, `UCs/`, `SCs/`, and acceptance tests in `ATs/`.
- [x] **Documentation Gate**: Applicable style-guide, file/function documentation, and Storybook update tasks are included.

## Project Structure

### Documentation (this feature)

```text
C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\010-turn-timeout-loss\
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

- Confirm exact timeout outcome payload fields for broadcast and UI display (player, reason, timestamp, match outcome).
- Confirm resync behavior for clients that miss timeout result broadcasts.
- Confirm idempotency strategy and dedupe key for timeout resolution events.

## Phase 1: Design & Contracts

- Define timeout-related entities and state transitions in `data-model.md`.
- Create HTTP and realtime event contracts under `contracts/` for timeout result and resync.
- Draft `quickstart.md` for timeout expiry, near-deadline submission, and disconnect scenarios.
- Update agent context: `.specify/scripts/bash/update-agent-context.sh codex`.

## Constitution Re-Check (Post-Design)

- [x] Architecture Gate
- [x] Security Gate
- [x] Real-Time Integrity Gate
- [x] Quality Gate
- [x] Traceability Gate
- [x] Documentation Gate

## Complexity Tracking

No constitutional violations.

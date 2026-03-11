# Implementation Plan: Invite Friends to Lobby

**Branch**: `019-invite-friends` | **Date**: 2026-03-11 | **Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\019-invite-friends\spec.md`
**Input**: Feature specification from `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\019-invite-friends\spec.md`

## Summary

Implement lobby friend invitations with permission checks, friend presence display, invitation delivery and retry handling, capacity and late-join policy validation, realtime connection safeguards, and deterministic handling of duplicate invites and invitation expiry.

## Technical Context

**Language/Version**: JavaScript/TypeScript (Node.js 20 LTS backend, React frontend)  
**Primary Dependencies**: React UI, Node.js backend framework, realtime transport (WebSocket), session/token utilities  
**Storage**: SQLite (identity/profile/leaderboards), Neo4j (NHL graph validation), session-domain runtime data for lobbies/invites  
**Testing**: `npm test && npm run lint`  
**Target Platform**: Web application (browser client + Node.js server)  
**Project Type**: Web application  
**Performance Goals**: 95% of invite notifications delivered/queued within 5 seconds; 95% of invite acceptances resolve within 5 seconds  
**Constraints**: Invites expire after 24 hours; invite acceptance reserves a slot for 2 minutes; invite senders must have invite permission; in-app and push notifications required when available; late-join denied unless lobby policy allows  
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
C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\019-invite-friends\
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

- Confirm best practices for invite delivery reliability and retry/backoff behavior.
- Confirm presence/online status synchronization expectations for friend lists.
- Confirm deterministic capacity reservation handling when invite is accepted.
- Confirm join denial messaging patterns for late-join policy enforcement.

## Phase 1: Design & Contracts

- Define invite, delivery, and presence entities in `data-model.md`.
- Create API contracts for invite creation, retry, and acceptance outcomes with machine-readable guarantees.
- Define realtime events for invite delivery, acceptance, and join failures.
- Draft `quickstart.md` for invite, accept, and retry flows.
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

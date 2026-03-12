# Implementation Plan: Invite Friends to Spectate

**Branch**: `020-invite-spectate` | **Date**: 2026-03-11 | **Spec**: `/mnt/c/Users/Mohammad/Documents/ECE493/Project/ece493_2026w_group09/specs/020-invite-spectate/spec.md`
**Input**: Feature specification from `/specs/020-invite-spectate/spec.md`

## Summary

Enable active-match players to invite friends to spectate, including invite delivery (online + queued offline), capacity enforcement, match-end validation, realtime join gating, and spectator input blocking. The plan adds backend endpoints and realtime events plus frontend invite UX, with integration + contract tests and documentation updates per constitution.

## Technical Context

**Language/Version**: JavaScript/TypeScript (Node.js 20 LTS backend, React frontend)  
**Primary Dependencies**: Node.js web framework (existing), WebSocket real-time transport, notification service client, session/token utilities  
**Storage**: SQLite for identity/social data; Neo4j remains authoritative for gameplay validation data (no new Neo4j writes)  
**Testing**: Jest for backend + React Testing Library for frontend; contract tests for API/WebSocket schemas  
**Target Platform**: Linux server (backend) + web browsers (frontend)  
**Project Type**: Web application (React frontend + Node.js backend)  
**Performance Goals**: 95% invite delivery/queue within 5 seconds; 95% acceptance resolves within 5 seconds  
**Constraints**: 10 spectators per match; 24-hour invite expiry; spectators cannot send gameplay inputs  
**Scale/Scope**: Match-scoped invite/accept flow; per-match capacity enforcement

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves React frontend + Node.js backend boundaries and data ownership (SQLite for identity/social/leaderboards, Neo4j for player-graph gameplay validation).
- [x] **Security Gate**: AuthN/AuthZ impacts are defined; RBAC roles (`admin`, `registered_user`, `guest_user`) identified; secrets handled via `.env`.
- [x] **Real-Time Integrity Gate**: Server-authoritative spectator join and deterministic handling for match-end and realtime failures are specified.
- [x] **Quality Gate**: Integration tests per user story and contract tests for API/WebSocket changes are required.
- [x] **Traceability Gate**: Requirements traceability mapped across `UCs/UC-20.md`, `SCs/SC-20.md`, `ATs/AT-20.md`.
- [x] **Documentation Gate**: Style guides, file headers, function-level docs, and Storybook updates included.

## Project Structure

### Documentation (this feature)

```text
specs/020-invite-spectate/
+-- plan.md              # This file (/speckit.plan command output)
+-- research.md          # Phase 0 output (/speckit.plan command)
+-- data-model.md        # Phase 1 output (/speckit.plan command)
+-- quickstart.md        # Phase 1 output (/speckit.plan command)
+-- contracts/           # Phase 1 output (/speckit.plan command)
+-- tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
backend/
+-- src/
¦   +-- api/
¦   +-- models/
¦   +-- services/
¦   +-- realtime/
¦   +-- notifications/
+-- tests/
    +-- contract/
    +-- integration/
    +-- unit/

frontend/
+-- src/
¦   +-- components/
¦   +-- pages/
¦   +-- services/
+-- tests/
```

**Structure Decision**: Web application with separate `frontend/` and `backend/` folders to preserve React/Node boundaries required by the constitution.

## Phase 0: Outline & Research

### Research Tasks

- Confirm invite delivery channels (in-app + push) and offline queue behavior for invites until expiry.
- Validate spectator capacity enforcement and match-end rejection semantics.
- Confirm realtime join gating behavior and error semantics on connection failure.

### Research Output

Documented in `research.md` with decisions, rationale, and alternatives.

## Phase 1: Design & Contracts

### Data Model

Create `data-model.md` with entities:
- SpectateInvite
- SpectatorSession
- SpectatorPresence

Include states, validation rules, and relationships.

### API Contracts

Create `contracts/`:
- `spectate-invite.openapi.yaml` with endpoints for invite creation and invite acceptance
- `realtime-events.md` for spectator invite delivery and join state events

Contract requirements:
- Error codes for unauthorized, expired invite, capacity reached, match ended, realtime connection failure
- Delivery status including queued/offline
- Idempotent handling for duplicate invites (no duplicate creation)

### Quickstart

Create `quickstart.md` covering:
- Sending an invite
- Accepting an invite
- Offline queued invite delivery
- Capacity reached / match ended rejections
- Realtime connection failure retry
- Spectator input blocked

### Agent Context Update

Run update script to add any new tech context to agent memory.

## Phase 2: Task Planning

Generate `tasks.md` after Phase 1 artifacts, organized by user story with integration + contract tests and documentation updates.

## Risks & Mitigations

- **Notification outages**: Allow retries without duplicate invites; queue offline invites until expiry.
- **Capacity races**: Enforce capacity at acceptance; return deterministic error code.
- **Realtime failures**: Gate spectator join on successful realtime connection; allow retry.

## Open Questions

None.

## Appendix: Traceability

- **UC**: `UCs/UC-20.md`
- **SC**: `SCs/SC-20.md`
- **AT**: `ATs/AT-20.md`

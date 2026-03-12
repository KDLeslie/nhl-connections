# Implementation Plan: Maintain a Friends List

**Branch**: `021-friends-list` | **Date**: 2026-03-12 | **Spec**: `/mnt/c/Users/Mohammad/Documents/ECE493/Project/ece493_2026w_group09/specs/021-friends-list/spec.md`
**Input**: Feature specification from `/specs/021-friends-list/spec.md`

## Summary

Enable authenticated registered users to view, add, and remove friends with request/accept/decline/expire flows, synchronized lists, presence indicators, and strict duplicate/self-add prevention. The plan includes backend endpoints + frontend UI, persistence, notifications, and integration/contract tests with CI gates.

## Technical Context

**Language/Version**: JavaScript/TypeScript (Node.js 20 LTS backend, React frontend)  
**Primary Dependencies**: Node.js web framework (existing), notification service client, realtime presence transport  
**Storage**: SQLite for identity/social data; Neo4j unchanged for gameplay validation  
**Testing**: Jest (backend) + React Testing Library (frontend); contract tests for API changes  
**Target Platform**: Linux server (backend) + web browsers (frontend)  
**Project Type**: Web application (React frontend + Node.js backend)  
**Performance Goals**: 95% list views <= 2s; 95% request delivery <= 5s; 100% accepted requests visible <= 5s  
**Constraints**: Registered users only; max 500 friends; request expiry 7 days  
**Scale/Scope**: Social/friends list domain with request lifecycle and presence indicators

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves React frontend + Node.js backend boundaries and data ownership (SQLite for identity/social/leaderboards, Neo4j for player-graph gameplay validation).
- [x] **Security Gate**: AuthN/AuthZ impacts are defined; RBAC roles (`admin`, `registered_user`, `guest_user`) identified; secrets handled via `.env`.
- [x] **Real-Time Integrity Gate**: Presence indicators are treated as realtime-derived and non-authoritative for gameplay state.
- [x] **Quality Gate**: Integration tests per user story and contract tests for API changes are required.
- [x] **Traceability Gate**: Requirements traceability mapped across `UCs/UC-21.md`, `SCs/SC-21.md`, `ATs/AT-21.md`.
- [x] **Documentation Gate**: Style guides, file headers, function-level docs, and Storybook updates included.

## Project Structure

### Documentation (this feature)

```text
specs/021-friends-list/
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

- Confirm friend request lifecycle (accept/decline/expire) and notification delivery semantics.
- Validate presence indicator source of truth and sync behavior.
- Confirm max friends cap and expiry policy impacts on UX and storage.

### Research Output

Documented in `research.md` with decisions, rationale, and alternatives.

## Phase 1: Design & Contracts

### Data Model

Create `data-model.md` with entities:
- FriendRequest
- Friendship
- FriendPresence

Include states, validation rules, and relationships.

### API Contracts

Create `contracts/`:
- `friends.openapi.yaml` for list/search/request/accept/decline/remove
- `realtime-events.md` for presence update and friend-request notifications

Contract requirements:
- Error codes for user-not-found, already-friends, duplicate-request, self-add, request-expired, max-friends reached
- Registered-user-only enforcement
- Idempotency-Key support for POSTs

### Quickstart

Create `quickstart.md` covering:
- View list
- Send request
- Accept/decline/expire
- Remove friend
- Service unavailable handling

### Agent Context Update

Run update script to add any new tech context to agent memory.

## Phase 2: Task Planning

Generate `tasks.md` after Phase 1 artifacts, organized by user story with integration + contract tests and documentation updates.

## Risks & Mitigations

- **Duplicate requests**: Enforce unique pending request per user pair; return explicit errors.
- **Presence staleness**: Treat presence as advisory and update opportunistically.
- **Large lists**: Enforce max friends cap and paginate list.

## Open Questions

None.

## Appendix: Traceability (FR/AT/SC)

| Item | Mapping |
|------|---------|
| FR-001..FR-018 | `UCs/UC-21.md`, `SCs/SC-21.md`, `ATs/AT-21.md` |
| SC-001..SC-005 | `SCs/SC-21.md`, `ATs/AT-21.md` |

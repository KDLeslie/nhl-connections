# Implementation Plan: Communicate with Players in Lobby

**Branch**: `023-lobby-chat` | **Date**: 2026-03-12 | **Spec**: /mnt/c/Users/Mohammad/Documents/ECE493/Project/ece493_2026w_group09/specs/023-lobby-chat/spec.md
**Input**: Feature specification from `/specs/023-lobby-chat/spec.md`

## Summary

Enable lobby participants to exchange real-time chat messages before match start with server-authoritative ordering, validation, moderation, participant-specific rate limiting, late-join history, and deterministic reconnect handling. Chat remains session-scoped, locks when the match starts, and exposes machine-readable HTTP and WebSocket contracts with explicit authentication, authorization, idempotency, and structured error behavior so tests and scaffolding can be generated from the contracts.

## Technical Context

**Language/Version**: Node.js 20 LTS (backend), JavaScript/TypeScript with React (frontend)  
**Primary Dependencies**: Existing Node.js backend web framework, React UI layer, WebSocket realtime transport, SQLite client for identity/profile/leaderboard data, existing Neo4j driver retained for gameplay graph integrations, session/token validation utilities, moderation and rate-limit policy services  
**Storage**: SQLite owns identity/profile/social/leaderboard data; Neo4j ownership remains unchanged for NHL graph validation; lobby chat messages, delivery state, rate-limit counters, and queued resend state are session-domain runtime data only  
**Testing**: `npm test`, `npm run lint`, integration tests for UC-23 scenarios, contract tests for HTTP and WebSocket interfaces, Storybook coverage for changed lobby chat UI components  
**Target Platform**: Browser clients backed by Node.js web services  
**Project Type**: Full-stack web application with separate frontend and backend roots  
**Performance Goals**: 95% of valid messages visible to all lobby participants within 1 second; 99% ordering consistency across recipients; 95% of late-join history loads complete within 2 seconds for up to 8 concurrent participants  
**Constraints**: Server-authoritative message ordering, fail-closed moderation behavior, per-participant rate limiting of 5 messages per 10 seconds with a 15-second cooldown, message length capped at 500 characters, at-most-once delivery per send attempt through idempotent dedupe, history limited to the 50 most recent session messages, lobby chat locks at match start  
**Scale/Scope**: Up to 8 concurrent lobby participants per supported lobby; realtime broadcast to all current participants; recent history visible only within the active lobby session

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Preserves React frontend and Node.js backend boundaries, keeps SQLite and Neo4j ownership unchanged, and treats lobby chat records as session-domain runtime state only.
- [x] **Security Gate**: Defines authenticated lobby access, RBAC roles (`admin`, `registered_user`, `guest_user`), participant-level chat permissions (`allowed`, `muted`, `banned`), and keeps secrets in `.env` or managed secret storage.
- [x] **Real-Time Integrity Gate**: Declares server-authoritative ordering, deterministic reconnect resend behavior, and explicit lobby-to-match lock transition semantics.
- [x] **Quality Gate**: Requires automated integration tests for the user story plus contract tests for the HTTP and WebSocket interfaces changed by UC-23.
- [x] **Traceability Gate**: Maps the feature to `UCs/UC-23.md`, `SCs/SC-23.md`, and `ATs/AT-23.md`.
- [x] **Documentation Gate**: Requires source-file purpose comments, function-level documentation for non-trivial logic, and Storybook updates for changed lobby chat UI components.

## Project Structure

### Documentation (this feature)

```text
specs/023-lobby-chat/
+-- plan.md
+-- research.md
+-- data-model.md
+-- quickstart.md
+-- contracts/
+-- tasks.md
```

### Source Code (repository root)

```text
backend/
+-- src/
|   +-- api/
|   +-- services/
|   +-- auth/
|   +-- realtime/
|   +-- moderation/
|   `-- lobby/
`-- tests/

frontend/
+-- src/
|   +-- components/
|   +-- pages/
|   `-- services/
`-- tests/
```

**Structure Decision**: UC-23 remains a web application feature with `backend/` and `frontend/` as separate top-level roots. Lobby chat transport, policy evaluation, and authorization live in `backend/`, while composer, history, locked-state, and error-state presentation live in `frontend/`.

## Phase 0: Outline & Research

**Output**: /mnt/c/Users/Mohammad/Documents/ECE493/Project/ece493_2026w_group09/specs/023-lobby-chat/research.md

Phase 0 resolves the remaining contract-generation decisions:
- Use structured error payloads shared across HTTP and WebSocket failure paths.
- Expose machine-readable rate-limit metadata for cooldown and retry guidance.
- Require a client-supplied dedupe key so reconnect and retry flows can remain idempotent.
- Make authentication and authorization requirements explicit in the contracts.

## Phase 1: Design & Contracts

**Outputs**:
- /mnt/c/Users/Mohammad/Documents/ECE493/Project/ece493_2026w_group09/specs/023-lobby-chat/data-model.md
- /mnt/c/Users/Mohammad/Documents/ECE493/Project/ece493_2026w_group09/specs/023-lobby-chat/contracts/http.openapi.yaml
- /mnt/c/Users/Mohammad/Documents/ECE493/Project/ece493_2026w_group09/specs/023-lobby-chat/contracts/ws.md
- /mnt/c/Users/Mohammad/Documents/ECE493/Project/ece493_2026w_group09/specs/023-lobby-chat/quickstart.md

Design outputs must encode:
- Structured success and error shapes for generation-friendly contract testing.
- Rate-limit and moderation metadata as explicit fields rather than free-form text.
- Idempotent send semantics based on `clientMessageId`.
- AuthN/AuthZ declarations for lobby participants and blocked states.

### Constitution Check (Post-Design Re-check)

- [x] **Architecture Gate**: Design keeps lobby chat state in session-domain runtime storage and preserves frontend/backend separation.
- [x] **Security Gate**: Contracts now declare authenticated access, role support, and participant permission outcomes for `allowed`, `muted`, and `banned` states.
- [x] **Real-Time Integrity Gate**: HTTP and WebSocket contracts define server-authoritative ordering, reconnect resend, duplicate suppression, and locked-state events.
- [x] **Quality Gate**: Contract payloads are machine-readable enough for contract tests and generated scaffolding; integration-test expectations remain traceable to AT-23.
- [x] **Traceability Gate**: Plan, data model, and contracts remain aligned with UC-23, SC-23, and AT-23 requirements.
- [x] **Documentation Gate**: Storybook and source-level documentation expectations remain explicitly in scope.

## Phase 2: Planning (Stop After Plan)

Task generation remains deferred to `/speckit.tasks`. This plan now provides complete technical context, constitutional gate results, and strict contracts needed for downstream task generation and contract-based scaffolding.

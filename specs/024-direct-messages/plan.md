# Implementation Plan: Message Friends and View Chat History

**Branch**: `024-direct-messages` | **Date**: 2026-03-12 | **Spec**: /mnt/c/Users/Mohammad/Documents/ECE493/Project/ece493_2026w_group09/specs/024-direct-messages/spec.md
**Input**: Feature specification from `/specs/024-direct-messages/spec.md`

## Summary

Enable authenticated registered players to exchange persistent direct messages with confirmed friends, view ordered thread history across sessions, receive online and offline delivery updates, and locally hide a conversation from only their own view. The feature requires server-authoritative ordering, persistent conversation storage, moderation, deterministic offline delivery, and clear failure handling for invalid messages, unavailable history, blocked recipients, and storage failures.

## Technical Context

**Language/Version**: Node.js 20 LTS (backend), JavaScript/TypeScript with React (frontend)  
**Primary Dependencies**: Existing Node.js backend web framework, React UI layer, realtime event transport for online delivery, SQLite client for identity/friends/chat data, session/token validation utilities, moderation/filtering service, notification delivery hooks, abuse-control rate-limit utilities  
**Storage**: SQLite owns identity, friendships, chat thread metadata, direct-message history, participant-specific thread visibility state, offline-delivery state, send idempotency records, rate-limit counters, and moderation-audit records; Neo4j ownership remains unchanged for NHL graph validation and is not used for DM data  
**Testing**: `npm test`, `npm run lint`, integration tests for DM thread flows, deterministic contract tests for HTTP/realtime messaging interfaces including duplicate-send, rate-limit, and moderation-audit cases, Storybook coverage for changed friends and messaging frontend components  
**Target Platform**: Browser clients backed by Node.js web services  
**Project Type**: Full-stack web application with separate frontend and backend roots  
**Performance Goals**: 95% of eligible DM threads load within 2 seconds; 95% of valid sends appear in the sender view within 1 second; 95% of online-recipient deliveries appear within 2 seconds  
**Constraints**: Messaging is limited to confirmed friends, persistent DM access is unavailable to `guest_user`, message length is capped at 500 characters, history retention is 12 months after the last accepted message, local deletion affects only the requester view, duplicate sends must not create duplicate stored entries, each send request must include a client-generated idempotency token, dedupe suppression must return deterministic `409` metadata, and abuse controls must return explicit `429` semantics with retry timing  
**Scale/Scope**: One-to-one persistent DM threads between confirmed friends, cross-session history retrieval for registered users, offline recipient delivery on next login or reconnect

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Preserves React frontend and Node.js backend boundaries, keeps DM persistence in SQLite-owned social/chat data, and leaves Neo4j ownership unchanged.
- [x] **Security Gate**: Requires authenticated access, defines `registered_user`, `guest_user`, and `admin` role handling, and keeps secrets in `.env` or managed secret storage.
- [x] **Real-Time Integrity Gate**: Declares server-authoritative direct-message ordering, deterministic online delivery, and deterministic reconnect/offline-delivery behavior.
- [x] **Quality Gate**: Requires automated integration tests for the UC-24 user story plus contract tests for changed HTTP/realtime messaging interfaces.
- [x] **Traceability Gate**: Maps the feature to `UCs/UC-24.md`, `SCs/SC-24.md`, and `ATs/AT-24.md`.
- [x] **Documentation Gate**: Requires source-file purpose comments, function-level documentation for non-trivial logic, and Storybook updates for changed friends and messaging UI components.

## Project Structure

### Documentation (this feature)

```text
specs/024-direct-messages/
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
|   +-- auth/
|   +-- services/
|   +-- realtime/
|   +-- social/
|   `-- notifications/
`-- tests/

frontend/
+-- src/
|   +-- components/
|   +-- pages/
|   `-- services/
`-- tests/
```

**Structure Decision**: UC-24 remains a web application feature with `backend/` and `frontend/` as separate top-level roots. Thread retrieval, send validation, persistence, moderation, and online/offline delivery state live in `backend/`, while friend-thread entry, conversation rendering, composer behavior, and local-hide controls live in `frontend/`.

## Phase 0: Outline & Research

**Output**: /mnt/c/Users/Mohammad/Documents/ECE493/Project/ece493_2026w_group09/specs/024-direct-messages/research.md

Phase 0 resolves the main policy and contract decisions:
- Friend-only eligibility for DM threads.
- Twelve-month retention for accepted message history.
- Local thread deletion as a participant-specific visibility state rather than shared deletion.
- Server-authoritative ordering plus offline-delivery guarantees.
- A deterministic dedupe model using client-generated message identifiers plus a bounded idempotency window.
- Explicit rate-limit behavior and moderation-audit contract shapes needed for autogenerated tests.

## Phase 1: Design & Contracts

**Outputs**:
- /mnt/c/Users/Mohammad/Documents/ECE493/Project/ece493_2026w_group09/specs/024-direct-messages/data-model.md
- /mnt/c/Users/Mohammad/Documents/ECE493/Project/ece493_2026w_group09/specs/024-direct-messages/contracts/http.openapi.yaml
- /mnt/c/Users/Mohammad/Documents/ECE493/Project/ece493_2026w_group09/specs/024-direct-messages/contracts/realtime.md
- /mnt/c/Users/Mohammad/Documents/ECE493/Project/ece493_2026w_group09/specs/024-direct-messages/quickstart.md

Design outputs must encode:
- Persistent thread and message entities in SQLite-owned data.
- Structured send, history, and local-hide contracts with explicit auth and friend-eligibility rules.
- Online delivery and offline pending state as server-authoritative behavior.
- Failure semantics for validation, moderation, history retrieval, storage failure, and blocked-recipient attempts.
- A machine-readable idempotency model for duplicate-send suppression, including a canonical `409` response body that returns the original accepted message reference.
- Explicit rate-limit response metadata (`429`, retry timing, and policy code) so contract and integration tests can be generated deterministically.
- A moderation-audit schema and admin-only review surface for blocked sends without storing blocked content in conversation history.

### Constitution Check (Post-Design Re-check)

- [x] **Architecture Gate**: Design keeps persistent DM data in SQLite-owned social/chat data and preserves frontend/backend separation.
- [x] **Security Gate**: Contracts declare authenticated access, explicit role handling, and friend-only messaging eligibility.
- [x] **Real-Time Integrity Gate**: Contracts define server-authoritative ordering, online delivery events, and offline pending-delivery semantics.
- [x] **Quality Gate**: Contract payloads are strict enough for contract tests and integration-test generation aligned to `ATs/AT-24.md`.
- [x] **Traceability Gate**: Plan, research, data model, and contracts remain aligned with UC-24, SC-24, and AT-24 artifacts.
- [x] **Documentation Gate**: Storybook and source-level documentation expectations remain explicit.

## Phase 2: Planning (Stop After Plan)

Task generation remains deferred to `/speckit.tasks`. This plan now provides complete technical context, constitutional gate results, and the Phase 0/1 artifacts needed for downstream task generation.

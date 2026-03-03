# Feature Specification: Enforce Server-Authoritative Game State

**Feature Branch**: `043-server-authoritative-state`  
**Created**: 2026-03-02  
**Status**: Draft  
**Input**: User description: "UC-43 Enforce Server-Authoritative Game State with AT-43 acceptance criteria"

## Clarifications

### Session 2026-03-02

- Q: What threshold should classify repeated suspicious/tampered submissions as a high-severity security event for UC-43? → A: Trigger after 5 suspicious submissions within 10 minutes per player/session.
- Q: How should the server handle duplicate/replay submissions of the same action from a client within a short window? → A: Enforce idempotency by action fingerprint and reject duplicates within a defined replay window.
- Q: What replay window should define duplicate action rejection for the idempotency rule? → A: 100ms.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Apply Valid Actions Through Server Authority (Priority: P1)

As a multiplayer player, I want valid gameplay actions to be applied only through server validation so all players see the same trusted state.

**Why this priority**: This is the core fairness and integrity requirement for multiplayer gameplay.

**Independent Test**: Submit valid state-changing actions in an active match and verify state changes are applied by the server and reflected consistently on all clients.

**Acceptance Scenarios**:

1. **Given** an active match and a valid client action, **When** the action is submitted, **Then** the server validates and applies the change and broadcasts the updated authoritative state.
2. **Given** multiple connected clients, **When** a valid action is accepted by the server, **Then** all clients converge to the same updated state after server broadcast.

---

### User Story 2 - Reject Invalid and Suspicious Actions (Priority: P2)

As a multiplayer player, I want invalid, out-of-turn, or suspicious actions to be rejected by the server so cheating and inconsistent outcomes are prevented.

**Why this priority**: Preventing unauthorized or invalid state changes is the primary anti-cheat protection mechanism.

**Independent Test**: Submit invalid, out-of-turn, and tampered actions and verify the server rejects them, preserves authoritative state, and notifies the requesting client.

**Acceptance Scenarios**:

1. **Given** an invalid or malformed action, **When** it is submitted, **Then** the server rejects it and authoritative state remains unchanged.
2. **Given** an out-of-turn action, **When** it is submitted, **Then** the server rejects it and the current turn ownership remains unchanged.
3. **Given** a tampered or suspicious action payload, **When** it is submitted, **Then** the server rejects it, does not apply partial state changes, and provides rejection feedback.
4. **Given** an action payload that fails canonical NHL relationship validation, **When** it is submitted, **Then** the server rejects it as invalid and authoritative state remains unchanged.
5. **Given** a requester role without permission for the target endpoint, **When** the request is submitted, **Then** the server rejects access with explicit authorization feedback and records the attempt.

---

### User Story 3 - Preserve Authority Across Disconnect and Resync (Priority: P3)

As a reconnecting player, I want the server to preserve authoritative state while I am disconnected so I can resynchronize to the correct current match state on return.

**Why this priority**: Disconnect resilience protects match continuity and prevents divergent client state.

**Independent Test**: Disconnect a client before state update delivery, continue match progression, reconnect the client, and verify resynchronization to current authoritative state.

**Acceptance Scenarios**:

1. **Given** a client disconnects before receiving a server update, **When** the update is applied on the server, **Then** remaining clients continue with consistent authoritative state.
2. **Given** a disconnected client reconnects, **When** resynchronization occurs, **Then** the client receives the latest authoritative state and aligns with other clients.
3. **Given** a disconnected player exceeds timeout limits, **When** the timeout threshold is reached, **Then** the server applies deterministic timeout outcomes and broadcasts resulting authoritative state progression.

### Edge Cases

- A client attempts local state mutation without submitting a valid server action.
- A single invalid action attempts to change multiple state fields in one request.
- Simultaneous valid and invalid submissions arrive close together.
- A client reconnects after missing multiple authoritative updates.
- A malformed payload includes spoofed player identity or impossible state values.

## Assumptions

- The server is the single source of truth for multiplayer game state.
- Clients can submit action requests but cannot directly commit authoritative state changes.
- Existing authentication/session behavior remains unchanged for this feature.
- Rejection notifications can be delivered through existing client feedback channels.
- Suspicious action handling uses explicit server-side validation rules aligned with gameplay constraints.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST treat server state as the only authoritative multiplayer game state.
- **FR-002**: The system MUST require every client state-changing action to be submitted to the server for validation before any authoritative state update.
- **FR-003**: The server MUST validate each submitted action against current game rules and current authoritative state.
- **FR-003a**: The server MUST validate submitted gameplay relationships against canonical NHL relationship data (Neo4j-owned graph) before state transitions are applied.
- **FR-004**: The server MUST apply state changes only for actions that pass validation.
- **FR-005**: The server MUST broadcast updated authoritative state to all connected match participants after valid state changes.
- **FR-006**: The system MUST prevent client-only local state mutations from becoming authoritative or affecting other players.
- **FR-007**: The server MUST reject invalid, malformed, out-of-turn, and suspicious/tampered action submissions.
- **FR-007a**: The server MUST enforce idempotency for replayed duplicate action submissions by action fingerprint and reject duplicates within a defined replay window.
- **FR-007b**: The duplicate/replay rejection window for action-fingerprint idempotency MUST be 100ms from first accepted submission receipt.
- **FR-007c**: Replay duplicate rejections MUST be represented as a distinct validation outcome class (`rejected_replay`) separate from invalid, out-of-turn, and suspicious rejection classes.
- **FR-007d**: Action fingerprint scope for replay detection MUST be derived from match identity, player identity, session identity, action type, and canonicalized action payload.
- **FR-007e**: Duplicate submissions inside the 100ms replay window MUST be rejected as `rejected_replay`; duplicates outside that window MUST be re-evaluated as new submissions against current authoritative state.
- **FR-008**: Rejected actions MUST NOT cause partial authoritative state changes.
- **FR-009**: The requesting client MUST receive explicit feedback when an action is rejected.
- **FR-009a**: Rejection feedback MUST include validation status, rejection reason code, and required next action guidance.
- **FR-010**: The authoritative state MUST remain stable and consistent for unaffected clients when an action is rejected.
- **FR-010a**: When valid and invalid submissions arrive in the same authoritative processing cycle, the server MUST apply deterministic per-submission validation outcomes using canonical server ordering by `serverReceivedAt` timestamp then `ingressSequence` tie-breaker so valid actions can commit authoritative state while invalid actions are rejected without rollback side effects.
- **FR-011**: The server MUST preserve authoritative state continuity when a client disconnects before receiving updates.
- **FR-011a**: Disconnect handling MUST define deterministic timeout outcomes (including player timeout resolution and state progression behavior) that are applied server-side and surfaced to clients.
- **FR-012**: A reconnecting client MUST resynchronize to current authoritative state before being treated as in-sync.
- **FR-013**: The server MUST maintain auditable records of rejected suspicious/tampered action attempts for operational review.
- **FR-013a**: The system MUST classify suspicious/tampered submissions as a high-severity security event when 5 such submissions occur within 10 minutes for the same player/session.
- **FR-014**: Authorization for action submission and audit visibility MUST enforce explicit RBAC role behavior (`admin`, `registered_user`, `guest_user`) with unauthorized access rejected and auditable.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: The feature MUST preserve frontend/backend boundaries and identify impacted paths for action submission, authoritative validation, and state broadcast.
- **CR-002 (Data Boundaries)**: The feature MUST keep SQLite ownership for identity/profile data and Neo4j ownership for gameplay graph validation unchanged, while authoritative match state remains session-domain runtime data, and MUST include automated verification that this ownership boundary has not drifted.
- **CR-003 (Security)**: The feature MUST enforce existing session/token validation and RBAC behavior (`admin`, `registered_user`, `guest_user`) for action submission and review visibility.
- **CR-004 (Real-Time Integrity)**: Multiplayer behavior MUST remain server-authoritative for action validation, state transition, and disconnect/resynchronization handling.
- **CR-005 (Testing and CI)**: The feature MUST include automated validation aligned with `ATs/AT-43.md` for valid action acceptance, invalid/suspicious rejection, no-partial-update guarantees, and reconnect resynchronization before merge.
- **CR-006 (Traceability)**: User stories and requirements MUST map to `UCs/UC-43.md`, `SCs/SC-43.md`, and `ATs/AT-43.md`.
- **CR-007 (Documentation)**: The feature MUST update gameplay/session behavior documentation for server-authoritative validation and rejection-feedback behavior, including changed frontend component documentation where applicable.

### Key Entities *(include if feature involves data)*

- **Authoritative Match State**: The canonical server-owned match state (turn, timer, score, and other gameplay fields) used for all state decisions.
- **Client Action Submission**: A client-requested state-changing action including actor identity, action payload, and submission context.
- **Action Validation Outcome**: The server decision for a submitted action (`accepted`, `rejected_invalid`, `rejected_out_of_turn`, `rejected_suspicious`, `rejected_replay`) with reason metadata and required-action guidance.
- **Resynchronization Snapshot**: The latest authoritative state sent to reconnecting clients to restore consistency.
- **Suspicious Action Audit Record**: Logged record of tampered/suspicious rejected submissions for monitoring and investigation.

### Dependencies

- Active match-session management capable of identifying current participants and in-turn actor.
- Server-side validation rules that compare submissions against current authoritative state.
- Client update channel capable of delivering authoritative state broadcasts and rejection feedback.
- Existing session validation controls for authenticated/authorized participation.

### Traceability Mapping

- **User Story 1** maps to UC-43 main scenario steps 1-5 and AT-43-01, AT-43-06.
- **User Story 2** maps to UC-43 extension 3a and AT-43-03, AT-43-04, AT-43-05, AT-43-08.
- **User Story 3** maps to UC-43 extension 2a and AT-43-07.
- **Success Criteria** align with SC-43 outcomes on server authority, anti-cheat rejection integrity, and reconnect consistency.

### Non-Functional Requirements

- **NFR-001 (Reconnect Performance)**: In acceptance validation, reconnect resynchronization MUST restore clients to in-sync state within 5 seconds for at least 95% of reconnect attempts that missed updates.
- **NFR-002 (Security Logging Hygiene)**: Audit and operational logging for rejected suspicious/tampered actions MUST exclude plaintext secrets and credential material.
- **NFR-003 (Observability Coverage)**: Operational review outputs MUST expose counts for accepted actions, rejected actions by rejection class, replay rejections, and high-severity suspicious events through admin audit summary/feed APIs, with counters verifiable in automated contract tests.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In UC-43 acceptance validation runs, 100% of valid state-changing actions are applied only after server validation and broadcast.
- **SC-002**: In invalid/out-of-turn/tampered action tests, 100% of rejected actions produce no authoritative state change and no partial updates.
- **SC-003**: In local-only mutation attempts, 100% of unauthorized client-side changes are overwritten by server-authoritative state and do not propagate to other clients.
- **SC-004**: In reconnect scenarios where a client misses updates, measured outcomes MUST satisfy `NFR-001` reconnect performance targets.
- **SC-005**: In suspicious-action validation runs, 100% of suspicious/tampered rejections include auditable rejection records with action and reason context.

# Feature Specification: Synchronize Turns and Timers via WebSocket

**Feature Branch**: `042-synchronize-turn-timers`  
**Created**: 2026-03-02  
**Status**: Draft  
**Input**: User description: "UC-42 Synchronize Turns and Timers Using WebSockets with AT-42 acceptance criteria"

## Clarifications

### Session 2026-03-02

- Q: What reconnect policy should apply after a WebSocket disconnect in an active match? → A: Retry with exponential backoff for up to 30 seconds, then enter disconnected state.
- Q: How should clients handle out-of-order turn/timer update messages? → A: Apply only updates newer than the last applied authoritative sequence/version and ignore older ones.
- Q: What synchronization observability baseline should this feature require? → A: Track desynchronization incidents, reconnect attempts/outcomes, and synchronization recovery time with match-level diagnostics.
- Q: After the reconnect window expires, what interaction policy should apply until resynchronization succeeds? → A: Turn timer determines turn outcome.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Broadcast Turn and Timer Updates (Priority: P1)

As a multiplayer player, I want turn ownership and timer updates to appear immediately on all connected clients so every player sees the same live game state.

**Why this priority**: This is the core gameplay integrity outcome for UC-42 and directly determines whether multiplayer rounds remain fair and playable.

**Independent Test**: Run a match with at least two clients, trigger repeated turn transitions, and verify both clients show identical active-player and timer state at each transition.

**Acceptance Scenarios**:

1. **Given** an active multiplayer match with connected clients, **When** a turn change occurs, **Then** all connected clients show the same new active player without manual refresh.
2. **Given** an active multiplayer match with a turn timer, **When** the server resets or updates the timer at turn boundary, **Then** all connected clients display the same updated timer state within 1 second at the turn boundary.
3. **Given** several consecutive turns in one match, **When** each turn change and timer update is broadcast, **Then** clients remain aligned with no cumulative state drift.

---

### User Story 2 - Recover State After Disconnect (Priority: P2)

As a player who temporarily disconnects, I want automatic reconnection and state resynchronization so I can continue with the correct current turn and timer.

**Why this priority**: Disconnect recovery prevents one player from remaining out of sync and protects match continuity under common network interruptions.

**Independent Test**: Disconnect one client during active turns, allow state to advance, reconnect the client, and confirm resynced turn/timer values match the server and other clients.

**Acceptance Scenarios**:

1. **Given** a client disconnects during an active match, **When** connectivity returns, **Then** the client reconnects and receives the latest authoritative turn and timer state.
2. **Given** a client misses one or more updates while disconnected, **When** reconnection completes, **Then** the client catches up to current state and matches other connected clients.

---

### User Story 3 - Handle Latency and Extended Connection Loss (Priority: P3)

As a player on unstable network conditions, I want delayed or interrupted synchronization to be handled with explicit status indicators so I am not misled by stale game state.

**Why this priority**: Latency and prolonged disconnects are secondary to baseline sync, but clear handling is needed to preserve trust and avoid gameplay confusion.

**Independent Test**: Introduce artificial latency and prolonged disconnection; verify delayed updates eventually correct to authoritative state and the disconnected client shows clear loss-of-sync status without crashing.

**Acceptance Scenarios**:

1. **Given** one client has elevated message delay, **When** turn/timer updates arrive late, **Then** the client corrects to current authoritative state and does not remain permanently desynchronized.
2. **Given** a client cannot reconnect for a sustained period, **When** live updates are unavailable, **Then** the client displays explicit loss-of-sync metadata (`disconnected_sync_lost`, `reconnect_window_expired`, `wait_for_reconnect_or_rejoin`), avoids presenting stale state as live, and remains stable.

### Edge Cases

- A turn update and timer update occur in quick succession and arrive out of order at a client.
- A client reconnects after multiple missed turns and timer resets.
- Latency spikes cause delayed delivery of obsolete state compared with newer authoritative state.
- A client disconnects exactly at turn boundary when authoritative state changes.
- A client remains disconnected for an extended period and repeatedly fails reconnect attempts.

## Assumptions

- The server remains authoritative for turn ownership and timer values.
- Multiplayer matches include at least two concurrently connected clients during validation.
- Timer comparison tolerance accounts for normal UI rendering granularity rather than exact visual millisecond parity.
- Existing authentication/session entry behavior for matches is unchanged by this feature.
- Network interruptions are transient in standard reconnect scenarios and can be simulated for testing.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST establish and maintain a live real-time connection for each client that joins an active multiplayer match.
- **FR-002**: The system MUST broadcast authoritative turn-change updates to all currently connected match participants whenever turn ownership changes.
- **FR-003**: The system MUST broadcast authoritative timer updates to all currently connected match participants whenever timer state changes at or during turn boundaries.
- **FR-004**: The client experience MUST update displayed turn owner and timer state without manual refresh and within 1 second of the server-authoritative update publication timestamp (`publishedAt`); validation MUST compare server event `publishedAt` to client render timestamp (`renderedAt`) captured in integration telemetry.
- **FR-005**: The system MUST preserve synchronized turn owner and timer state across connected clients throughout consecutive turns in one active match.
- **FR-006**: The system MUST detect lost client connection and initiate reconnect attempts according to defined retry behavior.
- **FR-006a**: Reconnect attempts MUST use exponential backoff and continue for up to 30 seconds before transitioning the client to disconnected state.
- **FR-007**: After successful reconnect, the system MUST resynchronize the client to the current authoritative match state before treating it as fully in-sync.
- **FR-008**: If reconnect cannot be completed within the 30-second recovery window measured from disconnect detection, the client MUST transition to an explicit loss-of-sync state and MUST NOT imply live synchronization is active.
- **FR-008a**: Turn outcome during disconnect MUST be determined solely by the active turn timer; if the timer expires before reconnection, the disconnected player loses that turn.
- **FR-008b**: When reconnect-window timing and timer-expiry timing overlap, timer-expiry turn outcome (`turn_lost_on_timeout`) takes precedence for turn resolution, while reconnect-window expiry governs only connection-state status.
- **FR-008c**: To satisfy FR-008, loss-of-sync feedback payloads and UI state MUST include synchronization state (`disconnected_sync_lost`), reason (`reconnect_window_expired`), and required user action (`wait_for_reconnect_or_rejoin`).
- **FR-009**: Under delayed message delivery conditions, the client MUST reconcile to the most recent authoritative state and avoid persistent desynchronization.
- **FR-009a**: The client MUST apply only update messages that are newer than the last applied authoritative sequence/version and MUST ignore stale out-of-order updates.
- **FR-009b**: Persistent desynchronization is defined as a client state mismatch that remains unresolved for more than 3 seconds after the client receives a newer authoritative update.
- **FR-010**: The system MUST isolate synchronization events per match so updates from one match never alter another active match.
- **FR-011**: The system MUST capture synchronization observability signals including desynchronization incidents, reconnect attempts/outcomes, and time-to-resynchronization with match-level diagnostic context.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: The feature MUST preserve frontend/backend boundaries and identify impacted areas for real-time state distribution and UI state refresh.
- **CR-002 (Data Boundaries)**: The feature MUST keep SQLite ownership for identity/profile data and Neo4j ownership for gameplay graph validation unchanged, with turn/timer sync treated as runtime session-domain state.
- **CR-003 (Security)**: The feature MUST enforce existing session/token validation and RBAC behavior (`admin`, `registered_user`, `guest_user`) for match participation and update visibility.
- **CR-004 (Real-Time Integrity)**: Multiplayer behavior MUST remain server-authoritative for turn/timer state and include explicit disconnect/reconnect resynchronization handling.
- **CR-005 (Testing and CI)**: The feature MUST include automated validation aligned with `ATs/AT-42.md` for connection establishment, turn/timer sync, reconnect recovery, latency correction, and disconnected-state feedback before merge.
- **CR-006 (Traceability)**: User stories and requirements MUST map to `UCs/UC-42.md`, `SCs/SC-42.md`, and `ATs/AT-42.md`.
- **CR-007 (Documentation)**: The feature MUST update relevant gameplay/session documentation for synchronization behavior, reconnect handling, and user-visible connection status expectations.

### Key Entities *(include if feature involves data)*

- **Match Synchronization State**: The authoritative per-match turn owner and timer values currently in effect for active gameplay.
- **Connection Session**: A participant's live match connection state, including connected/disconnected/reconnecting status and last synchronization checkpoint.
- **Synchronization Update Event**: A real-time message carrying authoritative turn or timer change information for one specific match, including monotonic ordering metadata.
- **Resynchronization Snapshot**: The latest authoritative state sent to a reconnecting client to restore in-sync gameplay view.

### Dependencies

- Multiplayer session management MUST provide an authoritative participant roster for each active match and reflect join/leave/disconnect state changes for synchronization eligibility checks.
- Authoritative gameplay state provider MUST emit current turn owner, timer value, and monotonic state version for every turn boundary and timer update event.
- Client-side synchronization layer MUST retain last-applied authoritative version and expose whether an incoming update was applied or ignored as stale/out-of-order.
- Connection-state signaling MUST expose disconnect-detection time and reconnect-attempt window status so the 30-second recovery boundary can be evaluated consistently.

### Traceability Mapping

- **User Story 1** maps to UC-42 main scenario steps 1-5 and AT-42-01, AT-42-02, AT-42-03, AT-42-04, AT-42-08.
- **User Story 2** maps to UC-42 extension 2a and AT-42-05.
- **User Story 3** maps to UC-42 extension 2a/3a handling and AT-42-06, AT-42-07.
- **Ordering guard requirements (FR-009a, FR-009b)** map to AT-42-07 latency-delay correction behavior.
- **Success Criteria** align with SC-42 outcomes on synchronization consistency, recovery, and resilient behavior under degraded network conditions.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In active-match validation with at least two clients, 100% of observed turn boundaries show the same active player across connected clients.
- **SC-002**: In active-match validation with at least two clients, at least 95% of turn-boundary timer displays across clients are aligned within 1 second of authoritative state publication.
- **SC-003**: During reconnect tests where one client is temporarily disconnected, at least 95% of reconnection attempts restore correct turn/timer state within 5 seconds after connectivity returns.
- **SC-004**: During induced latency tests, delayed clients converge to current authoritative turn/timer state after update receipt with 0 persistent desynchronization incidents in the test run.
- **SC-005**: During prolonged disconnect tests, 100% of disconnected clients show explicit synchronization-loss feedback and 0 client crashes occur.
- **SC-006**: Across multi-match concurrency tests, 0 cross-match synchronization leakage incidents are observed.
- **SC-007**: In synchronization recovery validation, 100% of desynchronization incidents include diagnostic records with reconnect outcome and measured recovery time.

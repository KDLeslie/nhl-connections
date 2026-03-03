# Feature Specification: Update Matches in Real Time

**Feature Branch**: `040-update-match-realtime`  
**Created**: 2026-03-01  
**Status**: Draft  
**Input**: User description: "UC-40: Update Matches in Real Time"

## Clarifications

### Session 2026-03-01

- Q: What disconnection timeout should trigger automatic player removal from an active match? → A: No disconnection timeout; gameplay timer determines loss and there is no extra disconnection timeout handling.
- Q: Which rule should decide the winner when conflicting actions arrive nearly simultaneously? → A: First valid action received by the server wins.
- Q: What should happen to a player action submitted while the server is temporarily unavailable? → A: Reject immediately with a clear retry message.
- Q: What rapid-update batching window should the system use before sending a consolidated update? → A: 100 ms batching window.
- Q: What rejoin policy should apply to a disconnected player in an active match? → A: Rejoin allowed only before timer-based loss occurs.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Receive live match updates during active play (Priority: P1)

As a player in an active multiplayer match, I see match state changes on my screen within defined responsiveness targets so gameplay remains responsive.

**Why this priority**: Real-time synchronization is the core value of UC-40 and directly determines whether multiplayer gameplay feels playable.

**Independent Test**: Can be tested by running a live match with two connected players, triggering state changes, and confirming both clients reflect the same updated state promptly.

**Acceptance Scenarios**:

1. **Given** two connected players in an active match, **When** one player performs an action that changes match state, **Then** both players see the updated state without manual refresh.
2. **Given** two sequential match state changes, **When** clients receive updates, **Then** both clients show the same states in the same order.

---

### User Story 2 - Recover from temporary connection disruptions (Priority: P2)

As a player with temporary connection issues, I am resynchronized to the current authoritative match state after connectivity returns.

**Why this priority**: Recovery from routine network interruptions is critical for maintaining trust and preventing match abandonment.

**Independent Test**: Can be tested by introducing temporary latency/interruption for one player, restoring connectivity, and verifying the affected client converges to the same current state as other clients.

**Acceptance Scenarios**:

1. **Given** a player experiences temporary network latency or interruption, **When** connectivity is restored, **Then** the player is resynchronized to the current authoritative match state.
2. **Given** the game server is temporarily unavailable, **When** a player attempts an action requiring a state update, **Then** the action is rejected immediately and the player is informed to retry after service recovery.

---

### User Story 3 - Preserve integrity under rapid or conflicting updates (Priority: P3)

As a player, I receive a consistent authoritative state even when update frequency is high or multiple players submit conflicting actions at the same time.

**Why this priority**: Integrity under stress conditions prevents divergence and protects fair gameplay outcomes.

**Independent Test**: Can be tested by generating rapid state changes and near-simultaneous conflicting actions, then verifying clients converge on one authoritative state without corruption.

**Acceptance Scenarios**:

1. **Given** many match state changes occur rapidly, **When** the system distributes updates, **Then** players receive consolidated updates using a 100 ms batching window that preserve final state correctness.
2. **Given** conflicting player actions occur nearly simultaneously, **When** the system resolves conflict, **Then** one authoritative outcome is applied and broadcast consistently to all clients.
3. **Given** a player disconnects during an active match, **When** the gameplay timer expires while that player cannot act, **Then** the player loses by timer and no separate disconnection-timeout removal flow is applied.
4. **Given** a player disconnects and later reconnects before timer-based loss occurs, **When** they rejoin, **Then** they resume from current authoritative match state.

### Edge Cases

- A client joins or reconnects after the match has progressed and must immediately receive current authoritative state instead of stale state.
- Rapid update bursts (for example, multiple updates within a short interval) are consolidated over a fixed 100 ms batching window so clients are not overwhelmed and final outcomes are not dropped.
- Conflicting simultaneous actions from different players must resolve deterministically so clients do not diverge.
- Extended network degradation may delay one client while the match continues; deterministic resynchronization outcomes and consistency thresholds must still be met after connectivity recovery.
- Temporary server outage must not cause misleading UI states that imply updates were applied when they were not.
- Player actions attempted during server outage must be rejected clearly and must not be silently queued or locally committed.
- A disconnected player is not removed by a separate disconnection timeout; gameplay timer expiration determines loss outcomes.
- A disconnected player may rejoin only before timer-based loss is triggered; after timer-based loss, rejoin cannot reverse the outcome.
- Client update handling must prevent older state versions from overwriting newer already-applied versions.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST propagate every authoritative match state change over the realtime transport layer to all currently connected match participants without requiring manual refresh.
- **FR-002**: The system MUST ensure connected participants receive and display match state changes in authoritative order.
- **FR-003**: The system MUST provide newly joined (first-time join for the active match session) or reconnected participants the current authoritative match state before they continue interaction.
- **FR-004**: When temporary latency or interruption occurs for a participant, the system MUST attempt automatic resynchronization after connectivity is restored using a bounded retry policy of up to 5 attempts over 30 seconds with retry intervals of 1s, 2s, 4s, 8s, and 15s; if all attempts fail, the participant MUST be marked unsynchronized and shown explicit manual retry guidance.
- **FR-005**: During temporary server unavailability, the system MUST reject state-changing player actions immediately and present retry guidance that includes both the rejection reason (`service temporarily unavailable`) and explicit retry condition (`retry after service recovery is confirmed`).
- **FR-006**: After server recovery from temporary unavailability, the system MUST restore live update flow and participant state synchronization within 3 seconds for at least 95% of validated recovery sessions, and within 5 seconds for 100% of validated recovery sessions.
- **FR-007**: The system MUST render client-visible match state within 100 ms of receiving a valid authoritative update event on the client, without requiring manual page refresh.
- **FR-008**: Under normal expected multiplayer load (2 to 8 active participants per match and up to 100 concurrent active matches), live update behavior MUST remain consistent across participants for the full match session, with no participant applying a lower authoritative version than the latest applied version and with cross-participant authoritative version skew not exceeding 1 version for longer than 1 second.
- **FR-009**: When rapid state changes occur, the system MUST apply a fixed 100 ms batching window for controlled update distribution while preserving final authoritative outcomes.
- **FR-010**: The system MUST resolve conflicting simultaneous updates using server receive order, where the first valid action received by the server wins, and MUST prevent contradictory states from being applied concurrently.
- **FR-011**: After conflict resolution, the system MUST broadcast the resolved authoritative state consistently to all participants and provide clear outcome feedback to impacted players.
- **FR-012**: The system MUST NOT apply a separate disconnection-timeout removal policy; match outcomes for disconnected participants are determined by existing gameplay timer expiration rules.
- **FR-013**: The system MUST allow disconnected participants to rejoin an active match only before timer-based loss occurs and MUST preserve timer-based loss outcomes once triggered.
- **FR-014**: For conflict handling, an action is valid only if it satisfies current turn ownership, timer-state eligibility, session validity, gameplay rule constraints, and canonical NHL relationship-data validation checks at server receive time.
- **FR-015**: The system MUST prevent out-of-order or stale client state application by requiring clients to ignore any update whose authoritative state version is lower than the most recently applied version.
- **FR-016**: The system MUST record operational signals for update ordering anomalies, reconnect-resynchronization delay distribution, and outage-based action rejections; these signals MUST be retained for at least 30 days and queryable for post-match operational review by `matchId`, `participantId`, `signalType`, and time range.
- **FR-017**: During a 5-minute degraded-network interval affecting one participant, the match MUST preserve a single authoritative state for all participants and, after connectivity restoration, complete participant resynchronization within 10 seconds in at least 95% of validated sessions.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: The feature MUST preserve clear boundaries between match-state production, authoritative state management, and client presentation responsibilities.
- **CR-002 (Data Boundaries)**: Identity/profile ownership remains in SQLite-backed account/profile scope while gameplay graph ownership remains in Neo4j scope; this feature only governs live match-state synchronization behavior.
- **CR-003 (Security)**: Live update participation MUST be limited to valid session holders with role behavior aligned to explicit `admin`, `registered_user`, and `guest_user` access rules.
- **CR-004 (Real-Time Integrity)**: Match state outcomes MUST remain server-authoritative with deterministic ordering, reconnection resync, and timer-driven loss handling without separate disconnection-timeout removal.
- **CR-005 (Testing and CI)**: Automated acceptance coverage MUST include standard updates, ordering, reconnection, server outage recovery, rapid-update handling, conflict resolution, and timer-driven disconnection-loss behavior.
- **CR-006 (Traceability)**: User stories and requirements MUST map to [UC-40](../../UCs/UC-40.md), [SC-40](../../SCs/SC-40.md), and [AT-40](../../ATs/AT-40.md).
- **CR-007 (Documentation)**: Product and team documentation MUST describe player-visible behavior for live updates, outage messaging, conflict outcomes, and disconnect handling.

### Assumptions

- Normal expected load for this feature is bounded to 2-8 active participants per match and up to 100 concurrent active matches; deliberate stress-test extremes are excluded.
- No separate disconnection-timeout removal policy is applied; gameplay timer rules govern loss outcomes during disconnections.
- Players with temporary connection issues can re-establish connectivity within a practical session window.
- Match rules for continuation, pause, or completion after player removal already exist and are applied consistently.

### Dependencies

- Active match sessions can identify current participants and track their connection status.
- The platform can detect server availability changes and communicate status to participants.
- Match-state updates can be correlated to authoritative ordering and synchronized across all clients.
- Operational telemetry capture and query capabilities are available for match-level reliability and ordering signals.

### Key Entities *(include if feature involves data)*

- **Authoritative Match State**: The current server-approved representation of turn ownership, submitted actions, timers, scores, and phase progression.
- **Live Update Event**: A delivered notification that conveys one or more authoritative state changes to active participants.
- **Participant Connection State**: A participant lifecycle state indicating connected, temporarily interrupted, reconnected, or disconnected while gameplay timer rules continue to govern match outcomes.
- **Conflict Resolution Outcome**: A single authoritative decision produced when simultaneous incompatible actions are submitted, determined by first valid server-received action.

### Terminology

- **Participant**: The canonical term for a user present in a match session (registered or guest).
- **Player**: Synonym used in user-facing text; implementation and testing artifacts use `participant` for consistency.
- **Client**: The frontend runtime instance for a participant connection.

### Traceability Matrix

| Requirement | Acceptance Scenario(s) | Acceptance Test(s) |
|--------|--------|--------|
| FR-001 | User Story 1 - Scenario 1 | AT-40-01, AT-40-08, AT-40-09 |
| FR-002 | User Story 1 - Scenario 2 | AT-40-02 |
| FR-003 | Edge case (join/reconnect state bootstrap) | AT-40-03 |
| FR-004 | User Story 2 - Scenario 1 | AT-40-04, AT-40-05 |
| FR-005 | User Story 2 - Scenario 2 | AT-40-06 |
| FR-006 | User Story 2 - Scenario 2 | AT-40-07 |
| FR-007 | User Story 1 - Scenario 1 | AT-40-08 |
| FR-008 | User Story 1 - Scenario 1 | AT-40-09 |
| FR-009 | User Story 3 - Scenario 1 | AT-40-10, AT-40-11 |
| FR-010 | User Story 3 - Scenario 2 | AT-40-12 |
| FR-011 | User Story 3 - Scenario 2 | AT-40-13 |
| FR-012 | User Story 3 - Scenario 3 | AT-40-14 (interpreted as timer-driven loss handling without separate disconnect-timeout removal) |
| FR-013 | User Story 3 - Scenario 4 | AT-40-14 (rejoin-eligibility boundary before timer-based loss) |
| FR-014 | User Story 3 - Scenario 2 | AT-40-12 |
| FR-015 | User Story 1 - Scenario 2 | AT-40-02, AT-40-03 |
| FR-016 | User Story 2 - Scenario 1 and 2 | AT-40-04, AT-40-06, AT-40-07 |
| FR-017 | User Story 2 - Scenario 1 | AT-40-05 |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing, at least 95% of normal-play match state changes are reflected to all connected participants within 1 second, and 100% within 3 seconds.
- **SC-002**: In acceptance testing for ordered updates, 100% of evaluated sessions preserve authoritative update order across all connected participants.
- **SC-003**: In acceptance testing for temporary client interruption, at least 95% of affected clients resynchronize to current authoritative state within 5 seconds of restored connectivity.
- **SC-004**: In acceptance testing for temporary server outage and recovery, 100% of sessions show clear delay/unavailability messaging during outage, and at least 95% of sessions restore update propagation and participant synchronization within 3 seconds after recovery (100% within 5 seconds).
- **SC-005**: In acceptance testing for rapid-update and conflict scenarios, 100% of sessions using the 100 ms batching window end in a single consistent authoritative state across all clients without client-state divergence.
- **SC-006**: In acceptance testing under degraded-network conditions lasting 5 minutes for one participant, at least 95% of sessions restore that participant to authoritative state within 10 seconds after connectivity recovery and 100% of sessions preserve a single authoritative state across participants.
- **SC-007**: In acceptance testing under normal expected multiplayer load (2 to 8 participants per match and up to 100 concurrent active matches), 100% of evaluated sessions show no authoritative version regression and no cross-participant authoritative version skew greater than 1 version for longer than 1 second.

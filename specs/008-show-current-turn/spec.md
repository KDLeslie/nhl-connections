# Feature Specification: See Whose Turn It Is

**Feature Branch**: `008-show-current-turn`  
**Created**: 2026-03-11  
**Status**: Draft  
## Clarifications

### Session 2026-03-11

- Q: When the active player disconnects during their turn, should the UI pause or skip? → A: Pause the turn until reconnect or timeout with a clear waiting message.
- Q: During desync, should the UI show a resyncing state? → A: Yes, show a visible resyncing state until the snapshot arrives.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See Current Turn and Timer (Priority: P1)

A player wants to clearly see whose turn it is and how much time remains, with updates staying correct during turn changes, reconnects, and temporary desyncs.

**Why this priority**: Turn visibility is continuous during gameplay and directly affects fairness and usability for every participant.

**Independent Test**: Can be fully tested by observing the match screen during a turn change, a reconnect, and a desync recovery while verifying the active player indicator and timer stay correct.

**Acceptance Scenarios**:

1. **Given** a match is active and Player A is on turn, **When** any participant views the match screen, **Then** the system shows a Current Turn indicator for Player A, shows an `On Turn` label and accent highlight on Player A in the participant list, and displays a visible countdown timer.
2. **Given** Player A completes a valid turn and the server advances to Player B, **When** the update is received, **Then** all clients move the `On Turn` label and accent highlight to Player B with a refreshed timer and no duplicate active indicators.
3. **Given** Player C reconnects or joins mid-match, **When** the client receives the authoritative turn snapshot, **Then** the indicator and timer immediately match the server state without stale UI.
4. **Given** a client misses realtime updates, **When** a desync is detected, **Then** the client requests a snapshot and replaces local turn state with the authoritative state.
5. **Given** the active player disconnects during their turn, **When** the server applies its turn policy, **Then** the UI reflects the resulting paused/skip status and timer behavior with a clear message.
6. **Given** a user is in spectator mode, **When** they view the match screen, **Then** the turn indicator and timer are visible while gameplay inputs are disabled.

### Edge Cases

- Client receives conflicting active-player updates; only the latest authoritative snapshot is shown.
- Timer reaches zero while a client is desynced; resync shows the correct next state without intermediate flicker.
- Reconnect snapshot fails; UI shows an error and prompts a retry instead of showing stale turn data.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST display a Current Turn indicator showing the active player identity (name/avatar) and a visible countdown timer.
- **FR-002**: System MUST highlight the active player in the participant list by showing an `On Turn` text label next to the active player name and an accent highlight style (row background or border) that is not used for inactive participants; when the turn changes, both cues MUST be removed from the previous active player and applied to the new active player in the same update.
- **FR-003**: System MUST update the Current Turn indicator and highlight for all participants when the server advances the turn, without duplicate active indicators.
- **FR-004**: System MUST synchronize turn state on reconnect/join by requesting and applying an authoritative snapshot immediately.
- **FR-005**: System MUST detect desynchronization, show a visible resyncing state, and replace local turn state with the authoritative snapshot.
- **FR-006**: System MUST reflect the server-applied disconnect policy. When the active player disconnects, the UI pauses the turn, shows a waiting-for-reconnect message, and resumes or times out based on the server rule.
- **FR-007**: System MUST allow spectators to view the Current Turn indicator and timer while disabling gameplay input.
- **FR-008**: System MUST show an error and retry option when a turn-state resync fails instead of leaving stale state visible.
- **FR-009**: System MUST display timer values that match the authoritative remaining time from the server.

### Acceptance Criteria Mapping

- **FR-001**: AT-08-01
- **FR-002**: AT-08-01
- **FR-003**: AT-08-02
- **FR-004**: AT-08-03
- **FR-005**: AT-08-04
- **FR-006**: AT-08-05
- **FR-007**: AT-08-06
- **FR-008**: AT-08-03, AT-08-04
- **FR-009**: AT-08-01, AT-08-02, AT-08-03

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: Feature MUST preserve frontend/backend boundaries and identify affected paths for turn indicator, participant list, and timer UI.
- **CR-002 (Data Boundaries)**: Feature MUST declare data ownership split between SQLite (identity/social/leaderboards) and Neo4j (NHL graph + validation logic). Turn indicator state and timer state are session-domain runtime data.
- **CR-003 (Security)**: Feature MUST define authentication requirements and RBAC access (`admin`, `registered_user`, `guest_user`), including spectator access rules.
- **CR-004 (Real-Time Integrity)**: Multiplayer behavior MUST define server-authoritative turn/timer state and resync handling.
- **CR-005 (Testing and CI)**: Feature MUST define automated tests for indicator display, turn-advance updates, resync, disconnect policy UI, and spectator mode; CI must run required tests and block merge on failures.
- **CR-006 (Traceability)**: Feature MUST map user stories to `UCs/UC-08.md`, `SCs/SC-08.md`, and acceptance tests in `ATs/AT-08.md`.
- **CR-007 (Documentation)**: Feature MUST identify updates for user-facing status messaging and Storybook coverage for changed frontend components.

### Key Entities *(include if feature involves data)*

- **TurnState**: Active player identity, remaining time, and turn order metadata for display.
- **ParticipantPresence**: Connection status and role (player vs spectator) for UI rules.
- **TurnIndicatorState**: Derived UI state for current-turn indicator and highlight flags.
- **ResyncStatus**: Desync detection status and last snapshot timestamp.

## Assumptions

- The server provides authoritative turn state including active player identity and remaining time.
- Spectator mode exists and is represented as a distinct role in the session.

## Dependencies

- Realtime session manager for turn state updates.
- Timer service for remaining-time values.
- Client resync endpoint for authoritative snapshots.

## Out of Scope

- Changing the underlying pause/skip policy itself (this feature only displays the server-applied policy).
- Modifying matchmaking or lobby behavior.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 99% of clients display the correct active player and timer within 1 second of a server-confirmed turn advance.
- **SC-002**: 95% of reconnecting clients show the correct current turn within 2 seconds of reconnect.
- **SC-003**: 100% of spectator sessions keep gameplay inputs disabled while showing the current turn indicator.
- **SC-004**: 0 instances of duplicate active-player indicators after a resync completes in test runs.

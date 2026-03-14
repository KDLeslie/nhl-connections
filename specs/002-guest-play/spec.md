# Feature Specification: Guest Play Session

**Feature Branch**: `002-guest-play`  
**Created**: 2026-03-01  
**Status**: Draft  
**Input**: User description: "UC-02: Play as Guest" (source artifacts: `UCs/UC-02.md`, `SCs/SC-02.md`, `ATs/AT-02.md`)

## Clarifications

### Session 2026-03-01

- Q: What guest session data retention policy should apply when a guest session ends? → A: Delete all guest progress when the guest session ends.
- Q: What gameplay mode access should guest users have? → A: Guests can access all modes, including ranked competitive play.
- Q: What inactivity timeout should apply to guest sessions? → A: No inactivity timeout; session lasts until explicit exit.
- Q: What should happen to a guest session if game session start fails? → A: Keep guest session active for one retry window, then auto-terminate if retry not successful.
- Q: What rate-limiting policy should apply to repeated guest session creation failures? → A: Moderate throttling after repeated failures (temporary cooldown).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Start Game as Guest (Priority: P1)

As a player, I want to start and play a game without creating an account so I can try the game immediately.

**Why this priority**: This is the core value of UC-02 and enables first-time play with minimal friction.

**Independent Test**: Can be fully tested by selecting "Play as Guest," entering gameplay, exiting, and confirming the temporary session lifecycle without any registration step.

**Acceptance Scenarios**:

1. **Given** a player is at the main menu and guest play is available, **When** the player selects "Play as Guest," **Then** the system creates a temporary guest session and starts a playable game session without requiring account creation.
2. **Given** a player is in an active guest game session, **When** the player exits the game, **Then** the system ends the game session, terminates the guest session, and returns the player to a safe end state (main menu or application exit).
3. **Given** guest session creation fails after the player selects "Play as Guest," **When** the failure is detected, **Then** the system shows an error message, does not start gameplay, and keeps the player at the entry point where they can retry or choose another option.
4. **Given** a guest session is created but game start fails, **When** the start failure is detected, **Then** the system informs the player, cleans up partial game state, and returns the player to a safe state to retry.
5. **Given** a transient failure previously blocked guest session creation, **When** the player retries after the failure condition is resolved, **Then** guest session creation and game start succeed without requiring account creation.

### Edge Cases

- Guest session creation succeeds but game startup times out before reaching a playable state.
- Player exits immediately after entering gameplay; session termination must still occur.
- Player attempts to continue using a terminated guest session token or identity.
- Intermittent platform outage causes repeated guest creation failures; user must remain in a recoverable state.
- Repeated failed guest-start attempts should trigger temporary cooldown with clear retry messaging.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a "Play as Guest" option to non-authenticated players that is visible on the main menu without scrolling and reachable in one interaction (single click/tap) from the main menu.
- **FR-002**: System MUST create a temporary guest session when a player chooses guest play.
- **FR-003**: System MUST start a playable game session only after guest session creation succeeds.
- **FR-004**: System MUST allow guest users to access gameplay without account registration and MUST allow guest users to enter all gameplay modes, including ranked competitive play.
- **FR-005**: System MUST terminate the guest session when the player exits the game session.
- **FR-006**: System MUST prevent reuse of a terminated guest session for gameplay access.
- **FR-006a**: System MUST delete guest player state and temporary guest credentials immediately when the guest session ends.
- **FR-007**: System MUST show a user-facing error message when guest session creation fails.
- **FR-008**: System MUST not enter gameplay when guest session creation fails.
- **FR-009**: System MUST notify the player and return them to a safe retry state if game session start fails after guest session creation.
- **FR-009a**: Safe retry state MUST mean: player is not in playable gameplay, guest session remains valid during retry window, player is returned to the guest entry point/main menu, and a retry action is available.
- **FR-010**: System MUST clean up partially initialized game-session state when game session start fails.
- **FR-011**: System MUST allow a retry flow after a guest session creation failure without forcing account creation.
- **FR-011a**: If cooldown is active, retry attempts after guest-session creation failure MUST be blocked until cooldown expires; once cooldown expires, retry MUST be allowed without requiring account creation.
- **FR-012**: System MUST keep an active guest session valid until the player explicitly exits; no automatic inactivity timeout is applied.
- **FR-013**: System MUST keep the guest session active for exactly one retry window after game session start failure, where the retry window is one retry attempt within 3 minutes of failure detection.
- **FR-013a**: If the retry attempt fails, or if no retry is attempted within 3 minutes, system MUST auto-terminate the guest session and require a new guest start.
- **FR-014**: System MUST apply temporary cooldown throttling after repeated guest session creation failures using this rule: 3 failed guest-session creation attempts within 5 minutes triggers a 2-minute cooldown.
- **FR-014a**: During cooldown, system MUST block new guest-session creation attempts and display a retry-when-available message that includes remaining wait time in seconds.

### Non-Functional Requirements

- **NFR-001 (Reliability)**: System MUST return players to safe retry state within 5 seconds after game-start failure detection.
- **NFR-002 (Observability)**: System MUST record non-sensitive operational events for guest-session creation failures, cooldown trigger events, retry-window expirations, and terminated-session reuse attempts.
- **NFR-003 (Security Logging)**: Operational events for this flow MUST exclude plaintext credentials and other secrets.
- **NFR-004 (Consistency)**: No inactivity timeout applies while guest session is `active`; retry-window expiration rules apply only while session is in post-failure retry state.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: The feature MUST preserve frontend/backend boundaries by keeping guest entry and error/retry interactions in UI-facing layers and guest/game session lifecycle decisions in backend-facing layers.
- **CR-002 (Data Boundaries)**: The feature MUST keep identity/profile persistence for registered accounts in the account data store, treat guest sessions as temporary session data, and leave gameplay graph responsibilities unchanged.
- **CR-003 (Security)**: The feature MUST enforce guest access as `guest_user`, avoid privilege escalation to `registered_user` or `admin`, and ensure temporary guest credentials are not treated as long-term secrets.
- **CR-004 (Real-Time Integrity)**: If multiplayer gameplay is entered through guest flow, server-authoritative validation of turns/timers and disconnect/resync handling MUST remain intact for guest players.
- **CR-005 (Testing and CI)**: Automated acceptance coverage MUST include main success flow, guest session creation failure, game start failure, retry-after-failure, and guest exit termination behavior before merge.
- **CR-006 (Traceability)**: This specification MUST trace to `UCs/UC-02.md`, `SCs/SC-02.md`, and `ATs/AT-02.md`.
- **CR-007 (Documentation)**: User-facing flow documentation MUST describe guest entry behavior, error messaging expectations, and guest session end behavior.

### Assumptions

- Guest sessions are intentionally temporary and are not persisted for reuse across independent play sessions.
- Guest gameplay progress and guest identity state are deleted when the guest session ends.
- Guest users can access the core play path but not account-only profile capabilities.
- Guest users are allowed in both casual and competitive gameplay modes.
- Guest sessions remain active without inactivity timeout until explicit player exit, unless the session is in post-failure retry state.
- After a game-start failure, one retry attempt is allowed within 3 minutes before forced guest-session termination.
- Repeated guest session creation failures trigger temporary cooldown before additional attempts.
- On failure, returning to main menu or equivalent guest entry point is an acceptable safe state.

### Dependencies

- Guest session lifecycle depends on guest session management capability being available.
- Entering playable state depends on game-session start capability being available.
- Cooldown messaging depends on ability to compute and present remaining wait time in seconds.

### Terminology

- **Temporary guest session**: A non-persistent player session that is deleted at termination and cannot be reused.
- **Safe retry state**: Non-playable state at guest entry point/main menu with retry action available and no active gameplay instance.
- **Retry window**: One retry attempt allowed within 3 minutes after game-start failure.
- This specification uses the terms **safe retry state** and **retry window** consistently across plan, contract, tasks, and quickstart artifacts.

### Key Entities *(include if feature involves data)*

- **Guest Session**: Temporary play identity created without registration; includes session status (active/terminated) and lifecycle boundaries.
- **Game Session**: Active gameplay context linked to a player session; must only start when guest session creation succeeds.
- **Guest Player State**: In-session state needed for gameplay continuity during an active session, discarded when the guest session ends.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing, 100% of valid guest-play attempts reach a playable state without account creation.
- **SC-002**: 100% of simulated guest-session creation failures keep players out of gameplay and present a clear retry-capable error state.
- **SC-003**: 100% of simulated game-start failures after guest creation return players to a safe retry state and do not leave an active playable session.
- **SC-004**: 100% of guest exits terminate the active guest session, and subsequent gameplay access requires a new guest start or authenticated login.
- **SC-005**: 100% of cooldown-triggered guest-start rejections include remaining wait time in seconds and block gameplay entry during the cooldown interval.
- **SC-006**: 100% of post-failure retry windows expire or fail according to the one-attempt/3-minute rule and force new guest start.

## Traceability Matrix

| Requirement Group | Source Use Case / Scenario | Acceptance Tests | Design Artifacts |
|-------------------|----------------------------|------------------|------------------|
| FR-001 to FR-004 (guest entry and access scope) | UC-02 main flow, SC-02 main narrative | AT-02-01 | plan.md, contracts/guest-session-api.md |
| FR-005 to FR-006a (session termination and non-reuse) | UC-02 step 5, SC-02 exit narrative | AT-02-05 | data-model.md, contracts/guest-session-api.md |
| FR-007 to FR-011a (failure, recovery, retry) | UC-02 extensions 2a and 3a, SC-02 alternative paths | AT-02-02, AT-02-03, AT-02-04 | plan.md, data-model.md, contracts/guest-session-api.md |
| FR-012 to FR-014a (inactivity/cooldown/retry-window boundaries) | UC-02 extensions and clarifications | AT-02-02, AT-02-03, AT-02-04 | data-model.md, contracts/guest-session-api.md |
| CR-001 to CR-007 + NFR-001 to NFR-004 | Constitutional alignment for UC-02 | AT-02 suite coverage expectation | plan.md, quickstart.md |

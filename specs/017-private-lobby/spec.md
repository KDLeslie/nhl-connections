# Feature Specification: Create Private Lobby

**Feature Branch**: `017-private-lobby`  
**Created**: 2026-03-11  
**Status**: Draft  
**Input**: User description: "Each feature should come from a single user story. Each feature should have its own Git branch, following the naming convention as follows: `XXX-description-of-branch`, where XXX is the use case number. For each use case provided in the folders, please create the specification from the Use Case (in `UCs`) and the acceptance tests (in `ATs`). Please do this for UC-17."

## Clarifications

### Session 2026-03-11

- Q: Who can create private lobbies? -> A: Only registered users can create; guests can join via invite.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create Private Lobby (Priority: P1)

As a player, I want to create a private lobby with optional settings so I can host a controlled multiplayer session and invite only specific participants.

**Why this priority**: Private lobbies enable core social play sessions and are the entry point for invited matches.

**Independent Test**: Can be fully tested by creating a private lobby with valid settings, verifying invite access and visibility, and exercising invalid settings, collisions, cancellation, and connection failure paths.

**Acceptance Scenarios**:

1. **Given** the player is eligible to host, **When** they create a private lobby with valid settings, **Then** a unique lobby ID and invite code/link are generated, the player is assigned as host, and the lobby is not publicly listed.
2. **Given** invalid configuration values, **When** the player confirms creation, **Then** the system rejects the request with a clear validation error and no lobby is created.
3. **Given** a lobby ID collision occurs, **When** the system detects the collision, **Then** it regenerates a unique ID or returns a retryable error without creating duplicate lobbies.
4. **Given** lobby creation succeeds but realtime connection fails, **When** the system attempts to connect, **Then** it shows a connection error and allows the host to retry without losing lobby state.
5. **Given** the player cancels before confirming, **When** they cancel the creation flow, **Then** no lobby is created and they return to the previous screen.
6. **Given** a private lobby exists, **When** another player uses public matchmaking, **Then** the private lobby is not visible and is only accessible via a valid invite code/link.
7. **Given** the lobby is open before match start, **When** the host removes a participant, **Then** the participant is removed and cannot remain in the lobby.
8. **Given** the lobby is open before match start, **When** the host regenerates the invite code/link, **Then** the previous invite is invalidated and the new invite is required to join.

---

### Edge Cases

- Player enters boundary values for settings (minimum/maximum player count, timer limits).
- Player retries creation after a transient failure and receives a new invite code/link.
- Invite code/link is shared incorrectly; unauthorized players cannot access the lobby.
- Host disconnects immediately after creation; lobby remains private and recoverable within a short grace window.
- Player attempts to exceed the maximum lobby size.
- Host removes a participant immediately after they join.
- Host regenerates invite code after accidental sharing.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow eligible registered users to start a private lobby creation flow from the multiplayer entry point.
- **FR-002**: System MUST present optional lobby settings (e.g., max players, timers, rule variations) and allow cancellation before confirmation.
- **FR-002a**: System MUST enforce lobby setting bounds: max players between 2 and 4, turn timer between 15 and 120 seconds, and total match timer between 5 and 30 minutes.
- **FR-002b**: System MUST allow up to 3 optional rule-variation flags, each chosen from a predefined list.
- **FR-003**: System MUST validate lobby settings and reject invalid values with clear errors, without creating a lobby.
- **FR-004**: System MUST generate a unique lobby ID and secure invite code/link for each private lobby and handle collisions by regeneration or retryable error.
- **FR-004a**: Invite codes MUST be at least 8 characters, unguessable, and expire 24 hours after creation if unused.
- **FR-005**: System MUST create the lobby with the requester assigned as host and show lobby details (invite code/link, participants, settings, and start controls if applicable).
- **FR-006**: System MUST connect the host to the lobby in realtime and, on connection failure after creation, allow retry without losing lobby state.
- **FR-006a**: On connection failure, the lobby remains in a recoverable pending state and a retry attempt reuses the same lobby ID and settings.
- **FR-007**: System MUST ensure private lobbies are not publicly listed and are accessible only via a valid invite code/link.
- **FR-007a**: System MUST reject invalid or expired invite codes/links with a clear unauthorized or invalid-invite message.
- **FR-008**: System MUST keep lobby creation idempotent for identical submissions within the same creation attempt to prevent duplicate lobbies.
- **FR-008a**: Idempotency applies to identical create-lobby requests from the same requester within a 30-second window.
- **FR-009**: System MUST retain a newly created private lobby for a short grace window if the host disconnects before the match starts; after the window expires without reconnection, the lobby expires.
- **FR-010**: System MUST enforce a maximum lobby size of 4 players for private lobbies.
- **FR-011**: System MUST allow the host to remove participants before the match starts.
- **FR-012**: System MUST allow the host to regenerate the invite code/link before match start, invalidating the previous invite.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: Feature MUST preserve frontend/backend boundaries and identify affected paths (lobby creation UI, lobby service, realtime lobby connection flow).
- **CR-002 (Data Boundaries)**: Feature MUST declare data ownership split between SQLite (identity/profile/leaderboards) and Neo4j (NHL graph + validation logic); lobby runtime state is session-domain data.
- **CR-003 (Security)**: Feature MUST define authentication requirements and RBAC role access (`admin`, `registered_user`, `guest_user`) for creating and viewing private lobbies, and document secret handling for invite codes/links.
- **CR-004 (Real-Time Integrity)**: Feature MUST define server-authoritative lobby creation and deterministic handling of connection failures and retries.
- **CR-005 (Testing and CI)**: Feature MUST define required automated tests (integration and contract when interfaces change) and CI merge criteria.
- **CR-006 (Traceability)**: Feature MUST map user stories to `UCs/UC-17.md`, `SCs/SC-17.md`, and acceptance tests in `ATs/AT-17.md`.
- **CR-007 (Documentation)**: Feature MUST identify updates for file headers, function-level docs, and Storybook for changed frontend components.

### Key Entities *(include if feature involves data)*

- **PrivateLobby**: Represents a private lobby instance with ID, host, visibility, and status.
- **LobbySettings**: Optional configuration values for a lobby (player limit, timer rules, variants).
- **InviteCredential**: The invite code or link that grants access to the private lobby.
- **LobbyParticipant**: A participant and role within the lobby (host or invited player).

### Assumptions

- Only registered users can host a private lobby; guests may join via invite code/link.
- Invite codes/links remain valid at least through initial lobby setup and connection retry.
- Lobby retention grace window is 10 minutes if host disconnects before match start.
- Private lobbies allow up to 4 participants.
- Host removal is only available before match start.
- Invite regeneration is allowed only before match start.
 
### Error/Recovery Behavior

- When the host disconnects before match start, the system notifies remaining participants that the lobby is in a 10-minute grace period and will expire if the host does not return.

### Dependencies

- Lobby service for creating and storing private lobbies.
- Realtime service for connecting the host to the lobby.
- Identity service for determining eligibility and host role.
- If lobby or realtime services are unavailable, the system returns a retryable error and suggests a retry window of 60 seconds.

### Out of Scope

- Public matchmaking or lobby discovery.
- Post-creation host controls during an active match.
- Invite regeneration after match start.
- Invite acceptance and join flow (covered by separate use cases).
- Lobby expiration rules beyond the host-disconnect grace window.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At least 95% of private lobby creation attempts complete successfully within 5 seconds under normal conditions.
- **SC-002**: 100% of invalid configuration attempts are rejected with a clear error and no lobby created.
- **SC-003**: 0 private lobbies appear in public matchmaking results across test runs.
- **SC-004**: 95% of realtime connection retry attempts succeed without requiring lobby re-creation.

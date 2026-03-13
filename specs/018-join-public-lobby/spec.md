# Feature Specification: Join Public Lobby

**Feature Branch**: `018-join-public-lobby`  
**Created**: 2026-03-11  
**Status**: Draft  
**Input**: User description: "Each feature should come from a single user story. Each feature should have its own Git branch, following the naming convention as follows: `XXX-description-of-branch`, where XXX is the use case number. For each use case provided in the folders, please create the specification from the Use Case (in `UCs`) and the acceptance tests (in `ATs`). Please do this for UC-18."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Join Public Lobby (Priority: P1)

As a player, I want to quickly join an available public lobby so I can start playing without needing invites or private coordination. "Quickly" is defined by **SC-001**.

**Why this priority**: Quick match is a primary entry point for multiplayer sessions.

**Independent Test**: Can be fully tested by joining an available lobby, handling no-availability, full-lobby race, connection failure, authentication failure, and in-progress transitions.

**Acceptance Scenarios**:

1. **Given** a public lobby has capacity, **When** the player selects Join Public Lobby, **Then** the system assigns a lobby, connects the player, and synchronizes lobby state.
2. **Given** no suitable public lobby exists, **When** matchmaking completes, **Then** the system informs the player and offers to continue searching, create a new public lobby, or return to the main menu.
3. **Given** the selected lobby becomes full before join completes, **When** the system detects the full lobby, **Then** it re-runs matchmaking and follows the no-availability flow if none exist.
4. **Given** the realtime connection fails after a lobby is selected, **When** the system attempts to connect, **Then** the player receives an error and can retry matchmaking without a ghost participant.
5. **Given** authentication fails during join, **When** the system cannot verify the session, **Then** the player is not added to the lobby and can retry login or continue as guest if allowed.
6. **Given** a lobby transitions to in-progress during join, **When** late-join is not allowed, **Then** the system denies entry and resumes matchmaking.

---

### Edge Cases

- Player repeatedly retries join; system avoids duplicate lobby assignments.
- Matchmaking returns a lobby with mismatched settings; system rejects and continues search.
- Player declines all offered actions after no-lobby result; system returns to main menu.
- Network interruption during lobby state synchronization; player remains unassigned.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow a player to initiate public lobby matchmaking from the main menu.
- **FR-002**: System MUST search for a public lobby with available capacity and compatible settings.
- **FR-002a**: Compatible settings MUST match on region, max players, and rule variants; lobbies with mismatched settings are rejected and matchmaking continues.
- **FR-003**: System MUST assign the player to a selected lobby and synchronize lobby state (participants, settings, ready status).
- **FR-003a**: If lobby state synchronization is interrupted or fails, the player MUST remain unassigned and the system MUST allow retry matchmaking.
- **FR-004**: System MUST handle the no-available-lobby case by presenting options to continue searching, create a new public lobby, or return to the main menu.
- **FR-004a**: Creating a new public lobby MUST require explicit player confirmation (no automatic creation).
- **FR-005**: System MUST re-run matchmaking if the selected lobby becomes full before join completes.
- **FR-006**: System MUST not create partial or ghost participants when a realtime connection fails.
- **FR-007**: System MUST deny lobby entry on authentication failure and allow retry login or guest continuation if guest mode is allowed.
- **FR-008**: System MUST enforce a late-join policy: if late-join is not allowed, the player is denied and matchmaking resumes.
- **FR-009**: System MUST prevent duplicate lobby assignments for repeated identical join requests within a short window.
- **FR-009a**: The idempotency window for identical join requests MUST be 30 seconds, keyed by player identity plus matchmaking preferences; duplicate requests within the window MUST return the existing assignment or a deterministic no-lobby/failed outcome.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: Feature MUST preserve frontend/backend boundaries and identify affected paths.
- **CR-002 (Data Boundaries)**: Feature MUST declare data ownership split between SQLite (identity/social/leaderboards) and Neo4j (NHL graph + validation logic); lobby runtime state is session-domain data.
- **CR-003 (Security)**: Feature MUST define authentication requirements and RBAC role access (`admin`, `registered_user`, `guest_user`) for joining public lobbies, and document secret handling.
- **CR-004 (Real-Time Integrity)**: Feature MUST define server-authoritative join behavior and deterministic handling of connection failures and in-progress transitions.
- **CR-005 (Testing and CI)**: Feature MUST define required automated tests (integration and contract when interfaces change) and CI merge criteria.
- **CR-006 (Traceability)**: Feature MUST map user stories to `UCs/UC-18.md`, `SCs/SC-18.md`, and acceptance tests in `ATs/AT-18.md`.
- **CR-007 (Documentation)**: Feature MUST identify updates for file headers, function-level docs, and Storybook for changed frontend components.

### Key Entities *(include if feature involves data)*

- **PublicLobby**: A lobby open for matchmaking with capacity and settings.
- **MatchmakingRequest**: A request to find a suitable public lobby.
- **LobbyAssignment**: The assignment of a player to a lobby with join status.
- **LobbyStateSnapshot**: The synchronized state of a lobby at join time.

### Assumptions

- Matchmaking considers capacity and compatibility (region and settings).
- Guest continuation after authentication failure is allowed.
- Late-join is not allowed once a lobby is in-progress.
- Creating a new public lobby requires explicit player confirmation (no automatic creation).
- Spectators are not supported for public lobbies in this feature.

### Dependencies

- Matchmaking service for public lobby discovery.
- Lobby service for capacity and assignment.
- Realtime service for connection and state sync.
- Identity/authentication service for session validation.
- External services MUST return a retryable error response within 5 seconds when unavailable, and the client MUST surface a retry option to the player.
- Matchmaking retry attempts MUST be allowed after transient dependency failures without creating duplicate assignments.

### Out of Scope

- Ranked/ELO-based matchmaking.
- Spectator-only joins.
- Cross-region matchmaking overrides.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 95% of join attempts place the player in a public lobby or present alternatives within 5 seconds.
- **SC-002**: 0 ghost participants are created in test runs for connection failures.
- **SC-003**: 95% of lobby joins synchronize state within 2 seconds after connection.
- **SC-004**: 100% of authentication failures block lobby entry and present a retry option.

## Requirement-to-Validation Traceability

- User Story 1 and FR-001 through FR-009 map to `UCs/UC-18.md`, `SCs/SC-18.md`, and `ATs/AT-18.md` for validation coverage.

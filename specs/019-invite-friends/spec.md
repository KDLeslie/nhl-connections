# Feature Specification: Invite Friends to Lobby

**Feature Branch**: `019-invite-friends`  
**Created**: 2026-03-11  
**Status**: Draft  
**Input**: User description: "Each feature should come from a single user story. Each feature should have its own Git branch, following the naming convention as follows: `XXX-description-of-branch`, where XXX is the use case number. For each use case provided in the folders, please create the specification from the Use Case (in `UCs`) and the acceptance tests (in `ATs`). Please do this for UC-19."

## Clarifications

### Session 2026-03-11

- Q: Who can send lobby invites? → A: Host plus members explicitly granted invite permission.
- Q: Should invite acceptance reserve a slot? → A: Reserve a slot for 2 minutes after invite acceptance.
- Q: Which notification channels are required? → A: In-app and push notifications.


## User Scenarios & Testing *(mandatory)*

### User Story 1 - Invite Friends to Lobby (Priority: P1)

As a player in a lobby with invite permissions, I want to invite specific friends so they can join my lobby and play together.

**Why this priority**: Social play depends on fast, reliable invites and is a high-frequency flow.

**Independent Test**: Can be fully tested by inviting friends, handling offline/duplicate invites, notification failures, lobby capacity changes, match state transitions, and realtime join failures.

**Acceptance Scenarios**:

1. **Given** a player is in a lobby with invite permissions and a friend is online, **When** the player sends an invite, **Then** the friend receives the invite and can join the lobby successfully.
2. **Given** a friend is offline, **When** the player sends an invite, **Then** the system marks the friend as offline, queues the invite until expiry, and delivers it on next login.
3. **Given** a player selects a friend already in the lobby or already invited, **When** the player sends an invite, **Then** the system blocks the duplicate and explains why.
4. **Given** notification delivery fails, **When** the player sends an invite, **Then** the system reports the failure and allows retry without changing lobby state.
5. **Given** the lobby becomes full before the friend joins, **When** the friend accepts the invite, **Then** the system rejects the join and informs the friend the lobby is full.
6. **Given** the lobby transitions to in-progress, **When** the friend accepts the invite, **Then** the system follows the lobby late-join policy and informs the friend if join is denied.
7. **Given** realtime connection fails for the invited friend, **When** the friend accepts the invite, **Then** the friend is not added to the lobby and can retry via the invite.

---

### Edge Cases

- Invite sent to a friend who is already invited; system prevents duplicate invites.
- Invite expires before the friend accepts; system returns an expiration message.
- Player loses invite permission while an invite is pending; system blocks further invites and denies acceptance if required.
- Notification service outage persists; system allows retries without duplicating invites.
- Friend accepts invite exactly as lobby becomes full; system applies capacity check deterministically.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow players with invite permission to open the invite friends flow from within a lobby.
- **FR-002**: System MUST display the players friends list with online/offline status.
- **FR-003**: System MUST allow selecting one or more friends and confirming the invite.
- **FR-004**: System MUST send lobby invitation notifications to selected friends and record delivery status.
- **FR-004a**: For offline friends, system MUST queue invites until the earlier of next login or invite expiration and MUST expose queued delivery status to the inviter.
- **FR-005**: System MUST prevent duplicate invitations for friends already in the lobby or already invited.
- **FR-006**: System MUST support invitation retries when notification delivery fails without creating duplicate invites.
- **FR-007**: System MUST validate lobby capacity when an invited friend accepts and reject the join if the lobby is full.
- **FR-008**: System MUST enforce lobby session state rules on invite acceptance (late-join allowed only when the lobby policy permits it).
- **FR-009**: System MUST connect invited friends to the realtime server before adding them to the lobby participant list.
- **FR-010**: System MUST keep lobby state consistent and avoid partial/ghost participants on realtime connection failure.
- **FR-011**: System MUST allow invited friends to retry joining if realtime connection fails.
- **FR-011a**: Retry is allowed until the 2-minute reservation window expires; after expiration, the invitee must reaccept if still valid.
- **FR-012**: System MUST expire invites after 24 hours and inform the friend if the invite is expired.
- **FR-013**: System MUST restrict invite creation to users with `invite` permission and return an error for unauthorized attempts.
- **FR-013a**: Invite permissions MUST be granted to the lobby host and any member explicitly granted invite rights.
- **FR-014**: System MUST deliver invitations via in-app notifications and push notifications when available.
- **FR-015**: System MUST reserve a lobby slot for 2 minutes after an invite is accepted; if the invitee does not join within the window, the slot is released.
- **FR-016**: System MUST treat friends/notification service failures as retryable, return a clear error, and allow the inviter to retry without duplicating invites.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: Feature MUST preserve frontend/backend boundaries and identify affected paths.
- **CR-002 (Data Boundaries)**: Feature MUST declare data ownership split between SQLite (identity/social/leaderboards) and Neo4j (NHL graph + validation logic).
- **CR-003 (Security)**: Feature MUST define authentication requirements, RBAC role access (`admin`, `registered_user`, `guest_user`), and secret handling.
- **CR-004 (Real-Time Integrity)**: Multiplayer behavior MUST define server-authoritative join behavior and deterministic handling of invite acceptance, capacity, and connection failures.
- **CR-005 (Testing and CI)**: Feature MUST define required automated tests (integration and contract when interfaces change) and CI merge criteria.
- **CR-006 (Traceability)**: Feature MUST map user stories to `UCs/UC-19.md`, `SCs/SC-19.md`, and acceptance tests in `ATs/AT-19.md`.
- **CR-007 (Documentation)**: Feature MUST identify updates for file headers, function-level docs, and Storybook for changed frontend components.

### Key Entities *(include if feature involves data)*

- **LobbyInvite**: Invitation for a specific friend to join a lobby, including status, expiration, and delivery outcomes.
- **InviteDelivery**: Notification delivery attempts and outcomes for an invite.
- **FriendPresence**: Friend online/offline status used to inform invite flow behavior.

### Terminology

- **Invite permission**: Entitlement granted only to the lobby host or a lobby member explicitly granted invite rights.
- **Queued invite**: An invite for an offline friend that is stored for deferred delivery until next login or invite expiration.
- **Reservation window**: The 2-minute period starting when the invite is accepted and ending when the invitee joins or the reservation expires.

### Assumptions

- Invite permissions are granted to the lobby host and any member explicitly granted invite rights.
- Invites expire after 24 hours if not accepted.
- Offline invites are queued for next login for up to the invite expiration period.
- Notification channels include in-app and push when available.
- Late-join is denied by default unless the lobby policy explicitly allows it.

### Dependencies

- Friends service for friend list and presence.
- Lobby service for capacity and participant management.
- Notification service for invite delivery.
- Realtime service for connection and state sync.
- Identity/authentication service for permission checks.
- Dependency failures MUST return a retryable error within 5 seconds and allow invite retry without duplicate creation.

### Requirement Traceability

| Requirement Group | UC/SC Mapping | Acceptance Test Mapping |
|-------------------|---------------|--------------------------|
| User Story 1 + FR-001..FR-004a (invite flow, permission entry, friend selection, delivery/queue behavior) | `UCs/UC-19.md` main flow steps 1-7, `SCs/SC-19.md` main narrative + Alternative 3a | `ATs/AT-19.md` AT-19-01, AT-19-02 |
| FR-005..FR-006 (duplicate prevention and delivery retry) | `UCs/UC-19.md` Extensions 4a and 6a, `SCs/SC-19.md` Alternative 4a and 6a | `ATs/AT-19.md` AT-19-03, AT-19-04 |
| FR-007..FR-008 (capacity and late-join policy validation) | `UCs/UC-19.md` Extensions 9a and 9b, `SCs/SC-19.md` Alternative 9a and 9b | `ATs/AT-19.md` AT-19-05, AT-19-06 |
| FR-009..FR-011a (realtime join gating, no ghost participants, retry window) | `UCs/UC-19.md` Main step 10 and Extension 10a, `SCs/SC-19.md` main narrative + Alternative 10a | `ATs/AT-19.md` AT-19-01, AT-19-07 |
| FR-012..FR-016 + CR-001..CR-007 (invite lifecycle, authorization, channels, reservation, dependency failure behavior, constitution constraints) | `UCs/UC-19.md` preconditions/failed-end conditions and scenario constraints, `SCs/SC-19.md` full scenario set | `ATs/AT-19.md` AT-19-01 through AT-19-07 |
| SC-001..SC-004 (latency, duplicate suppression, unauthorized rejection outcomes) | `SCs/SC-19.md` measurable scenario outcomes | `ATs/AT-19.md` AT-19-01 through AT-19-07 |

### Out of Scope

- Inviting non-friends or external contacts.
- Email-based invitations.
- Cross-lobby invite forwarding.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 95% of invite notifications are delivered (or queued for offline friends) within 5 seconds.
- **SC-002**: 95% of invite acceptances result in lobby join or a clear rejection within 5 seconds.
- **SC-003**: 0 duplicate invites are created for the same friend within a single lobby session.
- **SC-004**: 100% of unauthorized invite attempts are rejected with an explanatory error.

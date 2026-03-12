# Feature Specification: Invite Friends to Spectate

**Feature Branch**: `020-invite-spectate`  
**Created**: 2026-03-11  
**Status**: Draft  
**Input**: User description: "Each feature should come from a single user story. Each feature should have its own Git branch, following the naming convention as follows: `XXX-description-of-branch`, where XXX is the use case number. For each use case provided in the folders, please create the specification from the Use Case (in `UCs`) and the acceptance tests (in `ATs`). Please do this for UC-20."

## Clarifications

### Session 2026-03-11

- Q: What spectator capacity limit should apply? → A: Cap at 10 spectators per match.
- Q: Should offline invites be queued? → A: Queue offline invites until expiry.
- Q: What can spectators see beyond match state? → A: Match state only; no validation details or private chat.


## User Scenarios & Testing *(mandatory)*

### User Story 1 - Invite Friends to Spectate (Priority: P1)

As a player in an active match, I want to invite friends to spectate so they can watch the game in real time without affecting gameplay.

**Why this priority**: Spectator invitations enable social engagement and learning during matches.

**Independent Test**: Can be fully tested by inviting spectators, handling offline friends, delivery failures, spectator capacity limits, match-end before join, realtime failures, and blocked spectator input.

**Acceptance Scenarios**:

1. **Given** an active match and spectator mode enabled, **When** a player sends a spectate invite to an online friend, **Then** the friend joins as a spectator and sees the live match state with input disabled.
2. **Given** a friend is offline, **When** the player sends a spectate invite, **Then** the system queues the invite until expiry and delivers it on next login.
3. **Given** notification delivery fails, **When** the player sends a spectate invite, **Then** the system reports the failure and allows retry without affecting match state.
4. **Given** spectator capacity is reached, **When** the friend accepts the invite, **Then** the system rejects the join and informs the friend.
5. **Given** the match ends before the friend accepts, **When** the friend accepts, **Then** the system rejects the join and shows match results if available.
6. **Given** realtime connection fails, **When** the friend accepts the invite, **Then** the friend is not added and may retry without altering match state.
7. **Given** a spectator attempts gameplay interaction, **When** input is submitted, **Then** the system blocks the input and shows a spectator-mode disabled message.

---

### Edge Cases

- Invite sent to a friend already spectating; system prevents duplicate invite.
- Spectator invite expires before acceptance; system returns expiration message.
- Spectator capacity changes between invite and acceptance; system enforces capacity at acceptance.
- Notification service outage persists; system allows retries without duplicating invites.
- Spectator tries to join after match ended; system denies and shows results if available.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow active match participants with spectate-invite permission to open the invite flow.
- **FR-002**: System MUST display the players friends list with online/offline status.
- **FR-003**: System MUST allow selecting one or more friends and confirming the spectate invite.
- **FR-004**: System MUST send spectate invitation notifications to selected friends and record delivery status.
- **FR-005**: System MUST prevent duplicate invites for friends already spectating or already invited.
- **FR-006**: System MUST support invite retries after delivery failure without creating duplicate invites.
- **FR-007**: System MUST validate spectator capacity on invite acceptance and reject join when capacity is reached.
- **FR-008**: System MUST validate match state on invite acceptance and reject if the match has ended.
- **FR-009**: System MUST connect invited spectators to the realtime server before assigning spectator role.
- **FR-010**: System MUST synchronize full match state to spectators (chain, turn, timer, participants) upon successful join.
- **FR-011**: System MUST block spectator gameplay inputs and show a spectator-mode disabled message.
- **FR-012**: System MUST keep match state consistent and avoid partial/ghost spectators on realtime connection failure.
- **FR-013**: System MUST allow invited spectators to retry joining if realtime connection fails.
- **FR-014**: System MUST expire spectate invites after 24 hours and inform the friend if expired.
- **FR-015**: System MUST restrict spectate invite creation to users with `spectate_invite` permission and return an error for unauthorized attempts.
- **FR-016**: System MUST enforce a spectator capacity limit of 10 concurrent spectators per match.
- **FR-017**: Offline spectate invites MUST be queued until invite expiration and delivered on next login.
- **FR-018**: Spectators MUST see match state only and MUST NOT access validation details or private chat.
- **FR-019**: System MUST attempt invite delivery via in-app notification and push notification when available.
- **FR-020**: System MUST allow spectate invites only when spectator mode is enabled for the match.
- **FR-021**: System MUST record invite delivery, queue, and join-failure telemetry for operational visibility.


### Non-Functional Requirements

- **NFR-001**: The system MUST emit operational metrics for invite delivery success rate, offline-queue depth, and join-failure counts.
- **NFR-002**: Invite lifecycle logging MUST avoid sensitive content (no private chat, no validation details).
- **NFR-003**: Invite delivery and acceptance latency targets MUST align with SC-001 and SC-002 thresholds.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: Feature MUST preserve frontend/backend boundaries and identify affected paths.
- **CR-002 (Data Boundaries)**: Feature MUST declare data ownership split between SQLite (identity/social/leaderboards) and Neo4j (NHL graph + validation logic).
- **CR-003 (Security)**: Feature MUST define authentication requirements, RBAC role access (`admin`, `registered_user`, `guest_user`), and secret handling.
- **CR-004 (Real-Time Integrity)**: Multiplayer behavior MUST define server-authoritative spectator join behavior and deterministic handling of connection failures and match-end cases.
- **CR-005 (Testing and CI)**: Feature MUST define required automated tests (integration and contract when interfaces change) and CI merge criteria.
- **CR-006 (Traceability)**: Feature MUST map user stories to `UCs/UC-20.md`, `SCs/SC-20.md`, and acceptance tests in `ATs/AT-20.md`.
- **CR-007 (Documentation)**: Feature MUST identify updates for file headers, function-level docs, and Storybook for changed frontend components.

### Key Entities *(include if feature involves data)*

- **SpectateInvite**: Invitation for a friend to join a match as a spectator, with status and expiration.
- **SpectatorSession**: Spectators realtime session and assigned spectator role.
- **SpectatorPresence**: Online/offline status used to inform invite flow behavior.


### Terminology

- **Delivery status**: `delivered`, `queued`, or `failed` for invite notifications.
- **Realtime connection**: A successfully established spectator connection to the realtime server before role assignment.

### Assumptions

- Spectator mode is enabled for the match.
- Invites expire after 24 hours if not accepted.
- Offline invites are queued for next login for up to the invite expiration period.
- Notification channels include in-app and push when available.
- Spectator capacity limits may apply and are enforced at acceptance.

### Dependencies

- Friends service for friend list and presence.
- Match service for match state and capacity rules.
- Notification service for invite delivery.
- Realtime service for spectator connection and state sync.
- Identity/authentication service for permission checks.


### Requirement Traceability

| Requirement | UC/SC/AT Mapping |
|-------------|------------------|
| FR-001..FR-021 | `UCs/UC-20.md`, `SCs/SC-20.md`, `ATs/AT-20.md` |
| SC-001..SC-004 | `SCs/SC-20.md`, `ATs/AT-20.md` |

### Out of Scope

- Inviting non-friends or external contacts.
- Email-based invitations.
- Spectator chat or moderation features.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 95% of spectate invitations are delivered (or queued for offline friends) within 5 seconds.
- **SC-002**: 95% of invite acceptances resolve with join or clear rejection within 5 seconds.
- **SC-003**: 0 duplicate invites are created for the same friend in a single match session.
- **SC-004**: 100% of unauthorized spectate invites are rejected with an explanatory error.

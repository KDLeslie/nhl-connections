# Feature Specification: Maintain a Friends List

**Feature Branch**: `021-friends-list`
**Created**: 2026-03-12
**Status**: Draft
**Input**: User description: "Each feature should come from a single user story. Each feature should have its own Git branch, following the naming convention as follows: `XXX-description-of-branch`, where XXX is the use case number. For each use case provided in the folders, please create the specification from the Use Case (in `UCs`) and the acceptance tests (in `ATs`). Please do this for UC-21."

## Clarifications

### Session 2026-03-12

- Q: Should guest users be able to send/receive friend requests? -> A: Only registered users can send/receive friend requests.
- Q: What maximum friends list size should be enforced? -> A: 500 friends max.
- Q: What is the friend request expiration window? -> A: 7 days.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Maintain Friends List (Priority: P1)

As an authenticated player, I want to view, add, and remove friends so I can quickly connect for matches, lobbies, and spectating.

**Why this priority**: Social connections are a core engagement driver and a prerequisite for invite-based flows.

**Independent Test**: Can be fully tested by viewing the list, sending/accepting/declining/expiring requests, handling duplicate/add-self errors, and removing friends.

**Acceptance Scenarios**:

1. **Given** an authenticated player with existing friends, **When** they open the Friends section, **Then** the system shows the friends list with username and online/offline status (and activity indicator when available).
2. **Given** a valid, non-friend username, **When** the player sends a friend request and the recipient accepts, **Then** both players appear in each other's friends lists and the lists synchronize to both clients.
3. **Given** a non-existent username, **When** the player attempts to add the user, **Then** the system shows "User not found" and creates no request.
4. **Given** a user who is already a friend, **When** the player attempts to add them again, **Then** the system shows "Already friends" and creates no duplicate.
5. **Given** a pending friend request, **When** the recipient declines, **Then** the requester is notified and no friendship is created.
6. **Given** a pending friend request that expires, **When** the expiration time passes, **Then** the request is marked expired and the requester may resend.
7. **Given** the friends service is unavailable, **When** the player opens the Friends section, **Then** the system shows "Friends list unavailable" and no partial data is displayed.
8. **Given** two users are friends, **When** one removes the other and confirms, **Then** the friendship is removed from both lists and clients synchronize.

---

### Edge Cases

- Player attempts to add themselves; system rejects the request with a clear error.
- Duplicate friend request submitted while a pending request already exists; system prevents duplicates.
- Request acceptance occurs while requester's client is offline; sync occurs on next login.
- Removal attempted when friendship no longer exists; system returns "Not friends" and no changes occur.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST require authentication to access friends list features.
- **FR-002**: System MUST display the current friends list with username and online/offline status; activity indicator (e.g., "In Match") is shown when available and may lag by up to 60 seconds.
- **FR-003**: System MUST allow players to search for users by username when adding friends.
- **FR-004**: System MUST validate that a target user exists before creating a friend request.
- **FR-005**: System MUST prevent adding oneself as a friend and return a clear error.
- **FR-006**: System MUST prevent duplicate friendships and duplicate pending requests.
- **FR-007**: System MUST send a friend request notification to the target user.
- **FR-008**: System MUST allow the target user to accept or decline the request.
- **FR-009**: System MUST add both users to each other's friends lists upon acceptance.
- **FR-010**: System MUST synchronize updated friends lists to both users' clients.
- **FR-011**: System MUST mark expired requests and allow the requester to resend.
- **FR-012**: System MUST allow a player to remove an existing friend with confirmation.
- **FR-013**: System MUST remove friendships from both users' lists on removal.
- **FR-014**: System MUST avoid partial or inconsistent state on failures; either both users are friends or neither is, and pending requests are not left in an indeterminate state.
- **FR-015**: System MUST show user-facing error messages for add/remove failures.
- **FR-016**: Only `registered_user` accounts may send or receive friend requests; `guest_user` accounts cannot.
- **FR-017**: System MUST enforce a maximum friends list size of 500 per user.
- **FR-018**: System MUST expire pending friend requests after 7 days.
- **FR-019**: System MUST enforce the default friend-request privacy policy of allowing inbound friend requests from `registered_user` accounts; custom privacy overrides are out of scope for this feature.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: Feature MUST preserve frontend/backend boundaries and
  identify affected paths.
- **CR-002 (Data Boundaries)**: Feature MUST declare data ownership split between
  SQLite (identity/social/leaderboards) and Neo4j (NHL graph + validation logic).
- **CR-003 (Security)**: Feature MUST define authentication requirements, RBAC role
  access (`admin`, `registered_user`, `guest_user`), and secret handling.
- **CR-004 (Real-Time Integrity)**: Multiplayer behavior MUST define server-authoritative
  turn/timer/validation rules plus disconnect/resync handling.
- **CR-005 (Testing and CI)**: Feature MUST define required automated tests
  (integration and contract when interfaces change) and CI merge criteria.
- **CR-006 (Traceability)**: Feature MUST map user stories to `UCs/`, `SCs/`, and
  acceptance tests in `ATs/`.
- **CR-007 (Documentation)**: Feature MUST identify updates for file headers,
  function-level docs, and Storybook for changed frontend components.

### Non-Functional Requirements

- **NFR-001**: Friends list responses MUST include only username, online/offline status, and optional activity; no email, validation history, or private data.
- **NFR-002**: Friend request notifications MUST not expose private profile fields beyond username.

### Key Entities *(include if feature involves data)*

- **FriendRequest**: Pending request with requester, recipient, status, and expiry.
- **Friendship**: Mutual relationship between two players.
- **FriendPresence**: Online/offline status (and optional activity indicator).

### Assumptions

- Presence indicators are advisory and may be up to 60 seconds stale.
- Guest users do not send or receive friend requests.
- Default friend-request privacy is "allow requests from registered users."
- Maximum friends list size is 500 per user.
- Friend request expiration is 7 days.

### Dependencies

- Identity service for user lookup and authentication.
- Friends service for persistence and synchronization.
- Notification service for friend request delivery.
- Realtime server for presence updates (if available).

### Requirement Traceability

| Requirement | UC/SC/AT Mapping |
|-------------|------------------|
| FR-001..FR-019 | `UCs/UC-21.md`, `SCs/SC-21.md`, `ATs/AT-21.md` |
| SC-001..SC-005 | `SCs/SC-21.md`, `ATs/AT-21.md` |

### Out of Scope

- Blocking or muting users.
- Custom friend-request privacy settings beyond the default.
- Importing contacts from external networks.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 95% of friends list views load within 2 seconds.
- **SC-002**: 95% of friend requests are delivered within 5 seconds.
- **SC-003**: 100% of accepted requests appear in both users' lists within 5 seconds.
- **SC-004**: 0 duplicate friendships are created for the same user pair.
- **SC-005**: 100% of failed add/remove operations display a clear error and create no partial state.

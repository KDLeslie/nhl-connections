# Feature Specification: Message Friends and View Chat History

**Feature Branch**: `024-direct-messages`  
**Created**: 2026-03-12  
**Status**: Draft  
**Input**: User description: "Each feature should come from a single user story. Each feature should have its own Git branch, following the naming convention as follows: `XXX-description-of-branch`, where XXX is the use case number. For each use case provided in the folders, please create the specification from the Use Case (in `UCs`) and the acceptance tests (in `ATs`). Please do this for UC-24."

## Clarifications

### Session 2026-03-12

- Q: Should local thread deletion be part of UC-24? → A: Local thread deletion is in scope and removes the thread only from the requesting player's view.
- Q: What retention period should direct-message history use? → A: Retain direct-message history for 12 months after the last accepted message.
- Q: Which relationship state should allow direct messaging? → A: Allow messaging only between confirmed friends.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Send direct messages to friends (Priority: P1)

As an authenticated player, I want to message a friend and view our persistent conversation history so I can coordinate matches and communicate outside active lobbies.

**Why this priority**: This is the complete value of UC-24. Without direct messaging and persistent thread history, the feature does not deliver useful friend-to-friend communication.

**Independent Test**: Can be fully tested by having one authenticated player open a friend thread, load prior messages, send a valid new message, observe delivery behavior for online and offline recipients, and verify that restricted or failed sends do not create new chat entries.

**Acceptance Scenarios**:

1. **Given** two authenticated players are confirmed friends, **When** one player opens the friend's direct-message thread, **Then** the system loads the stored conversation in server-authoritative chronological order.
2. **Given** a player enters a valid message in a friend thread, **When** they send it, **Then** the system stores the message with sender, recipient, and timestamp and immediately shows it in the sender's thread.
3. **Given** the recipient is online, **When** a valid direct message is sent, **Then** the recipient receives the message in real time and the thread remains in correct order for both players.
4. **Given** the recipient is offline, **When** a valid direct message is sent, **Then** the system stores the message, marks it pending delivery, and makes it available to the recipient on next login or reconnect without duplicate delivery.
5. **Given** a player submits an empty message, a message over the allowed length, or a message containing control characters or invisible formatting characters outside standard spaces and line breaks, **When** validation runs, **Then** the system rejects the send, shows a validation error, and leaves the thread unchanged.
6. **Given** moderation rules are enabled and a message violates policy, **When** the player sends it, **Then** the system blocks the message, shows a policy warning, records the moderation event, and does not store the message.
7. **Given** chat history retrieval fails, **When** the player opens the thread, **Then** the system shows `Chat history unavailable`, offers retry, and still allows sending a new message if the send path remains operational.
8. **Given** a storage failure occurs while sending a valid direct message, **When** the system cannot persist the message, **Then** the system shows `Message not sent`, creates no partial entry, and allows the player to retry.
9. **Given** a player attempts to message someone who is not an eligible friend, **When** they open or send in a direct-message thread, **Then** the system blocks messaging, shows `Direct messages are available only with confirmed friends.` or a semantically equivalent message, and does not create a new thread.
10. **Given** local conversation deletion is available, **When** a player deletes a direct-message thread from their own view, **Then** the thread is removed from that player's interface only and the other participant's thread and server record remain intact under retention policy.

### Edge Cases

- A player with a valid friend relationship opens a thread while older history is unavailable but new sends are still permitted.
- A recipient who was offline for several messages receives the thread in the same authoritative order once they reconnect.
- Repeated send attempts caused by retry after a storage or connectivity issue do not create duplicate stored messages.
- A player cannot create or continue a direct-message thread with a non-friend, even if they know the other player's profile.
- Local conversation deletion removes only the caller's thread view and does not delete the recipient's view or the server-retained record.
- A locally deleted thread becomes visible to the requester again only if the requester explicitly opens that eligible friend thread later or a new accepted message arrives in that conversation.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow authenticated players to open a direct-message thread only with players who are currently eligible friends.
- **FR-002**: System MUST load stored direct-message history in server-authoritative chronological order when a player opens an eligible thread.
- **FR-003**: System MUST validate direct-message content for non-empty text, printable characters, and a maximum length of 500 characters before storing it.
- **FR-003a**: For UC-24, supported message content is limited to letters, numbers, punctuation, symbols, spaces, and line breaks that remain visible to recipients; control characters and invisible formatting characters MUST be rejected.
- **FR-004**: System MUST reject invalid direct messages with a clear validation error and MUST NOT create or update any chat entry for the rejected send.
- **FR-005**: System MUST apply moderation rules when enabled and block messages that violate policy.
- **FR-006**: System MUST store each accepted direct message with sender identity, recipient identity, timestamp, and conversation association.
- **FR-007**: System MUST immediately show an accepted message in the sender's thread in correct chronological position.
- **FR-008**: System MUST deliver accepted messages to online recipients in real time and update their conversation thread in correct order.
- **FR-009**: System MUST store accepted messages for offline recipients, mark them pending delivery, and present them when the recipient next logs in or reconnects.
- **FR-010**: System MUST prevent duplicate stored or displayed messages when a send is retried after connectivity or storage recovery.
- **FR-011**: If chat history retrieval fails, the system MUST show `Chat history unavailable`, provide a retry option, and MUST NOT display corrupted or partial history.
- **FR-012**: If history retrieval fails but new message storage remains available, the system MUST still allow the player to send a new message in the thread.
- **FR-013**: If message storage fails, the system MUST show `Message not sent`, create no partial chat entry, and allow the player to retry safely.
- **FR-014**: System MUST block messaging attempts to non-friends or otherwise ineligible recipients and show `Direct messages are available only with confirmed friends.` or a semantically equivalent restriction message.
- **FR-015**: System MUST NOT create a new direct-message thread when a blocked non-friend messaging attempt occurs.
- **FR-016**: System MUST persist direct-message history for both participants for 12 months after the last accepted message unless either participant's account is deleted or a documented moderation or legal-safety enforcement decision requires earlier removal.
- **FR-017**: System MUST allow a player to delete a direct-message thread from their own view only and MUST preserve the server-retained record and the other participant's view.
- **FR-017a**: After local thread deletion, the deleted thread MUST remain hidden from the requesting player until that player explicitly opens the eligible friend thread again or a new accepted message arrives in that conversation.
- **FR-018**: System MUST allow authenticated players to retrieve their direct-message history consistently across sessions on any supported client after they sign in again.
- **FR-019**: System MUST record moderation-block events for review without storing blocked message content as part of the conversation history.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: Feature MUST preserve frontend/backend boundaries and identify affected paths for friends UI, direct-message UI, messaging services, and delivery state handling.
- **CR-002 (Data Boundaries)**: Feature MUST declare data ownership split between SQLite (identity, friends, chat thread metadata, and direct-message history) and Neo4j (NHL graph + validation logic, unchanged by this feature).
- **CR-003 (Security)**: Feature MUST require authentication for both thread access and message sending, define role access (`admin`, `registered_user`, `guest_user`), and enforce that guest users cannot use persistent direct messaging.
- **CR-004 (Real-Time Integrity)**: Direct-message ordering and offline-delivery state MUST be server-authoritative, and reconnect delivery behavior MUST be deterministic.
- **CR-005 (Testing and CI)**: Feature MUST define automated integration tests for the direct-message user story, contract tests for changed messaging interfaces, and CI merge criteria aligned to `ATs/AT-24.md`.
- **CR-006 (Traceability)**: Feature MUST map this user story to `UCs/UC-24.md`, `SCs/SC-24.md`, and `ATs/AT-24.md`.
- **CR-007 (Documentation)**: Feature MUST identify updates for file headers, function-level documentation, and Storybook for changed friends and messaging frontend components.

### Key Entities *(include if feature involves data)*

- **Direct Message Thread**: A persistent conversation between two eligible players, containing ordered messages and participant-specific visibility state.
- **Direct Message**: A single stored chat entry with sender, recipient, content, timestamp, delivery state, and moderation outcome.
- **Message Delivery State**: The status of an accepted message such as delivered immediately or pending for an offline recipient.
- **Messaging Permission State**: The rules that determine whether a player may open or send within a thread, including friend eligibility and local visibility state.

## Assumptions

- Persistent direct messaging is available only to authenticated `registered_user` players; `guest_user` accounts cannot create or access persistent direct-message history.
- Messaging eligibility is limited to confirmed friends for this feature; broader privacy controls such as blocking, reporting, and pending-friend messaging are out of scope.
- Attachments, reactions, emojis, and message editing are out of scope for this feature.
- Local thread deletion is included in scope, but it affects only the requesting player's view.
- If a locally deleted thread is reopened later by the requester, the system reloads the retained conversation history that still falls within the retention policy window.
- Server-readable message content is permitted so moderation rules can be applied.
- Cross-device access is supported through server-stored conversation history after sign-in.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 95% of eligible direct-message threads load their most recent conversation history within 2 seconds.
- **SC-002**: 95% of valid direct messages are stored and shown in the sender's thread within 1 second.
- **SC-003**: 95% of valid direct messages sent to online recipients appear in the recipient's thread within 2 seconds.
- **SC-004**: 100% of invalid, moderated, blocked-recipient, and failed-storage send attempts create no new stored conversation entry.
- **SC-005**: 100% of accepted messages sent to offline recipients are available in the recipient's thread on next login or reconnect without duplicate entries.

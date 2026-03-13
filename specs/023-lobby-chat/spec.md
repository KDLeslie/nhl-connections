# Feature Specification: Communicate with Players in Lobby

**Feature Branch**: `023-lobby-chat`  
**Created**: 2026-03-12  
**Status**: Draft  
**Input**: User description: "Each feature should come from a single user story. Each feature should have its own Git branch, following the naming convention as follows: `XXX-description-of-branch`, where XXX is the use case number. For each use case provided in the folders, please create the specification from the Use Case (in `UCs`) and the acceptance tests (in `ATs`). Please do this for UC-23."

## Clarifications

### Session 2026-03-12

- Q: What should the lobby chat retention scope be? → A: Keep only recent messages during the lobby session; clear when the lobby ends.
- Q: What should happen to lobby chat when the match starts? → A: Lobby chat locks at match start with a clear locked-state message.
- Q: What should happen if the moderation service is unavailable? → A: Block messages and show a temporary-unavailable warning.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Lobby participants exchange real-time messages (Priority: P1)

As a lobby participant, I want to send and receive real-time chat messages in the lobby so I can coordinate, socialize, and prepare for the match.

**Why this priority**: This is the core value of UC-23 and directly supports player coordination before match start.

**Independent Test**: Can be fully tested by having two lobby participants send messages, verifying ordering, validation, moderation, and rate-limit behavior without requiring other features.

**Acceptance Scenarios**:

1. **Given** a player is in a lobby with chat enabled, **When** they send a valid message, **Then** the message is delivered to all lobby participants in correct order with sender identity and timestamp.
2. **Given** a player sends an empty message, a message longer than 500 characters, or a message containing unsupported control characters, **When** the system validates it, **Then** the message is rejected with the exact validation category shown and is not broadcast.
3. **Given** moderation rules are enabled and a message violates policy, **When** the player sends it, **Then** the message is blocked, the warning `Message blocked by chat policy.` is shown, and the message is not broadcast.
4. **Given** a player sends more than 5 messages within 10 seconds, **When** the rate limit is exceeded, **Then** a 15-second cooldown starts, the message `Slow down. Try again in {seconds}s.` is shown, and messages during cooldown are not delivered.
5. **Given** a player loses realtime connectivity during send, **When** the send fails, **Then** the system shows `Not connected. Message will send when you reconnect.`, queues the unsent message once, and sends it automatically after reconnect.
6. **Given** a new participant joins after messages were sent, **When** they enter the lobby, **Then** up to the 50 most recent messages from the active lobby session are loaded in server order.
7. **Given** the lobby transitions to match start, **When** chat permissions change, **Then** the system locks lobby chat, keeps prior lobby messages visible in read-only mode, and shows `Lobby chat is locked for this match.`.
8. **Given** a lobby contains only one participant, **When** that participant sends a valid message, **Then** the sender sees the delivered message in their own chat stream with server timestamp and identity.
9. **Given** chat history cannot be loaded for a late joiner, **When** the history request fails, **Then** the system shows `Recent lobby chat is unavailable right now.` and continues live chat without backfilling missed messages.

---

### Edge Cases

- A single participant still sees their own accepted messages in the chat stream.
- Duplicate send attempts caused by retries, reconnect resends, or rapid retransmission of the same queued message are collapsed so that at most one delivered message appears in the lobby stream.
- Muted players may read existing lobby chat but cannot send messages until the mute is lifted; banned players cannot send messages or load lobby chat history.
- Rate limits are enforced independently per participant and one participant's cooldown MUST NOT block another participant from sending allowed messages.
- If recent history load fails, live chat continues without restoring older session messages until the participant leaves and rejoins.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow lobby participants to send messages when lobby chat is enabled.
- **FR-001a**: When lobby chat is disabled for a lobby, the system MUST hide the send action and show `Lobby chat is unavailable in this lobby.`.
- **FR-002**: System MUST deliver each accepted message to all current lobby participants in server-authoritative chronological order.
- **FR-003**: System MUST validate messages for non-empty content, reject unsupported control characters, and enforce a maximum length of 500 characters.
- **FR-004**: System MUST reject invalid messages with a distinct validation error category and MUST NOT broadcast them.
- **FR-004a**: Validation failures MUST use one of these exact error messages: `Message cannot be empty.`, `Message is too long. Maximum 500 characters.`, or `Message contains unsupported characters.`.
- **FR-005**: System MUST apply moderation rules when enabled and block policy-violating messages with a warning.
- **FR-005a**: When the moderation service is unavailable, the system MUST block outgoing messages and show a temporary-unavailable warning.
- **FR-005b**: Policy-blocked messages MUST display the exact warning `Message blocked by chat policy.` and moderation-unavailable sends MUST display `Chat moderation is temporarily unavailable.`.
- **FR-005c**: The system MUST record moderation-block and moderation-unavailable events for moderation review and operational diagnostics without storing blocked message content beyond the active review window.
- **FR-006**: System MUST enforce rate limiting with a visible cooldown message and MUST NOT deliver messages sent during cooldown.
- **FR-006a**: Rate limiting MUST be enforced per participant, with a threshold of 5 messages in 10 seconds followed by a 15-second cooldown.
- **FR-006b**: During cooldown, the system MUST display `Slow down. Try again in {seconds}s.` and MUST record the rate-limit event for operational diagnostics.
- **FR-007**: System MUST associate each delivered message with sender identity and server timestamp visible to participants.
- **FR-008**: System MUST handle realtime connection loss during send by showing `Not connected. Message will send when you reconnect.`, queueing the unsent message once, and sending that queued message automatically after reconnect.
- **FR-008a**: If the queued resend cannot be delivered after reconnect, the system MUST show `Message could not be sent. Try again.` and MUST NOT create duplicate message deliveries.
- **FR-009**: System MUST load up to the 50 most recent messages from the active lobby session for participants who join after messages were sent, subject to lobby chat policy.
- **FR-009a**: System MUST retain only recent messages during the active lobby session and MUST clear chat history when the lobby ends.
- **FR-009b**: If history load fails for an eligible participant, the system MUST show `Recent lobby chat is unavailable right now.` and continue live chat without restoring missed earlier messages.
- **FR-009c**: Muted participants MAY load and read recent chat history, but banned participants MUST NOT load or view lobby chat history.
- **FR-010**: System MUST lock lobby chat at match start, keep prior lobby messages visible in read-only mode, and show `Lobby chat is locked for this match.` to all participants.
- **FR-011**: System MUST prevent muted or banned players from sending messages and provide a blocked-state message.
- **FR-011a**: Muted players MUST see `You are muted and cannot send lobby messages.` while banned players MUST see `You are banned from lobby chat.`.
- **FR-012**: System MUST avoid duplicate message delivery when retries or reconnects occur.
- **FR-012a**: At most one delivered lobby message MAY result from a single player send attempt, including queued resend, reconnect resend, or near-simultaneous client retransmission of the same pending message.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: Feature MUST preserve frontend/backend boundaries and identify affected paths for lobby chat UI, realtime messaging, and lobby session services.
- **CR-002 (Data Boundaries)**: Feature MUST declare data ownership split between SQLite (identity/social/leaderboards) and Neo4j (NHL graph + validation logic). Lobby chat messages are session-domain runtime data.
- **CR-003 (Security)**: Feature MUST define authentication requirements, RBAC role access (`admin`, `registered_user`, `guest_user`), and chat permissions (including mute/ban behavior).
- **CR-004 (Real-Time Integrity)**: Lobby chat ordering MUST be server-authoritative; disconnect/reconnect behavior MUST be deterministic.
- **CR-005 (Testing and CI)**: Feature MUST define required automated tests (integration and contract when interfaces change) and CI merge criteria aligned to AT-23.
- **CR-006 (Traceability)**: Feature MUST map user stories to `UCs/UC-23.md`, `SCs/SC-23.md`, and `ATs/AT-23.md`.
- **CR-007 (Documentation)**: Feature MUST identify updates for file headers, function-level docs, and Storybook for changed lobby chat UI components.

### Requirement Dependencies

- **RD-001**: Message sending depends on lobby chat being enabled for the current lobby; if lobby chat is disabled, only the unavailable state is shown.
- **RD-002**: Message sending depends on moderation service availability whenever moderation is enabled; if moderation is unavailable, sends are blocked per FR-005a.
- **RD-003**: Recent chat history visibility depends on the participant's chat access state: allowed and muted participants may read history, banned participants may not.

### Key Entities *(include if feature involves data)*

- **Lobby Message**: A chat message with content, sender identity, timestamp, and lobby association.
- **Lobby Chat Stream**: Ordered list of lobby messages visible to participants.
- **Chat Policy**: Configuration for moderation, rate limits, retention scope, and lobby-to-match transition behavior.
- **Chat Participation State**: Per-player permissions (allowed, muted, banned) for lobby chat.

## Assumptions

- Both `guest_user` and `registered_user` roles can participate in lobby chat when they are active lobby participants.
- Chat history retention is limited to recent messages for the current lobby session only and is cleared when the lobby ends.
- Moderation is enabled with basic profanity and harassment filtering; exact policy terms are configurable.
- On lobby-to-match transition, lobby chat locks and the UI indicates that chat is locked for the match.
- Supported lobby performance targets apply to all supported lobby sizes up to 8 concurrent participants.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 95% of valid lobby messages are delivered to all participants within 1 second for lobbies of up to 8 concurrent participants, including peak supported lobby size.
- **SC-002**: 99% of delivered messages appear in the same order for all participants.
- **SC-003**: 100% of invalid or policy-violating messages are blocked and not broadcast.
- **SC-004**: 95% of late-joining participants load up to the 50-message recent history window within 2 seconds for lobbies of up to 8 concurrent participants, including peak supported lobby size.
- **SC-005**: 90% of allowed participants in moderated, connected lobbies successfully send and receive a valid lobby message on their first press of **Send**, without retry, reconnect, or cooldown wait, during usability testing.

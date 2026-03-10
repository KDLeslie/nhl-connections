# Feature Specification: Take Turn Naming Valid Teammate

**Feature Branch**: `006-name-valid-teammate`  
**Created**: 2026-03-10  
**Status**: Draft  
**Input**: User description: "Each feature should come from a single user story. Each feature should have its own Git branch, following the naming convention as follows: `XXX-description-of-branch`, where XXX is the use case number. For each use case provided in the folders, please create the specification from the Use Case (in `UCs`) and the acceptance tests (in `ATs`). Please do this for UC-06."

## Clarifications

### Session 2026-03-10

- Q: When teammate validation is unavailable, what should happen to submissions during the player’s turn? ? A: Block submissions and keep player on turn until validation recovers
- Q: What should the system do when a duplicate player is submitted? ? A: Reject and show the earlier occurrence reference; player stays on turn

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Submit A Valid Teammate (Priority: P1)

A player wants to submit a hockey player name on their turn that is a valid teammate of the most recently named player, extending the chain and passing the turn to the next player.

**Why this priority**: This is the core turn action for the multiplayer game; every match depends on this flow working correctly.

**Independent Test**: Can be fully tested by submitting valid and invalid names during a live turn and verifying chain updates, turn advancement, and rejection outcomes without affecting overall match integrity.

**Acceptance Scenarios**:

1. **Given** it is the player’s turn and a most-recent player exists, **When** the player submits a valid teammate name that has not been used in the chain, **Then** the chain is updated once, move metadata is recorded, and the turn advances with the next player’s timer starting.
2. **Given** the player submits an ambiguous name, **When** multiple matching identities are detected, **Then** the system presents disambiguation options and does not advance the turn until a specific identity is selected.
3. **Given** the player submits an invalidly formatted name, **When** the system validates basic input rules, **Then** the submission is rejected with a clear reason, the chain remains unchanged, and the player stays on turn with the timer continuing.
4. **Given** the player submits a non-teammate name, **When** teammate validation fails, **Then** the submission is rejected with a no-link reason, the chain remains unchanged, and the player stays on turn.
5. **Given** the player submits a name already used in the chain, **When** duplicate detection runs, **Then** the submission is rejected with a duplicate reason and the earlier occurrence reference while the player stays on turn.
6. **Given** the teammate dataset is unavailable, **When** a player submits a candidate name, **Then** the system rejects the submission with a validation-unavailable reason and blocks further submissions until validation recovers while the player remains on turn.
7. **Given** a valid submission is accepted and the next player is disconnected, **When** the system attempts to advance the turn, **Then** the system skips disconnected players and advances to the next connected player or pauses the match if none are connected.

### Edge Cases

- Duplicate submissions during the same turn are processed once; subsequent duplicates are rejected as duplicate attempts without changing the chain.
- Disambiguation selection is required before teammate validation proceeds.
- Timer continues during invalid/duplicate/unavailable validation outcomes unless the match is paused due to no connected players.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST highlight the current player’s turn and display the most recently named player.
- **FR-002**: System MUST validate input format (non-empty, 1–60 characters, letters/spaces/hyphen/apostrophe only) before teammate validation.
- **FR-003**: System MUST require disambiguation when a submitted name matches multiple player identities and present selectable identifiers (team, season, position, birth year).
- **FR-004**: System MUST validate teammate relationships against the authoritative teammate dataset before accepting a submission.
- **FR-005**: System MUST reject submissions that are not valid teammates with a no-link reason and keep the chain unchanged.
- **FR-006**: System MUST reject submissions that are duplicates of any earlier chain entry, reference the prior occurrence, and keep the player on turn.
- **FR-007**: System MUST reject submissions when the teammate dataset is unavailable with a validation-unavailable reason, block further submissions until validation recovers, and keep the player on turn.
- **FR-008**: System MUST append a valid player to the chain exactly once and record move metadata (player identity and timestamp).
- **FR-009**: System MUST broadcast updated chain state and next-turn information to all players after a valid submission.
- **FR-010**: System MUST advance the turn to the next connected player and start that player’s timer after a valid submission.
- **FR-011**: System MUST skip disconnected players during turn advancement; if no connected players exist, the match MUST pause.
- **FR-012**: System MUST keep the current player on turn after invalid, duplicate, or unavailable validation outcomes and allow another submission within the active timer.

### Acceptance Criteria Mapping

- **FR-001**: AT-06-01
- **FR-002**: AT-06-03
- **FR-003**: AT-06-02
- **FR-004**: AT-06-01
- **FR-005**: AT-06-04
- **FR-006**: AT-06-05
- **FR-007**: AT-06-06
- **FR-008**: AT-06-01
- **FR-009**: AT-06-01
- **FR-010**: AT-06-01
- **FR-011**: AT-06-07
- **FR-012**: AT-06-03, AT-06-04, AT-06-05, AT-06-06

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: Feature MUST preserve frontend/backend boundaries and identify affected paths for turn submission, validation, and broadcast.
- **CR-002 (Data Boundaries)**: Feature MUST declare data ownership split between SQLite (identity/profile/leaderboards) and Neo4j (NHL graph + validation logic). Turn/chain state and submissions are session-domain runtime data.
- **CR-003 (Security)**: Feature MUST define authentication requirements and RBAC access. `guest_user` and `registered_user` can submit turns; `admin` access follows the same rules for live play. Session credentials MUST be validated for submissions.
- **CR-004 (Real-Time Integrity)**: Multiplayer behavior MUST define server-authoritative validation, chain updates, turn advancement, and disconnect handling for turn transitions.
- **CR-005 (Testing and CI)**: Feature MUST define automated tests for valid submissions, ambiguous names, invalid input, non-teammate, duplicates, validation-unavailable, and disconnect-on-advance outcomes. CI must run required tests and block merge on failures.
- **CR-006 (Traceability)**: Feature MUST map user stories to `UCs/UC-06.md`, `SCs/SC-06.md`, and acceptance tests in `ATs/AT-06.md`.
- **CR-007 (Documentation)**: Feature MUST identify updates for user-facing error copy, turn flow guidance, and Storybook coverage for changed frontend components.

### Key Entities *(include if feature involves data)*

- **TurnSubmission**: A player’s attempt to add a name during their turn, including input text and resolved identity.
- **ChainEntry**: A validated player identity appended to the chain with timestamp and submitting player.
- **DisambiguationCandidate**: A resolved identity option shown when multiple players share the same name.
- **ValidationResult**: Outcome of input and teammate checks (accepted, rejected with reason).

## Assumptions

- Duplicate players are not allowed anywhere in the chain (global duplicate rule).
- The teammate dataset is authoritative for validation.
- Timer continues during invalid/duplicate/unavailable validation outcomes unless the match is paused because no connected players remain.

## Dependencies

- Teammate validation service can query the authoritative dataset.
- Match-state service can append chain entries, broadcast updates, and advance turns.
- Realtime transport can deliver updates to all connected players.

## Out of Scope

- Changes to matchmaking, lobby creation, or ranking rules.
- Changes to timer policy beyond continuing during invalid submissions.
- Spectator mode or late-join policy changes.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At least 95% of valid submissions result in a chain update and visible turn advancement within 2 seconds.
- **SC-002**: At least 99% of invalid submissions show a specific rejection reason within 1 second.
- **SC-003**: Duplicate submissions are rejected 100% of the time without modifying the chain.
- **SC-004**: 100% of accepted moves record player identity and timestamp in the chain history.

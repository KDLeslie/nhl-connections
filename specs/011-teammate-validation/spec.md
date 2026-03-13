# Feature Specification: Immediate Teammate Validation

**Feature Branch**: `011-teammate-validation`  
**Created**: 2026-03-11  
**Status**: Draft  
**Input**: User description: "Each feature should come from a single user story. Each feature should have its own Git branch, following the naming convention as follows: `XXX-description-of-branch`, where XXX is the use case number. For each use case provided in the folders, please create the specification from the Use Case (in `UCs`) and the acceptance tests (in `ATs`). Please do this for UC-11."

## Clarifications

### Session 2026-03-11

- Q: Teammate criteria scope? -> A: Derive qualifying teammate evidence from NHL game-level participation records.
- Q: Evidence stored/displayed? -> A: Persist and display the accepted `team + season + gameType` context derived from that source data.
- Q: Validation latency target & timeout? -> A: 95% within 1s; timeout 2s.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Validate Teammate Submission Instantly (Priority: P1)

A player submits a candidate name and needs an immediate, authoritative valid/invalid result so gameplay is fair, deterministic, and resistant to cheating.

**Why this priority**: Validation happens on every move and directly determines game integrity.

**Independent Test**: Can be fully tested by submitting valid, invalid, ambiguous, unsupported-league, and unavailable-dataset cases and verifying outcomes, state updates, and broadcasts.

**Acceptance Scenarios**:

1. **Given** a valid teammate relationship exists between the candidate and last player, **When** the player submits the candidate, **Then** the system derives qualifying team/season/game-type evidence from NHL game records, commits the move, and broadcasts the updated chain exactly once.
2. **Given** no valid teammate relationship exists, **When** the player submits the candidate, **Then** the system rejects the submission with a clear reason and leaves the chain unchanged.
3. **Given** multiple player identities match the submitted name, **When** the player submits, **Then** the system returns a disambiguation list and defers validation until a specific identity is chosen.
4. **Given** the teammate dataset is unavailable or times out, **When** the player submits, **Then** the system rejects with “Validation unavailable,” logs the event, and leaves chain state unchanged.
5. **Given** a candidate is valid only in an unsupported league, **When** the player submits, **Then** the system rejects with an unsupported-league reason.
6. **Given** rapid repeated submissions occur, **When** rate limits trigger, **Then** the system blocks or cools down submissions and logs suspicious activity without corrupting chain state.
7. **Given** duplicate timeout or validation race conditions occur, **When** validation completes, **Then** the result is applied deterministically and exactly once.
8. **Given** an invalid submission, **When** the system rejects it, **Then** no chain metadata or broadcast is produced.

### Edge Cases

- Input normalization changes name matching (case/diacritics); system still resolves to the same identity.
- Validation result arrives after a client-side timer shows expiry; server authority wins.
- Dataset query returns stale or partial results; system rejects with “validation unavailable.”

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST normalize submitted names (trim, case fold, remove diacritics if applicable) before identity resolution.
- **FR-002**: System MUST resolve submitted names to a unique player identity or return a disambiguation list when multiple matches exist.
- **FR-003**: System MUST enforce rule constraints (no duplicates, not same as last player, not banned) before teammate validation.
- **FR-004**: System MUST validate teammate relationship using authoritative NHL game-level participation data and derive an accepted `team + season + gameType` evidence context from that source data.
- **FR-005**: System MUST return a definitive valid/invalid result and, if valid, commit the move and broadcast the updated chain exactly once.
- **FR-006**: System MUST reject submissions when the dataset is unavailable or query times out and return a “validation unavailable” reason without modifying chain state.
- **FR-007**: System MUST reject submissions that are valid only in unsupported leagues with a clear “unsupported league” reason.
- **FR-008**: System MUST rate-limit repeated submissions and log suspicious activity for integrity monitoring.
- **FR-008a**: Rate limiting MUST apply per participant per match after more than 5 submissions within 10 seconds and MUST enforce a 15-second cooldown that returns `retryAfterSeconds`.
- **FR-009**: System MUST keep validation deterministic and idempotent by deriving an idempotency key from `matchId + turnId + normalizedPlayerId`; repeated submissions that resolve to the same key within the same authoritative turn state MUST return the original validation outcome and MUST NOT create additional commits or broadcasts.
- **FR-010**: System MUST record teammate-evidence metadata (`team + season + gameType`) per valid move and expose it on demand via tooltip.
- **FR-011**: System MUST meet a validation latency target of 95% within 1 second and enforce a 2-second validation timeout with a `validation unavailable` response on timeout.

### Acceptance Criteria Mapping

- **FR-001**: AT-11-01
- **FR-002**: AT-11-03
- **FR-003**: AT-11-01, AT-11-02
- **FR-004**: AT-11-01, AT-11-05
- **FR-005**: AT-11-01
- **FR-006**: AT-11-04
- **FR-007**: AT-11-05
- **FR-008**: AT-11-06
- **FR-008a**: AT-11-06
- **FR-009**: AT-11-07
- **FR-010**: AT-11-01
- **FR-011**: AT-11-04

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: Feature MUST preserve frontend/backend boundaries and identify affected paths for validation UI, backend validation service, and realtime updates.
- **CR-002 (Data Boundaries)**: Feature MUST declare data ownership split between SQLite (identity/social/leaderboards) and Neo4j (NHL graph + validation logic). Validation evidence is derived from Neo4j-backed data.
- **CR-003 (Security)**: Feature MUST define authentication requirements and RBAC role access (`admin`, `registered_user`, `guest_user`) for validation actions and result visibility.
- **CR-004 (Real-Time Integrity)**: Multiplayer behavior MUST define server-authoritative validation, deterministic resolution, and resync handling.
- **CR-005 (Testing and CI)**: Feature MUST define automated tests for valid/invalid validation, disambiguation, dataset unavailability, unsupported leagues, and rate limits; CI must block merge on failures.
- **CR-006 (Traceability)**: Feature MUST map user stories to `UCs/UC-11.md`, `SCs/SC-11.md`, and acceptance tests in `ATs/AT-11.md`.
- **CR-007 (Documentation)**: Feature MUST identify updates for validation messaging and Storybook coverage for any updated UI components.

### Key Entities *(include if feature involves data)*

- **ValidationRequest**: Submitted name, normalized name, match context, and requester identity.
- **ValidationResult**: Accepted, ambiguous, rejected, or unavailable outcome for a shared move submission.
- **TeammateEvidence**: Persisted `team + season + gameType` context derived from NHL game-level validation source data.

## Assumptions

- Authoritative NHL game-participation source data is accessible or cached for validation queries.
- Disambiguation UI exists or will be provided by UC-06 flows.
- This feature defines validation semantics for the shared public submission flow and does not introduce a second independent move-submission endpoint.

## Dependencies

- Teammate data service/Neo4j query layer backed by NHL game-level source records.
- Match state service for commit + broadcast.
- Realtime server for validation outcomes.

## Out of Scope

- Changing teammate dataset ingestion rules.
- Adding new leagues or data sources beyond existing dataset scope.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 95% of validation requests return a definitive result within 1 second.
- **SC-002**: 100% of invalid submissions leave chain state unchanged in test runs.
- **SC-003**: 0 duplicate commits occur from identical submissions under race conditions in test runs.
- **SC-004**: 95% of disambiguation requests return within 2 seconds.

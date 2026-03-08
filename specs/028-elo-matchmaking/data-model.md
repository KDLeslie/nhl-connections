# Data Model: Match Players Using ELO (UC-28)

## Entity: RankedMatchmakingRequest

- **Description**: The canonical ranked queue request for one player seeking an ELO-based multiplayer match.
- **Fields**:
  - `requestId` (string, unique)
  - `playerId` (string, unique per active request)
  - `playerRole` (enum: `registered_user`)
  - `queueMode` (enum: `ranked_head_to_head`)
  - `ratingStatus` (enum: `established`, `provisional`, `unrated`)
  - `ratingValue` (number, nullable)
  - `searchState` (enum: `queued`, `searching_initial_band`, `searching_expanded_band`, `reserved_for_assignment`, `matched`, `timed_out`, `requeued_after_creation_failure`, `closed`)
  - `waitProgressSeconds` (number)
  - `enteredQueueAt` (timestamp)
  - `lastStateChangedAt` (timestamp)
  - `timeoutAt` (timestamp)
- **Validation Rules**:
  - A player may have at most one active `RankedMatchmakingRequest`.
  - `playerRole` must be `registered_user`; guest users are ineligible for this ranked queue.
  - `ratingValue` is required only when `ratingStatus=established`.
  - `searchState=requeued_after_creation_failure` requires `waitProgressSeconds` to be at least the player's wait progress at the moment of failure and requires the same `timeoutAt` carried by that request before the failure occurred.
  - If a player re-enters ranked matchmaking after `timed_out` or `closed`, the new attempt must create a new `requestId`, restart at the initial band, and use a new timeout window.
  - `timed_out`, `matched`, and `closed` are terminal request states.

## Entity: MatchmakingSearchPolicy

- **Description**: The active rules used to evaluate eligibility and expansion for one ranked queue request.
- **Fields**:
  - `policyId` (string, unique)
  - `requestId` (foreign key to `RankedMatchmakingRequest`)
  - `initialBandProfile` (string)
  - `activeBandLevel` (number)
  - `activeBandDescription` (string)
  - `connectionConstraintProfile` (string)
  - `expansionEligible` (boolean)
  - `lastExpandedAt` (timestamp, nullable)
  - `provisionalPolicyApplied` (boolean)
  - `preferProvisionalOpponents` (boolean)
- **Validation Rules**:
  - `activeBandLevel` must start at the initial policy level for each new request.
  - `preferProvisionalOpponents=true` is required when `ratingStatus=provisional` or `ratingStatus=unrated`.
  - Expansion must stop once the request reaches `timeoutAt` or a match is assigned.

## Entity: MatchmakingCandidateSet

- **Description**: The eligible opponent set discovered for one request under the current active search policy.
- **Fields**:
  - `candidateSetId` (string, unique)
  - `requestId` (foreign key to `RankedMatchmakingRequest`)
  - `evaluatedAt` (timestamp)
  - `activeBandLevel` (number)
  - `eligibleOpponentIds` (array of strings)
  - `eligibleOpponentCount` (number)
  - `preferredOpponentId` (string, nullable)
  - `preferredOpponentConnectionRank` (number, nullable)
  - `preferredOpponentEloDifference` (number, nullable)
  - `selectionReason` (enum: `best_connection_within_band`, `only_eligible_opponent`, `preferred_provisional_opponent`)
- **Validation Rules**:
  - Every eligible opponent must satisfy the active ELO band and connection constraints for the request.
  - `preferredOpponentId` may be set only to an opponent in `eligibleOpponentIds`.
  - `selectionReason=best_connection_within_band` is required when multiple established candidates are available and one is selected by connection-quality priority.
  - If multiple eligible opponents share the same highest `preferredOpponentConnectionRank`, `preferredOpponentEloDifference` must identify the smallest ELO difference among those tied candidates.
  - `selectionReason=preferred_provisional_opponent` is required when a provisional or unrated player is matched with a provisional or unrated opponent under the preference rule.

## Entity: MatchAssignmentAttempt

- **Description**: One server-authoritative attempt to reserve players and create a playable match from a selected candidate pair.
- **Fields**:
  - `assignmentAttemptId` (string, unique)
  - `requestId` (foreign key to `RankedMatchmakingRequest`)
  - `opponentRequestId` (foreign key to `RankedMatchmakingRequest`)
  - `attemptState` (enum: `reserving_players`, `ready_for_creation`, `match_created`, `creation_failed`, `abandoned`)
  - `selectedAt` (timestamp)
  - `resolvedAt` (timestamp, nullable)
  - `matchId` (string, nullable)
  - `failureReason` (enum: `session_creation_failure`, `player_became_unavailable`, `eligibility_changed`, `duplicate_assignment_suppressed`, nullable)
  - `waitProgressPreserved` (boolean)
- **Validation Rules**:
  - A player may appear in only one non-terminal `MatchAssignmentAttempt` at a time.
  - `matchId` is required only when `attemptState=match_created`.
  - `waitProgressPreserved=true` is required when `attemptState=creation_failed`.
  - `attemptState=creation_failed` requires the related queue requests to resume through the same `requestId` values rather than through newly created queue requests.
  - `attemptState=abandoned` is required if either selected player becomes unavailable or ineligible before match creation succeeds.

## Entity: MatchmakingNotification

- **Description**: The player-visible status or event emitted for one ranked queue request.
- **Fields**:
  - `notificationId` (string, unique)
  - `requestId` (foreign key to `RankedMatchmakingRequest`)
  - `notificationType` (enum: `searching`, `search_expanded`, `matched`, `no_match_found`, `creation_delay`, `requeued_after_failure`)
  - `messageKey` (enum: `RANKED_QUEUE_SEARCHING`, `RANKED_QUEUE_EXPANDED`, `RANKED_QUEUE_MATCHED`, `RANKED_QUEUE_NO_MATCH_FOUND`, `RANKED_QUEUE_CREATION_DELAY`, `RANKED_QUEUE_REQUEUED`)
  - `occurredAt` (timestamp)
  - `waitProgressSeconds` (number, nullable)
  - `matchId` (string, nullable)
- **Validation Rules**:
  - `notificationType=matched` requires `matchId`.
- `notificationType=no_match_found` may occur only after the request reaches `timed_out`.
- `notificationType=creation_delay` must not imply that the player left the queue permanently.
- `messageKey` must map one-to-one to `notificationType` so player-visible terminology stays consistent across localization and accessibility surfaces.
- Each `messageKey` must have a text-equivalent form suitable for localized UI and screen-reader announcement surfaces.
- Reconnect or resync after notification interruption must not create a second terminal notification outcome for the same `requestId`.

## Entity: MatchmakingOperationalEvent

- **Description**: Reviewable operational record for queue timeout, assignment suppression, search expansion, and match-creation recovery behavior.
- **Fields**:
  - `eventId` (string, unique)
  - `requestId` (string)
  - `eventType` (enum: `search_band_expanded`, `request_timed_out`, `duplicate_assignment_prevented`, `assignment_creation_failed`, `assignment_abandoned`)
  - `relatedOpponentRequestId` (string, nullable)
  - `occurredAt` (timestamp)
  - `metadata` (object, excludes secrets)
- **Validation Rules**:
  - Operational events must not expose secrets or internal tokens in player-visible channels.
  - `duplicate_assignment_prevented` may occur only when the player still remains in at most one active assignment path.
  - Operational events do not by themselves change player-visible queue status without a corresponding `MatchmakingNotification`.

## Relationships

- `RankedMatchmakingRequest` -> `MatchmakingSearchPolicy`: one active search-policy profile per queue request.
- `RankedMatchmakingRequest` -> `MatchmakingCandidateSet`: one-to-many candidate evaluations over the life of the request.
- `RankedMatchmakingRequest` -> `MatchAssignmentAttempt`: zero-to-many assignment attempts, with at most one non-terminal attempt at any time.
- `RankedMatchmakingRequest` -> `MatchmakingNotification`: one-to-many player-visible status updates.
- `RankedMatchmakingRequest` -> `MatchmakingOperationalEvent`: zero-to-many reviewable runtime events.

## State Transitions

### Ranked Matchmaking Request Flow
- `queued` -> `searching_initial_band`
- `searching_initial_band` -> `reserved_for_assignment`
- `searching_initial_band` -> `searching_expanded_band`
- `searching_initial_band|searching_expanded_band` -> `timed_out`
- `reserved_for_assignment` -> `matched`
- `reserved_for_assignment` -> `requeued_after_creation_failure`
- `reserved_for_assignment` -> `searching_initial_band|searching_expanded_band` when assignment is abandoned before creation
- `requeued_after_creation_failure` -> `searching_initial_band|searching_expanded_band`
- `matched|timed_out|closed` are terminal

### Search Policy Flow
- `initial_band_active`
- `initial_band_active` -> `expanded_band_active`
- `expanded_band_active` -> `expanded_band_active` on later widening steps
- `initial_band_active|expanded_band_active` -> `stopped` when matched or timed out

### Assignment Attempt Flow
- `reserving_players` -> `ready_for_creation`
- `ready_for_creation` -> `match_created`
- `ready_for_creation` -> `creation_failed`
- `reserving_players|ready_for_creation` -> `abandoned`
- `creation_failed` -> request returns to the same queue request with preserved wait progress and unchanged timeout window, then resumes search on the next matchmaking cycle

## Data Lifecycle Rules

- Persistent ELO values and provisional or unrated status remain durable SQLite-backed account or profile data and are read by this feature but never updated during matchmaking.
- Matchmaking requests, search policy, candidate sets, assignment attempts, notifications, and operational events are runtime artifacts used to coordinate one active ranked queue lifecycle.
- Neo4j ownership remains outside this model and continues to own NHL teammate graph validation for gameplay features unrelated to ELO-based matchmaking.
- Notification message keys exist so player-facing queue and recovery wording can remain meaning-stable across localization and accessibility surfaces without changing the underlying request semantics.
- Assignment-attempt state exists specifically to prevent duplicate assignment and to preserve wait progress when match creation fails after selection.
- Status reads and real-time notifications describe the same underlying queue request lifecycle; notifications are faster delivery surfaces, but they do not replace the authoritative status snapshot for the request.
- If notification delivery is interrupted, reconnect or resync must recover the same canonical queue state for the same `requestId` without contradictory or duplicate terminal outcomes.

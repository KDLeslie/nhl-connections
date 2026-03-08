# Contract: Ranked ELO Matchmaking Interface (UC-28)

## Purpose

Define externally visible behavior for entering ranked ELO-based matchmaking, inspecting queue state, receiving assignment or delay notifications, handling widening search and timeout outcomes, applying provisional matchmaking rules, and recovering from match-creation failure without duplicate player assignment.

## Roles

- `registered_user`: may enter ranked matchmaking, inspect their own queue status, and receive assignment or delay notifications.
- `guest_user`: may not enter ranked ELO matchmaking through this interface.
- `admin`: no new privileged live-matchmaking override flow is introduced by this feature.

## Operations

### 1) Enter Ranked Matchmaking Queue

- **Method**: `POST`
- **Path**: `/api/matchmaking/ranked/requests`
- **Caller Role**: `registered_user` with valid ranked-eligible session context

#### Request Body

- `mode` = `ranked_head_to_head`
- `clientRequestId` (string, optional)

#### Success Response: Request Accepted

- **Status**: `202 Accepted`
- **Body**:
  - `requestId` (string)
  - `status` (`queued` | `searching_initial_band`)
  - `ratingStatus` (`established` | `provisional` | `unrated`)
  - `activeBandState` = `initial`
  - `waitProgressSeconds` (number)
  - `timeoutAt` (timestamp)
  - `messageCode` = `RANKED_QUEUE_SEARCHING`

#### Duplicate Active Request Response

- **Status**: `200 OK`
- **Body**:
  - `requestId` (string)
  - `status` (`queued` | `searching_initial_band` | `searching_expanded_band` | `reserved_for_assignment`)
  - `waitProgressSeconds` (number)
  - `timeoutAt` (timestamp)
  - `messageCode` (`RANKED_QUEUE_SEARCHING` | `RANKED_QUEUE_EXPANDED`)

#### Ineligible Access Response

- **Status**: `403 Forbidden`
- **Body**:
  - `errorCode` = `RANKED_MATCHMAKING_FORBIDDEN`
  - `message` (string)
  - `queueRequestCreated` = `false`

## 2) Get Ranked Matchmaking Request Status

- **Method**: `GET`
- **Path**: `/api/matchmaking/ranked/requests/{requestId}`
- **Caller Role**: request owner with valid session

#### Success Response

- **Status**: `200 OK`
- **Body**:
  - `requestId` (string)
  - `status` (`queued` | `searching_initial_band` | `searching_expanded_band` | `reserved_for_assignment` | `matched` | `timed_out` | `requeued_after_creation_failure`)
  - `ratingStatus` (`established` | `provisional` | `unrated`)
  - `activeBandState` (`initial` | `expanded`)
  - `waitProgressSeconds` (number)
  - `timeoutAt` (timestamp)
  - `preferredOpponentClass` (`none` | `provisional_preferred` | `connection_priority_within_band`)
  - `matchId` (string, nullable)
  - `messageCode` (`RANKED_QUEUE_SEARCHING` | `RANKED_QUEUE_EXPANDED` | `RANKED_QUEUE_MATCHED` | `RANKED_QUEUE_NO_MATCH_FOUND` | `RANKED_QUEUE_CREATION_DELAY` | `RANKED_QUEUE_REQUEUED`)

#### Authoritative Status Rule

- This status read is the authoritative snapshot for the current queue request.
- Real-time events may arrive earlier for the same request, but they must not contradict the latest status read for that request.
- If the queue-notification connection is interrupted, the caller must be able to recover the same canonical request state through reconnect plus status re-read without creating a new queue request.

## 3) Leave Ranked Matchmaking Queue

- **Method**: `DELETE`
- **Path**: `/api/matchmaking/ranked/requests/{requestId}`
- **Caller Role**: request owner with valid session

#### Success Response

- **Status**: `204 No Content`

#### Guard Rule

- If the request has already reached `matched`, this operation must not tear down the created match session.

## 4) Matchmaking Event Stream

- **Transport**: server push channel
- **Channel**: `matchmaking/{playerId}/events`

#### Event Types

- `ranked_queue_searching`
- `ranked_queue_expanded`
- `ranked_queue_matched`
- `ranked_queue_no_match_found`
- `ranked_queue_creation_delay`
- `ranked_queue_requeued`

#### Event: Search Expanded

- `eventType` = `ranked_queue_expanded`
- `requestId` (string)
- `occurredAt` (timestamp)
- `activeBandState` = `expanded`
- `waitProgressSeconds` (number)
- `messageCode` = `RANKED_QUEUE_EXPANDED`

#### Event: Match Created

- `eventType` = `ranked_queue_matched`
- `requestId` (string)
- `matchId` (string)
- `occurredAt` (timestamp)
- `messageCode` = `RANKED_QUEUE_MATCHED`

#### Event: Match Creation Delay

- `eventType` = `ranked_queue_creation_delay`
- `requestId` (string)
- `occurredAt` (timestamp)
- `waitProgressSeconds` (number)
- `messageCode` = `RANKED_QUEUE_CREATION_DELAY`
- `preservedWaitProgress` = `true`
- `timeoutWindowReset` = `false`

#### Event: Requeued After Failure

- `eventType` = `ranked_queue_requeued`
- `requestId` (string)
- `occurredAt` (timestamp)
- `waitProgressSeconds` (number)
- `messageCode` = `RANKED_QUEUE_REQUEUED`
- `preservedWaitProgress` = `true`
- `timeoutWindowReset` = `false`

#### Event: No Acceptable Match Found

- `eventType` = `ranked_queue_no_match_found`
- `requestId` (string)
- `occurredAt` (timestamp)
- `messageCode` = `RANKED_QUEUE_NO_MATCH_FOUND`

#### Reconnect and Resync Rule

- If the event channel disconnects while a queue request is active, reconnect must not create a new queue request or replay contradictory queue outcomes.
- After reconnect, the caller may recover the canonical queue state by re-reading `GET /api/matchmaking/ranked/requests/{requestId}` and receiving only queue events that remain valid for that request.
- Terminal outcomes for a request must not be duplicated in a way that changes or obscures the authoritative request status.

## Behavioral Guarantees

- Ranked queue entry is available only to eligible authenticated `registered_user` players.
- Every selected opponent must satisfy the active allowed ELO band and connection constraints at the time of assignment.
- When multiple eligible opponents exist inside the active ELO band, the selected opponent must be the candidate with the best available connection quality.
- If multiple eligible opponents share the same best available connection-quality outcome inside the active ELO band, the selected opponent must be the one with the smallest ELO difference among those tied candidates.
- If no opponent exists inside the initial band, the request remains active and the ELO band may widen over time according to policy until the request is matched or timed out.
- If the request times out without a suitable opponent, the player must not be placed into a poorly balanced forced match.
- Provisional or unrated players must use provisional matchmaking rules and prefer suitable provisional or unrated opponents first, but may be matched against established opponents when those provisional rules allow it.
- Match creation failure after selection must return selected players to the same queue request with preserved wait progress, keep the remaining timeout window unchanged, and resume search automatically on the next matchmaking cycle unless the request has already timed out.
- If a queue-notification connection is interrupted while the request remains active, reconnect and resync must recover the current canonical queue state without creating a new queue request and without duplicate or contradictory outcomes.
- A player may not belong to more than one active match assignment attempt at a time.
- The interface is read or control only for matchmaking lifecycle and must not create, update, or recalculate persistent ELO values.
- Queue-state message codes must support canonical localized wording and text-equivalent accessibility presentation.

## Quantified Policy Rules

- At least 95% of ranked queue entries with an immediately eligible opponent should reach `matched` within 15 seconds under normal operation.
- A simulated match-creation failure must return affected players to queue with preserved wait progress within 5 seconds.
- Duplicate-assignment protection must ensure 0% of overlapping searches place the same player into more than one active assignment attempt.
- Requests that time out must always resolve to `timed_out` or `ranked_queue_no_match_found`; they must never be silently discarded.

## Access and Security Semantics

- Matchmaking requests are account-scoped and require a valid authenticated session.
- `guest_user` receives no ranked-matchmaking entry path through this contract.
- `admin` gains no new ability to force player assignment or bypass ELO or connection constraints.
- No new secret distribution paths are introduced; existing `.env` / secret-store handling remains unchanged.
- Rejected ranked-entry attempts for ineligible callers must not create a queue request record or expose internal eligibility details beyond the denial outcome.

## FR Traceability Annotations

- **FR-001 / FR-002 / FR-003 / FR-004**: Queue entry, rating-context retrieval, in-band candidate evaluation, and balanced opponent selection are represented by ranked queue request creation and status inspection.
- **FR-001a**: Ineligible ranked-entry attempts are rejected without creating a queue request.
- **FR-004a / FR-004b**: Connection-quality priority within the active ELO band is normative, and tied top connection-quality outcomes fall back to the smallest ELO difference among the tied candidates.
- **FR-005 / FR-010 / FR-010a / FR-010b**: Successful assignment creates a match, notifies only the selected players, keeps status reads plus events aligned to the same canonical queue-request outcomes, and requires reconnect or resync to recover that same canonical state after notification interruption.
- **FR-006 / FR-006a / FR-007**: Search widening, timeout-without-match, and preserved-timeout requeue behavior are explicit request outcomes.
- **FR-008 / FR-008a / FR-009**: Provisional or unrated players use distinct matchmaking rules, prefer provisional opponents first, and are never treated as established-rated by this interface.
- **FR-011 / FR-011a / FR-013**: Match-creation failure and pre-creation availability loss return the player to the same queue request or abandon the attempt without entering a broken match, and automatic next-cycle requeue behavior remains explicit.
- **FR-012**: Duplicate active assignment attempts are forbidden.
- **FR-014 / FR-015 / FR-016 / FR-016a**: Matchmaking remains rating-read-only, operational-review compatible, uses consistent player-visible queue terminology, and requires queue-state messaging to remain accessibility- and localization-safe.

## Error Semantics

- Invalid or expired authenticated session: authentication or access-denied response.
- Request owner is not the current authenticated player: `403 Forbidden`.
- Ranked queue request references an already terminal or unknown request: existing request-not-found or terminal-status behavior through matchmaking-session rules.
- Matchmaking dependency temporarily unavailable before request acceptance: retryable service-unavailable response through existing platform outage handling.
- Match creation fails after selection: player-visible `ranked_queue_creation_delay` followed by `ranked_queue_requeued` or a later `ranked_queue_matched` outcome; no partial match is exposed.

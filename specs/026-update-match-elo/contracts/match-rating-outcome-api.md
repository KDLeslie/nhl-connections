# Contract: Match Rating Outcome Interface (UC-26)

## Purpose

Define externally visible behavior for triggering post-match ELO processing from an authoritative finalized ranked result and retrieving a participant's own post-match rating outcome, including adjudication hold, persistence-failure pending status, provisional-policy labeling, and duplicate-application protection.

## Roles

- `registered_user`: authenticated ranked participant who may retrieve only their own post-match rating outcome.
- `guest_user`: not eligible for persistent ranked ELO and may not access match rating outcome data.
- `admin`: no new player-facing rating override or cross-player rating read path is introduced by this feature.
- `system`: authoritative backend orchestration actor that may initiate rating processing after final result finalization.

## Operations

### 1) Process a Finalized Ranked Match Result for Rating Outcomes

- **Method**: `POST`
- **Path**: `/api/ranked-matches/{matchId}/rating-outcomes/process`
- **Caller Role**: `system`

#### Request Body

- `authoritativeResultId` (string)
- `resultStatus` (`finalized_valid` | `invalidated` | `under_adjudication`)
- `participants` (array of exactly 2 participant account identifiers for this iteration)
- `winnerAccountId` (string or null when `resultStatus=finalized_valid`; null denotes a draw when upstream policy allows it)

#### Success Response: Processing Completed

- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `processingStatus` = `completed`
  - `processedParticipantCount` (number)
  - `finalizedAt` (timestamp)

#### Accepted Response: Pending Persistence

- **Status**: `202 Accepted`
- **Body**:
  - `matchId` (string)
  - `processingStatus` = `pending_persistence`
  - `pendingParticipantCount` (number)
  - `messageCode` = `RATING_PENDING`

#### Accepted Response: Held for Adjudication

- **Status**: `202 Accepted`
- **Body**:
  - `matchId` (string)
  - `processingStatus` = `held_for_adjudication`
  - `messageCode` = `RATING_UNDER_REVIEW`

#### Accepted Response: Held for Missing Rating State

- **Status**: `202 Accepted`
- **Body**:
  - `matchId` (string)
  - `processingStatus` = `held_for_missing_rating_state`
  - `messageCode` = `RATING_PENDING`
  - `retryable` = `false`

#### Behavioral Guarantees

- Processing starts only from one authoritative finalized ranked result.
- Only `resultStatus=finalized_valid` is eligible to complete rating processing; `invalidated` and `under_adjudication` are explicitly non-final inputs.
- When `resultStatus=finalized_valid`, the request must include the winning participant account id or `null` for a finalized draw.
- A finalized ranked result must apply at most one persistent rating change per participant, even if this operation is retried.
- If any participant rating state is unavailable, the entire match remains non-final and no subset of participants may be left as the only finalized outcomes for that match.
- If the match becomes invalidated or enters adjudication during processing, any already-applied persistent ELO changes for that match must be reversed and the corresponding processing records marked neutralized before the match is considered non-final.
- If a previously held adjudication case is later resolved as `finalized_valid` for the same match, this processing operation must resume that match's rating workflow from the non-final state and still apply at most one final rating change per participant.
- A valid finalized result may include both provisional and established participants; the system must apply the appropriate policy per participant within the same processing flow.
- If upstream ranked policy already permits a finalized draw outcome, the same processing contract applies; contested or abandoned outcomes are not processed here unless upstream finalization first normalizes them into `finalized_valid`, `invalidated`, or `under_adjudication`.

### 2) Get the Requesting Participant's Post-Match Rating Outcome

- **Method**: `GET`
- **Path**: `/api/ranked-matches/{matchId}/rating-outcome`
- **Caller Role**: `registered_user`

#### Success Response: Finalized Outcome

- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `outcomeStatus` = `finalized`
  - `ratingDelta` (number)
  - `updatedEloRating` (number)
  - `policyLabel` (`standard` | `provisional`)
  - `messageCode` = `NONE`
  - `visibleScope` = `self_only`

#### Success Response: Pending Outcome

- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `outcomeStatus` = `pending`
  - `pendingReason` (`processing_not_started` | `persistence_retry` | `missing_rating_state`)
  - `messageCode` = `RATING_PENDING`
  - `visibleScope` = `self_only`

#### Success Response: Under Adjudication

- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `outcomeStatus` = `under_adjudication`
  - `pendingReason` = `adjudication_hold`
  - `messageCode` = `RATING_UNDER_REVIEW`
  - `visibleScope` = `self_only`

#### Forbidden: Guest or Non-Participant Access

- **Status**: `403 Forbidden`
- **Body**:
  - `errorCode` = `MATCH_RATING_OUTCOME_FORBIDDEN`
  - `message` (string)

#### Not Found: Unknown Match or No Player Outcome

- **Status**: `404 Not Found`
- **Body**:
  - `errorCode` = `MATCH_RATING_OUTCOME_NOT_FOUND`
  - `message` (string)

#### Behavioral Guarantees

- The retrieval operation returns only the requesting participant's own rating delta and updated ELO.
- No player-visible response may expose another participant's numeric rating outcome.
- A pending or under-review status must never include a final `updatedEloRating` for the requesting player until the outcome is truly finalized.
- If the requesting participant asks for the outcome before processing has started, the retrieval operation must return `outcomeStatus=pending` with `pendingReason=processing_not_started` rather than `404`.
- Provisional players must receive `policyLabel=provisional` when their finalized outcome used provisional rules.

## Quantified Policy Rules

- One finalized ranked result may produce at most one final ELO change per participant.
- Missing participant rating state holds the entire match's rating update until resolved.
- Mid-processing invalidation must leave 0 participants with a final rating change from that match while adjudication is active.
- Player-facing post-match retrieval is self-only and must never expose opponent rating deltas or updated ELO values.
- Persistence failure must surface a pending status until the update completes or is canceled by adjudication.
- Only retryable persistence failure may automatically re-attempt processing; adjudication holds and missing-rating-state holds require explicit resolution before processing resumes.

## Access and Security Semantics

- Account-scoped authorization is mandatory; a `registered_user` may retrieve only their own post-match rating outcome for matches they participated in.
- Any authenticated `registered_user` who did not participate in the match must receive `403 Forbidden`.
- `guest_user` receives no persistent ranked ELO payloads through this feature.
- `admin` gains no new player-scoped rating mutation or cross-player visibility path through this contract.
- No public, spectator, or opponent-facing numeric ELO exposure is introduced by this feature.
- No new secret distribution paths are introduced; existing `.env` / secret-store handling remains unchanged.

## FR Traceability Annotations

- **FR-001 / FR-002 / FR-003 / FR-004 / FR-005 / FR-006**: The processing operation starts from authoritative finalization, retrieves participant rating state, applies standard or provisional policy, computes deltas, and persists updated ELO.
- **FR-007 / FR-007a / FR-013**: The retrieval operation returns the requesting player's own finalized delta and updated ELO or a self-only non-final state before or during processing, and replaces pending state with finalized state after successful recovery.
- **FR-008 / FR-008a / FR-009 / FR-009a**: The processing operation exposes adjudication hold semantics, reversal-plus-neutralization after mid-processing invalidation, player-visible non-final states, and resumed processing after adjudication resolution.
- **FR-010 / FR-010a / FR-011**: Pending-persistence semantics are explicit and retryable without silent data loss while distinguishing retryable vs blocked non-final states.
- **FR-012**: Idempotent match-scoped processing guarantees at-most-once application per participant and match.
- **FR-014 / FR-015 / FR-016**: Missing participant rating state holds the whole match, updates are scoped only to match participants, and operational-event requirements remain compatible without exposing secrets.

## Error Semantics

- Invalid or expired authenticated session: authentication or access-denied response.
- Unknown or inaccessible participant account scope: access-denied response.
- Known finalized match where participant outcome processing has not started yet: `200 OK` with `outcomeStatus=pending` and `pendingReason=processing_not_started`.
- Unknown match or no outcome for the requesting participant: `404 Not Found`.
- Retried processing for an already completed finalized result: idempotent `200 OK` response with `processingStatus=completed`.
- Missing participant rating state at processing time: `202 Accepted` with `processingStatus=held_for_missing_rating_state`.
- Invalidated result during processing: `202 Accepted` with `processingStatus=held_for_adjudication` after any previously applied writes are neutralized.
- Adjudication later resolved as valid for the same match: retried `POST` resumes processing from the held state and remains subject to the same at-most-once guarantees.

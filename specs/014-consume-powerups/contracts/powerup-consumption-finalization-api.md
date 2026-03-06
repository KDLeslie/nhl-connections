# Contract: Powerup Consumption Finalization Interface (UC-14)

## Purpose

Define externally visible behavior for finalizing a player-scoped in-match powerup use, decrementing inventory exactly once after a successful effect, rejecting non-consumable attempts without changing inventory, and surfacing rollback recovery when post-application finalization fails.

## Roles

- `guest_user`: active match participant allowed to trigger only that participant's own powerup activation/finalization flow.
- `registered_user`: authenticated active match participant with the same powerup-finalization behavior.
- `admin`: no privileged gameplay bypass for powerup consumption; may review alerts or incidents through broader operational tooling outside this participant-scoped gameplay interface.

## Interfaces

### 1) Activate Powerup and Finalize Consumption

- **Method**: `POST`
- **Path**: `/api/matches/{matchId}/powerups/activations`
- **Caller Role**: owning participant session (`guest_user` or `registered_user`)

#### Request Body
- `powerupId` (string)
- `target` (object, optional when earlier powerup rules require targeting)

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `activationRequestId` (string)
  - `outcome` = `consumed`
  - `matchId` (string)
  - `participantId` (string)
  - `powerupId` (string)
  - `stateVersion` (integer)
  - `remainingUsesAfter` (integer)
  - `matchLogEntryId` (string)
  - `message` (string)

#### Rejected: No Uses Remaining
- **Status**: `409 Conflict`
- **Body**:
  - `activationRequestId` (string)
  - `outcome` = `rejected_no_uses`
  - `powerupId` (string)
  - `remainingUsesCurrent` (integer)
  - `message` (string)

#### Rejected: Apply-Time Validation Failure
- **Status**: `422 Unprocessable Entity`
- **Body**:
  - `activationRequestId` (string)
  - `outcome` = `rejected_apply_validation`
  - `powerupId` (string)
  - `remainingUsesCurrent` (integer)
  - `message` (string)

#### Finalized Recovery: Rolled Back After Finalization Failure
- **Status**: `409 Conflict`
- **Body**:
  - `activationRequestId` (string)
  - `outcome` = `rolled_back_after_failure`
  - `powerupId` (string)
  - `remainingUsesCurrent` (integer)
  - `recoveryAction` = `rollback_effect`
  - `message` (string)

#### Behavioral Guarantees
- This endpoint is the single player-facing action surface for UC-14; inventory consumption finalization is an internal authoritative stage of processing the same activation request, not a separate player-triggered operation.
- Remaining uses are verified at finalization time against authoritative match state.
- A success response is returned only after the effect, decrement, match-log entry, and player-visible finalization state are consistent.
- `outcome=consumed` decrements inventory exactly once and includes the resulting remaining count.
- `message` for `outcome=consumed` confirms that the use was finalized and reports the resulting remaining count, including when the count reached zero.
- `rejected_no_uses` and `rejected_apply_validation` never decrement inventory and never apply the effect.
- `message` for `rejected_no_uses` and `rejected_apply_validation` states that no use was consumed and that the remaining count shown is still in force.
- `rolled_back_after_failure` means the tentative effect has been removed, the remaining count is unchanged, and the player is seeing the final authoritative recovery outcome.
- Every `rolled_back_after_failure` outcome creates a recovery incident and dispatches an operator-visible alert outside the participant gameplay interface.
- Duplicate delivery or retry for the same accepted semantic use must reuse the existing authoritative outcome instead of decrementing inventory again.

### 2) Get Current In-Match Powerup Inventory

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/powerups/inventory`
- **Caller Role**: owning participant session (`guest_user` or `registered_user`)

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `participantId` (string)
  - `powerups` (array)
    - item:
      - `powerupId` (string)
      - `remainingUses` (integer)
      - `lastOutcome` (`consumed` | `rejected_no_uses` | `rejected_apply_validation` | `rolled_back_after_failure` | `none`)
      - `lastUpdatedAt` (timestamp)

#### Behavioral Guarantees
- The inventory snapshot reflects the latest authoritative remaining counts after any successful consumption, rejection, or rollback recovery.
- Counts returned here must match the latest participant-visible live update for the same `stateVersion`.
- The requesting player always sees that player's own final remaining count here; other participants see inventory only when their match view is allowed to include it.

### 3) Live Match Inventory Update Channel

- **Transport**: Real-time match channel (server push)
- **Channel**: `match/{matchId}/updates`
- **Caller Role**: active match participant session

#### Event: Powerup Consumed
- **Event Type**: `powerup_consumed`
- **Payload**:
  - `matchId` (string)
  - `stateVersion` (integer)
  - `participantId` (string)
  - `affectedParticipantIds` (array of strings)
  - `powerupId` (string)
  - `remainingUsesAfter` (integer)
  - `matchLogEntryId` (string)
  - `state` (authoritative match snapshot)
  - `dispatchedAt` (timestamp)

#### Event: Powerup Consumption Rolled Back
- **Event Type**: `powerup_consumption_rolled_back`
- **Payload**:
  - `matchId` (string)
  - `stateVersion` (integer)
  - `participantId` (string)
  - `affectedParticipantIds` (array of strings)
  - `powerupId` (string)
  - `remainingUsesCurrent` (integer)
  - `recoveryAction` = `rollback_effect`
  - `message` (string)
  - `state` (authoritative match snapshot)
  - `dispatchedAt` (timestamp)

#### Behavioral Guarantees
- Successful consumption updates include the decremented remaining count and the authoritative state snapshot in force after finalization.
- Rollback-recovery updates include the unchanged remaining count and the authoritative state snapshot in force after recovery handling.
- `affectedParticipantIds` identifies every participant whose live view must reflect the final powerup state or remaining-count outcome for that activation request.
- Participants must ignore an older `stateVersion` once a newer one has already been accepted locally.

## Access and Security Semantics

- Participant-scoped session ownership is mandatory for activation/finalization and inventory retrieval.
- Requests from non-participants, expired sessions, or cross-match participants are rejected as authentication/access errors.
- No new secret distribution paths are introduced by this feature; existing `.env` / secret-store handling remains unchanged.
- Operator alerts or recovery-incident review are not exposed on the participant gameplay interface defined here.

## FR Traceability Annotations

- **FR-001 / FR-002 / FR-003 / FR-004 / FR-005 / FR-005a**: Finalization verifies remaining uses, decrements exactly once on success, records a match-log entry, communicates updated counts, and provides explicit success messaging.
- **FR-006 / FR-006a / FR-007 / FR-007a**: Exhausted and apply-time-invalid attempts leave inventory unchanged and return explicit rejection outcomes that state no use was consumed.
- **FR-008 / FR-008a / FR-009 / FR-010 / FR-010a**: Post-application failure rolls back the tentative effect, keeps count unchanged, surfaces the final player-visible recovery outcome, records the recovery incident, and requires operator alert dispatch.
- **FR-011**: Duplicate delivery or retry must reuse the same authoritative outcome and not decrement inventory again.

## Error Semantics

- Unauthorized or expired participant session: authentication/access-denied response.
- Unknown `matchId` or caller not aligned to the active participant: scoped not-found/access-denied response.
- Attempted use with no remaining inventory: `rejected_no_uses`.
- Attempted use that fails apply-time validation: `rejected_apply_validation`.
- Post-application finalization failure after tentative effect: `rolled_back_after_failure`.

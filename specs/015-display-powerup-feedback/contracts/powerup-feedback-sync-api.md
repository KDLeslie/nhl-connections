# Contract: Powerup Feedback Synchronization Interface (UC-15)

## Purpose

Define externally visible behavior for live powerup feedback delivery, participant-targeted messaging, reconnect-time summaries for missed feedback, in-match history review, and malformed-payload recovery.

## Roles

- `guest_user`: active match participant allowed to receive own live feedback, reconnect summaries, shared-state updates, and permitted history views.
- `registered_user`: authenticated active match participant with the same feedback behavior.
- `admin`: may review authorized match feedback history or diagnostics outside player-scoped gameplay paths; no privileged live gameplay-message bypass.

## Interfaces

### 1) Live Match Powerup Feedback Event

- **Transport**: Real-time match channel (server push)
- **Channel**: `match/{matchId}/updates`
- **Caller Role**: active match participant session

#### Event: Powerup Feedback Delivered
- **Event Type**: `powerup_feedback`
- **Payload**:
  - `feedbackOutcomeId` (string)
  - `matchId` (string)
  - `activationRequestId` (string)
  - `powerupId` (string)
  - `initiatingParticipantId` (string)
  - `recipientParticipantId` (string)
  - `recipientMode` (`initiating_player` | `directly_affected_participant` | `state_only_participant`)
  - `deliveryMode` (`explicit_message` | `state_only`)
  - `outcomeType` (`full_effect` | `partial_effect`)
  - `headlineMessage` (string, nullable when `deliveryMode=state_only`)
  - `effectSummary` (string, nullable when `deliveryMode=state_only`)
  - `partialEffect` (object, optional)
    - `appliedEffects` (array of strings)
    - `unappliedEffects` (array of strings)
    - `constraintReason` (string)
  - `affectedView` (object)
    - `timerStateChanged` (boolean)
    - `turnStateChanged` (boolean)
    - `chainStateChanged` (boolean)
    - `availableActionsChanged` (boolean)
    - `historyChanged` (boolean)
  - `historyEntryId` (string)
  - `authoritativeStateVersion` (integer)
  - `publishedAt` (timestamp)

#### Behavioral Guarantees
- Every successful powerup use emits one authoritative feedback outcome.
- `deliveryMode=explicit_message` is sent only to the initiating player and directly affected participants.
- `deliveryMode=state_only` may be sent to other participants whose views need the resulting state update without the explicit feedback banner.
- `authoritativeStateVersion` ordering is authoritative; clients must not treat an older version as current after a newer version is applied.

### 2) Reconnect Feedback Summary

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/feedback/reconnect-summary`
- **Caller Role**: reconnecting participant (`guest_user` or `registered_user`) with valid session

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `participantId` (string)
  - `summaries` (array)
    - item:
      - `feedbackOutcomeId` (string)
      - `powerupId` (string)
      - `summaryMessage` (string)
      - `outcomeType` (`full_effect` | `partial_effect` | `fallback_recovered`)
      - `authoritativeStateVersion` (integer)
      - `historyEntryId` (string)
      - `publishedAt` (timestamp)
  - `stateSnapshot` (object)
  - `resyncStatus` = `complete`

#### Behavioral Guarantees
- The reconnect path returns reconnect-time authoritative summaries instead of replaying the original live feedback messages.
- Returned summaries must align with the current authoritative match snapshot included in the same response or its paired sync event.
- Returned summaries must preserve the same final authoritative meaning as the live explicit feedback and reviewable history entry for the same outcome.
- Participants receive only summaries they were authorized to view.

### 3) Powerup Feedback History Query

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/feedback/history`
- **Caller Role**: active participant with authorized match access; `admin` through separately authorized review path only

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `entries` (array)
    - item:
      - `historyEntryId` (string)
      - `feedbackOutcomeId` (string)
      - `powerupId` (string)
      - `initiatingParticipantId` (string)
      - `historySummary` (string)
      - `outcomeType` (`full_effect` | `partial_effect` | `fallback_recovered`)
      - `recordedAt` (timestamp)

#### Behavioral Guarantees
- Every successful powerup outcome appears once in reviewable match history.
- History summaries must stay consistent with the authoritative live or reconnect feedback meaning.

### 4) Fallback Recovery Request

- **Method**: `POST`
- **Path**: `/api/matches/{matchId}/feedback/{feedbackOutcomeId}/recover`
- **Caller Role**: participant whose client could not safely render the feedback payload

#### Request Body
- `failureReason` (`malformed_payload` | `incomplete_payload`)

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `feedbackOutcomeId` (string)
  - `outcomeType` (`full_effect` | `partial_effect` | `fallback_recovered`)
  - `fallbackNoticeText` (string)
  - `stalePresentationCleared` = `true`
  - `refreshStatus` = `reconciled`
  - `authoritativeStateVersion` (integer)
  - `stateSnapshot` (object)
  - `summaryMessage` (string)

#### Behavioral Guarantees
- The client receives a fallback notice even if the original structured payload could not be rendered.
- Recovery must reconcile the participant to authoritative current state without silently dropping the powerup outcome.
- If the participant still held stale or unusable pre-refresh feedback, recovery replaces that presentation with corrected authoritative current-state details for the same outcome.

## Access and Security Semantics

- Participant-scoped match authorization is mandatory for live feedback receipt, reconnect summaries, history reads, and fallback recovery.
- Explicit live feedback messages are limited to the initiating player and directly affected participants.
- Non-participants, expired sessions, and cross-match callers are rejected as authentication/access errors.
- No new secret distribution paths are introduced; existing `.env` / secret-store handling remains unchanged.

## FR Traceability Annotations

- **FR-001 / FR-001a / FR-002 / FR-003 / FR-004 / FR-005**: One authoritative outcome emits structured live feedback, updates affected views, and records history.
- **FR-002a / FR-013 / FR-013a / FR-013b**: Explicit live messages are participant-targeted to initiating and directly affected recipients; other authorized participants receive only required state updates or approved history access.
- **FR-004a / FR-006 / FR-007**: Reconnect path returns reconnect-time authoritative summaries aligned to current authoritative state and consistent with the same final meaning shown in live feedback and history.
- **FR-008 / FR-009**: Partial-effect payloads explicitly distinguish applied and unapplied effects.
- **FR-010 / FR-011 / FR-012 / FR-012a**: Malformed or incomplete payloads trigger fallback notice plus authoritative recovery, including replacement of stale pre-refresh feedback when needed.
- **FR-014 / FR-014a**: State version ordering governs authoritative interpretation of feedback outcomes, and close-together outcomes remain distinguishable as separate results.

## Error Semantics

- Unauthorized or expired participant session: authentication/access-denied response.
- Unknown or inaccessible `matchId` or `feedbackOutcomeId`: scoped not-found/access-denied response.
- Fallback recovery on an already reconciled outcome may return the existing authoritative summary rather than a duplicate refresh request.

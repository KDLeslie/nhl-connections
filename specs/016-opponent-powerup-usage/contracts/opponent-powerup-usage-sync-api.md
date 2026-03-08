# Contract: Opponent Powerup Usage Visibility Interface (UC-16)

## Purpose

Define externally visible behavior for live opponent powerup usage delivery, reconnect-time recovery for missed notices, non-live review access, and text-fallback visibility expectations.

## Roles

- `guest_user`: active match participant allowed to receive opponent live notices, reconnect summaries, and permitted non-live review records for their match.
- `registered_user`: authenticated active match participant with the same opponent-usage visibility behavior.
- `admin`: may review authorized non-live opponent usage records outside player-scoped gameplay paths; no live notice access.

## Interfaces

### 1) Live Opponent Powerup Usage Event

- **Transport**: Real-time match channel (server push)
- **Channel**: `match/{matchId}/updates`
- **Caller Role**: active non-activating participant session

#### Event: Opponent Powerup Usage Delivered
- **Event Type**: `opponent_powerup_usage`
- **Payload**:
  - `usageOutcomeId` (string)
  - `matchId` (string)
  - `activationRequestId` (string)
  - `powerupId` (string)
  - `initiatingParticipantId` (string)
  - `recipientParticipantId` (string)
  - `presentationMode` (`rich_notice` | `text_fallback`)
  - `headlineText` (string)
  - `effectSummary` (string)
  - `affectedView` (object)
    - `timerStateChanged` (boolean)
    - `turnStateChanged` (boolean)
    - `chainStateChanged` (boolean)
    - `availableActionsChanged` (boolean)
  - `authoritativeStateVersion` (integer)
  - `sequenceNumber` (integer)
  - `publishedAt` (timestamp)

#### Behavioral Guarantees
- Every successful powerup use visible to opponents emits one authoritative opponent-usage outcome.
- Events are delivered to every other active participant in the same match except the initiating player, not only to the subset whose visible state changed in the same way.
- The initiating opponent identity, powerup identity, accepted effect meaning, and authoritative outcome order/version stay materially consistent across recipients even when presentation uses rich notice or text fallback variants.
- `headlineText` and `effectSummary` must not disclose an exact remaining opponent inventory count.
- If two successful usages occur close together, each is delivered as a separate notice and clients must preserve ascending `authoritativeStateVersion` / `sequenceNumber` order.
- Rejected activations do not emit this event.

### 2) Reconnect Opponent Usage Summary

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/opponent-usage/reconnect-summary`
- **Caller Role**: reconnecting participant (`guest_user` or `registered_user`) with valid session

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `participantId` (string)
  - `summaries` (array)
    - item:
      - `usageOutcomeId` (string)
      - `powerupId` (string)
      - `initiatingParticipantId` (string)
      - `summaryMessage` (string)
      - `authoritativeStateVersion` (integer)
      - `sequenceNumber` (integer)
      - `publishedAt` (timestamp)
  - `stateSnapshot` (object)
  - `resyncStatus` = `complete`

#### Behavioral Guarantees
- Reconnect returns reconnect-time summaries instead of replaying the original live notices.
- If more than one successful opponent usage was missed during the disconnect, reconnect returns one summary per missed usage outcome in accepted-outcome order rather than one aggregated summary.
- Returned summaries align with the current authoritative match snapshot delivered in the same recovery flow.
- `summaryMessage` must not disclose an exact remaining opponent inventory count.
- Only summaries the reconnecting participant was authorized to see are returned.

### 3) Opponent Usage Review Records

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/opponent-usage/review-records`
- **Caller Role**: active participant with authorized match review access; `admin` through approved non-live review path only

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `entries` (array)
    - item:
      - `reviewRecordId` (string)
      - `usageOutcomeId` (string)
      - `initiatingParticipantId` (string)
      - `powerupId` (string)
      - `reviewSummary` (string)
      - `authoritativeStateVersion` (integer)
      - `sequenceNumber` (integer)
      - `recordedAt` (timestamp)

#### Behavioral Guarantees
- Review access is non-live only.
- `admin` users may query these records through approved review paths but never receive live match notices.
- Review summaries preserve the same actor/effect meaning as the linked live notice or reconnect summary.
- Review summaries must not disclose an exact remaining opponent inventory count.
- Review reads must not recreate, replay, or imply a live in-match notice.

## Access and Security Semantics

- Participant-scoped match authorization is mandatory for live notices, reconnect summaries, and participant review reads.
- Live notices are limited to active non-activating participants in the affected match.
- `admin` access is restricted to non-live review records and diagnostics; no live gameplay-message bypass is allowed.
- Non-participants, expired sessions, and cross-match callers are rejected as authentication or access errors.
- No new secret distribution paths are introduced; existing `.env` / secret-store handling remains unchanged.

## FR Traceability Annotations

- **FR-001 / FR-001a / FR-002 / FR-003 / FR-004**: Live event communicates one successful opponent usage to every other active participant, preserving the same initiating opponent identity, powerup identity, effect meaning, and aligned receiving-player view.
- **FR-004a / FR-004b**: `sequenceNumber` and `authoritativeStateVersion` preserve separate ordered notices for rapid-sequence successful uses and keep each accepted use distinct.
- **FR-005 / FR-006 / FR-006a**: Reconnect endpoint returns reconnect-time summaries aligned with current authoritative state instead of replaying stale live notices, with one summary per missed usage outcome.
- **FR-007**: `presentationMode=text_fallback` preserves actor-and-effect visibility when richer presentation cannot render.
- **FR-008**: No live event exists for rejected activation attempts.
- **FR-009 / FR-009a / FR-010**: Access rules limit live delivery to active participants, keep admin access non-live only, define review-record contents, and omit exact remaining opponent inventory counts from live, reconnect, and review payloads.

## Error Semantics

- Unauthorized or expired participant session: authentication or access-denied response.
- Unknown or inaccessible `matchId`: scoped not-found/access-denied response.
- Reconnect summary request after match access is lost: conflict or access-denied response based on existing match-session rules.
- Review record query outside approved review path: authorization/access-denied response.

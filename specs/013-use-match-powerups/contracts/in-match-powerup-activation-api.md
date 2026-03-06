# Contract: In-Match Powerup Activation Interface (UC-13)

## Purpose

Define externally visible behavior for selecting and activating in-match powerups, rejecting invalid activation attempts, distributing resulting authoritative match-state updates, and resynchronizing temporarily disconnected affected clients.

## Roles

- `guest_user`: active match participant allowed to activate only that participant’s own in-match powerups.
- `registered_user`: authenticated active match participant with the same activation behavior.
- `admin`: no privileged gameplay bypass for powerup activation and no access to participant-scoped listing, activation, or resynchronization operations in this feature; may only use broader platform review capabilities outside these participant actions.

## Interfaces

### 1) Get Current In-Match Powerup Options

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/powerups`
- **Caller Role**: owning participant session (`guest_user` or `registered_user`)

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `participantId` (string)
  - `matchStateAllowsPowerups` (boolean)
  - `currentTurnOwnerParticipantId` (string)
  - `turnTimerRemainingMs` (integer)
  - `powerups` (array)
    - item:
      - `powerupId` (string)
      - `displayName` (string)
      - `remainingUses` (integer)
      - `requiresTarget` (boolean)
      - `requiresGraphValidation` (boolean)
      - `availabilityState` (`usable` | `no_uses_remaining` | `timing_blocked` | `match_state_blocked`)
      - `timingWindowType` (`default_active_turn` | `custom_powerup_window`)

#### Behavioral Guarantees
- Only powerups in the caller’s current in-match powerup set are returned.
- `requiresTarget` tells the participant whether target selection is required before submitting activation.
- `requiresGraphValidation` tells the participant whether the powerup’s effect or target rules rely on canonical NHL relationship data.
- A powerup with no custom timing override uses the caller’s own active turn before timer expiry as the default window.
- Powerups with `remainingUses = 0` are never returned as `usable`.

### 2) Activate Powerup

- **Method**: `POST`
- **Path**: `/api/matches/{matchId}/powerups/activations`
- **Caller Role**: owning participant session (`guest_user` or `registered_user`)

#### Request Body
- `powerupId` (string)
- `target` (object, optional)

#### Accepted Response
- **Status**: `202 Accepted`
- **Body**:
  - `activationRequestId` (string)
  - `outcome` = `accepted`
  - `message` (string)

#### Rejected: No Uses Remaining
- **Status**: `409 Conflict`
- **Body**:
  - `activationRequestId` (string)
  - `outcome` = `rejected_no_uses`
  - `powerupId` (string)
  - `message` (string)

#### Rejected: Outside Timing Window
- **Status**: `409 Conflict`
- **Body**:
  - `activationRequestId` (string)
  - `outcome` = `rejected_timing`
  - `powerupId` (string)
  - `timingWindowType` (`default_active_turn` | `custom_powerup_window`)
  - `message` (string)

#### Rejected: Invalid Target
- **Status**: `422 Unprocessable Entity`
- **Body**:
  - `activationRequestId` (string)
  - `outcome` = `rejected_target`
  - `powerupId` (string)
  - `targetRequired` (boolean)
  - `message` (string)

#### Rejected: Match State Blocks Activation
- **Status**: `409 Conflict`
- **Body**:
  - `activationRequestId` (string)
  - `outcome` = `rejected_match_state`
  - `message` (string)

#### Rejected: Conflict Lost
- **Status**: `409 Conflict`
- **Body**:
  - `activationRequestId` (string)
  - `outcome` = `rejected_conflict`
  - `reason` = `first_valid_server_received`
  - `message` (string)

#### Behavioral Guarantees
- Activation is participant-scoped; a participant cannot activate another participant’s powerups.
- Availability, timing, and targeting are evaluated against the current authoritative match state at request-processing time.
- If `requiresGraphValidation=true` for the selected powerup, the graph-sensitive part of validation is evaluated against canonical NHL relationship data; otherwise validation uses current authoritative match state only.
- If a targeted activation is rejected for invalid targeting and the match still permits activation, the participant may submit a corrected target using the same interface.
- Rejected activations never change authoritative match state.
- When conflicting requests arrive nearly simultaneously, the first valid server-received request wins.

### 3) Live Match Update Channel

- **Transport**: Real-time match channel (server push)
- **Channel**: `match/{matchId}/updates`
- **Caller Role**: active match participant session

#### Event: Powerup State Applied
- **Event Type**: `powerup_state_applied`
- **Payload**:
  - `matchId` (string)
  - `stateVersion` (integer)
  - `triggeringPowerupId` (string)
  - `affectedParticipantIds` (array of strings)
  - `state` (authoritative match snapshot)
  - `effectSummary` (string)
  - `dispatchedAt` (timestamp)

#### Event: Powerup Activation Rejected
- **Event Type**: `powerup_activation_rejected`
- **Payload**:
  - `matchId` (string)
  - `activationRequestId` (string)
  - `outcome` (`rejected_no_uses` | `rejected_timing` | `rejected_target` | `rejected_match_state` | `rejected_conflict`)
  - `message` (string)

#### Behavioral Guarantees
- Successful activations are reflected to affected connected participants without refresh.
- Each successful activation produces exactly one newer authoritative `stateVersion`.
- Clients must not apply an older `stateVersion` after a newer one has already been accepted.

### 4) Rejoin and Resynchronize Match Powerup State

- **Method**: `POST`
- **Path**: `/api/matches/{matchId}/powerups/resync`
- **Caller Role**: previously disconnected match participant with a valid session

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `participantId` (string)
  - `resyncSource` = `latest_authoritative_snapshot`
  - `stateVersion` (integer)
  - `state` (authoritative match snapshot)
  - `includesMissedEventReplay` = `false`

#### Behavioral Guarantees
- Resynchronization uses retained synchronization state from the latest authoritative snapshot only.
- Missed powerup events are not replayed as part of UC-13 resynchronization.
- Reconnected clients resume from the same authoritative state as connected participants.

## Access and Security Semantics

- Participant-scoped session ownership is mandatory for all activation and resynchronization interfaces.
- Requests from non-participants, expired sessions, or cross-match participants are rejected as authentication/access errors.
- No new secret distribution paths are introduced by this feature; existing `.env` / secret-store handling remains unchanged.

## FR Traceability Annotations

- **FR-001 / FR-002 / FR-002a / FR-003**: Participant-scoped in-match powerup listing, target-requirement discoverability, and activation from the player’s current in-match set.
- **FR-004 / FR-004a / FR-005 / FR-005a / FR-006 / FR-006a / FR-017**: Authoritative timing, default timing fallback, targeting validation, graph-sensitive validation scope, successful application, exact one-version advancement, and first-valid conflict resolution.
- **FR-007 / FR-013 / FR-014 / FR-014a / FR-015**: Live state propagation, retained synchronization state, reconnect snapshot resync, no missed-event replay, and stale-version protection.
- **FR-008 / FR-009 / FR-010 / FR-011 / FR-012 / FR-016**: Rejection semantics for exhausted, timing-blocked, target-invalid, unchanged-state, corrected-target retry, and match-state-blocked activation attempts.

## Error Semantics

- Unauthorized or expired participant session: authentication/access-denied response.
- Unknown `matchId` or caller not aligned to the active participant: scoped not-found/access-denied response.
- Activation attempted after the match no longer allows powerup use: `rejected_match_state`.
- Activation conflict lost after another valid request already changed state: `rejected_conflict`.

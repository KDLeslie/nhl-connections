# Contract: Pre-Match Powerup Loadout Interface (UC-12)

## Purpose

Define externally visible behavior for viewing, saving, replacing, and recovering pre-match powerup loadouts for an upcoming multiplayer match.

## Roles

- `guest_user`: match participant role allowed to manage their own pre-match loadout.
- `registered_user`: authenticated match participant role with the same pre-match loadout behavior.
- `admin`: no privileged bypass for another participant's powerup loadout in this feature.

## Interfaces

### 1) Get Pre-Match Powerup Selection State

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/pre-match/powerups`
- **Caller Role**: owning participant session (`guest_user` or `registered_user`)

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `setupWindowState` (`open` | `locked` | `started`)
  - `selectionDataState` = `available`
  - `selectionLimit` (integer)
  - `defaultAtMatchStartIfUnconfirmed` = `no_powerups`
  - `currentConfirmedLoadout` (object or `null`)
    - `selectedPowerupIds` (array)
    - `selectionCount` (integer)
    - `isIntentionalEmpty` (boolean)
    - `confirmedAt` (timestamp, nullable)
  - `currentSavedLoadoutMessage` (string)
  - `powerupOptions` (array)
    - item: `powerupId`, `displayName`, `description`, `availabilityState`, `selectable`, `unavailabilityReason`

#### Behavioral Guarantees
- `description` is a one-sentence strategic-use summary for each visible powerup.
- Mode-ineligible powerups remain visible with `availabilityState = mode_ineligible`.
- Normal selection is allowed only when `selectable = true`.
- `currentConfirmedLoadout` reflects only the latest successful confirmed loadout.
- `currentSavedLoadoutMessage` identifies whether the latest confirmed loadout is current or no loadout is currently saved.
- If `currentConfirmedLoadout` is `null` and the match starts, the participant begins with no powerups assigned.

### 1a) Pre-Match Selection Data Unavailable

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/pre-match/powerups`
- **Caller Role**: owning participant session (`guest_user` or `registered_user`)

#### Unavailable Response
- **Status**: `503 Service Unavailable`
- **Body**:
  - `matchId` (string)
  - `setupWindowState` (`open` | `locked` | `started`)
  - `selectionDataState` = `temporarily_unavailable`
  - `currentConfirmedLoadout` (object or `null`)
  - `confirmationAllowed` = `false`
  - `playerMessage` (string)

#### Behavioral Guarantees
- No current powerup options or rules are exposed as authoritative while `selectionDataState = temporarily_unavailable`.
- The player is told that pre-match powerup selection is temporarily unavailable until current data is restored or the setup window locks.
- Any previously confirmed loadout remains unchanged while selection data is unavailable.

### 2) Save or Replace Pre-Match Powerup Loadout

- **Method**: `PUT`
- **Path**: `/api/matches/{matchId}/pre-match/powerups/loadout`
- **Caller Role**: owning participant session (`guest_user` or `registered_user`)

#### Request Body
- `selectedPowerupIds` (array of strings; may be empty)

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `saveStatus` = `confirmed`
  - `loadoutId` (string)
  - `selectedPowerupIds` (array)
  - `selectionCount` (integer)
  - `isIntentionalEmpty` (boolean)
  - `replacedPreviousLoadout` (boolean)
  - `activeSavedChoice` = `true`
  - `confirmationMessage` (string)
  - `confirmedAt` (timestamp)

#### Behavioral Guarantees
- An empty array is accepted as an intentional empty loadout.
- Validation is performed using current setup-window state, current selection limit, and current powerup availability at confirmation time.
- If the request reuses the same `selectedPowerupIds` after a failed save, the system treats it as a retry of the same candidate loadout.
- If the request changes `selectedPowerupIds` after a failed save, the system treats it as a new candidate loadout and revalidates it before any save can succeed.
- If an earlier confirmed loadout exists and this save succeeds, the new confirmed loadout replaces it and becomes the only loadout eligible for match start.
- `confirmationMessage` identifies the newly confirmed loadout as the active saved choice.

### 3) Invalid Loadout Response

- **Status**: `422 Unprocessable Entity`
- **Body**:
  - `saveStatus` = `rejected_invalid_loadout`
  - `reasonCode` (`over_limit` | `contains_mode_ineligible`)
  - `selectionLimit` (integer)
  - `invalidPowerupIds` (array)
  - `currentConfirmedLoadout` (object or `null`)
  - `candidateLoadoutApplied` = `false`
  - `warningMessage` (string)

#### Behavioral Guarantees
- No invalid loadout is confirmed or activated.
- `invalidPowerupIds` identifies currently ineligible powerups when `reasonCode = contains_mode_ineligible`.
- Existing confirmed loadout, if any, remains unchanged.
- `warningMessage` explains why save was rejected in player-facing text.

### 4) Temporary Save Failure Response

- **Status**: `503 Service Unavailable`
- **Body**:
  - `saveStatus` = `manual_retry_required`
  - `automaticRetryCount` = `1`
  - `currentConfirmedLoadout` (object or `null`)
  - `currentConfirmedLoadoutRetained` (boolean)
  - `candidateLoadoutApplied` = `false`
  - `manualRetryAcceptsEditedSelection` = `true`
  - `nextStep` = `retry_manually`
  - `playerMessage` (string)

#### Behavioral Guarantees
- The service has already performed one automatic retry before returning this response.
- The unsaved candidate loadout is not treated as confirmed or active.
- If a prior confirmed loadout exists, it remains the active match-start candidate until another save succeeds or the match begins.
- Manual retry reuses the same `PUT` interface while `setupWindowState = open`.
- Manual retry may resend the same `selectedPowerupIds` or submit an edited selection; either way, the submitted candidate is revalidated before save.
- `playerMessage` states whether an earlier confirmed loadout remains current or no loadout is currently saved.

### 5) Setup Window Locked Response

- **Status**: `409 Conflict`
- **Body**:
  - `saveStatus` = `setup_window_locked`
  - `currentConfirmedLoadout` (object or `null`)
  - `candidateLoadoutApplied` = `false`
  - `matchStartLoadoutStatus` (`latest_confirmed` | `prior_confirmed_retained` | `no_loadout`)
  - `nextStep` = `proceed_to_match_state`
  - `playerMessage` (string)

#### Behavioral Guarantees
- No new selection, replacement, or manual retry is accepted after the setup window locks.
- `matchStartLoadoutStatus` tells the player whether the match will begin with the latest confirmed loadout, an earlier retained confirmed loadout, or no loadout.
- If no confirmed loadout exists at this boundary, the participant proceeds toward match start with no powerups assigned.

## Access and Security Semantics

- Participant-scoped session ownership is mandatory for all endpoints.
- Non-participant, expired-session, inactive-session, or cross-match requests return authentication/access-denied errors.
- No additional secrets or privileged admin-only override paths are introduced by this feature.

## FR Traceability Annotations

- **FR-001 / FR-001a / FR-002 / FR-002a / FR-002b / FR-002c / FR-003 / FR-003a**: Pre-match powerup state retrieval, access control, visible option semantics, selection-data-unavailable behavior, accessible text-bearing responses, and empty-loadout support.
- **FR-004 / FR-005 / FR-006 / FR-011 / FR-012**: Confirmation-time validation, over-limit rejection, mode-ineligible rejection, revised-selection revalidation, and changed-eligibility handling.
- **FR-007 / FR-007a / FR-007b / FR-007c**: Match-scoped confirmed save plus replacement semantics where the last successful confirmation wins and is surfaced as the active saved choice.
- **FR-008 / FR-013 / FR-013a**: Authoritative match-start assignment, no-confirmed-loadout default behavior, and setup-window-lock outcome disclosure.
- **FR-009 / FR-009a / FR-009b / FR-009c / FR-010**: One automatic retry followed by manual retry guidance, same-candidate versus revised-candidate retry semantics, preserved earlier confirmed loadout on failed replacement save, and no false confirmation of unsaved or partial loadouts.

## Error Semantics

- Unauthorized or expired participant session: authentication/access-denied response.
- Temporarily unavailable current powerup options or rules during `GET`: selection-temporarily-unavailable response semantics.
- Unknown `matchId` or caller not aligned to the match participant: scoped not-found/access-denied response.
- Loadout mutation attempted after the setup window locks: setup-window-locked response semantics.

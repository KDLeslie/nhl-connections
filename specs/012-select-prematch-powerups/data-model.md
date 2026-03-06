# Data Model: Select Powerups Before a Match (UC-12)

## Entity: UpcomingMatchSetupSession

- **Description**: Participant-specific setup context for an upcoming multiplayer match before gameplay begins.
- **Fields**:
  - `matchId` (string, unique within active match domain)
  - `participantId` (string)
  - `participantRole` (enum: `guest_user`, `registered_user`)
  - `matchMode` (string)
  - `setupWindowState` (enum: `open`, `locked`, `started`)
  - `selectionDataState` (enum: `available`, `temporarily_unavailable`)
  - `selectionLimit` (integer)
  - `currentConfirmedLoadoutId` (string, nullable)
  - `matchStartLoadoutRecordId` (string, nullable)
  - `defaultAtMatchStartIfUnconfirmed` (enum: `no_powerups`)
  - `updatedAt` (timestamp)
- **Validation Rules**:
  - Only the participant aligned to `participantId` can modify loadout state while `setupWindowState = open`.
  - Once `setupWindowState` becomes `locked` or `started`, no new save or manual retry is accepted.
  - `selectionDataState = temporarily_unavailable` means current powerup options or rules cannot be trusted, so no new confirmation may succeed until `selectionDataState = available` or the setup window is no longer open.
  - `defaultAtMatchStartIfUnconfirmed` must remain `no_powerups` for this feature.

## Entity: PowerupCatalogOption

- **Description**: A pre-match powerup choice displayed to the participant for the current upcoming match.
- **Fields**:
  - `powerupId` (string, unique)
  - `displayName` (string)
  - `description` (string)
  - `availabilityState` (enum: `available`, `mode_ineligible`)
  - `selectable` (boolean)
  - `unavailabilityReason` (string, nullable)
  - `lastEvaluatedAt` (timestamp)
- **Validation Rules**:
  - `description` must be a one-sentence summary of the powerup's strategic use.
  - `availabilityState = mode_ineligible` options remain visible in the selection view.
  - `selectable = true` only when `availabilityState = available`.
  - `unavailabilityReason` must be populated when `availabilityState = mode_ineligible`.
  - Confirmation-time validation must reevaluate availability even if the option was previously displayed as selectable.

## Entity: MatchPowerupLoadout

- **Description**: Match-scoped set of powerups a participant intends to carry into the upcoming match.
- **Fields**:
  - `loadoutId` (string, unique)
  - `matchId` (string)
  - `participantId` (string)
  - `selectedPowerupIds` (array of strings)
  - `selectionCount` (integer)
  - `loadoutState` (enum: `draft`, `confirmed`, `superseded`, `active_at_match_start`)
  - `isIntentionalEmpty` (boolean)
  - `confirmedAt` (timestamp, nullable)
  - `supersededByLoadoutId` (string, nullable)
- **Validation Rules**:
  - `selectionCount` must equal the number of values in `selectedPowerupIds`.
  - `selectionCount` must be `<= selectionLimit` from the linked `UpcomingMatchSetupSession`.
  - `selectedPowerupIds` may be empty only when the participant intentionally confirms an empty loadout.
  - Only the newest confirmed loadout without `supersededByLoadoutId` may become `active_at_match_start`.
  - `superseded` loadouts must never become active at match start.

## Entity: LoadoutValidationResult

- **Description**: Deterministic validation outcome for a candidate powerup selection.
- **Fields**:
  - `validationId` (string, unique)
  - `matchId` (string)
  - `participantId` (string)
  - `candidatePowerupIds` (array of strings)
  - `validationState` (enum: `valid`, `over_limit`, `contains_mode_ineligible`, `selection_data_unavailable`, `setup_window_locked`)
  - `invalidPowerupIds` (array of strings)
  - `messageText` (string)
  - `evaluatedAt` (timestamp)
- **Validation Rules**:
  - `validationState = valid` only when the setup window is open, `selectionDataState = available`, the selection count is within `selectionLimit`, and every candidate powerup is currently available.
  - `invalidPowerupIds` must be populated for `contains_mode_ineligible` outcomes and empty otherwise.
  - `messageText` must explain the validation outcome in player-facing text.
  - `setup_window_locked` is terminal for the related save attempt and cannot transition to `valid` without a new open setup session.

## Entity: LoadoutSaveAttempt

- **Description**: Save lifecycle for a candidate loadout, including automatic retry and manual retry requirements.
- **Fields**:
  - `saveAttemptId` (string, unique)
  - `matchId` (string)
  - `participantId` (string)
  - `candidateLoadoutId` (string)
  - `priorConfirmedLoadoutId` (string, nullable)
  - `retrySourceAttemptId` (string, nullable)
  - `automaticRetryCount` (integer)
  - `saveState` (enum: `initial_attempt`, `auto_retrying`, `confirmed`, `manual_retry_required`, `failed_window_locked`)
  - `playerMessage` (string)
  - `firstAttemptAt` (timestamp)
  - `resolvedAt` (timestamp, nullable)
  - `resultingConfirmedLoadoutId` (string, nullable)
- **Validation Rules**:
  - `automaticRetryCount` must never exceed `1`.
  - `saveState = manual_retry_required` is allowed only while the linked setup session remains `open`.
  - `resultingConfirmedLoadoutId` is populated only for `confirmed` save attempts.
  - If a manual retry reuses the prior selection unchanged, the later retry may keep the same `candidateLoadoutId`.
  - If a player edits the loadout after a failed save, the revised selection must create a new candidate loadout and a new save attempt whose `retrySourceAttemptId` points to the failed attempt.
  - If `priorConfirmedLoadoutId` exists and the save attempt does not reach `confirmed`, the prior confirmed loadout remains active.
  - `playerMessage` must state whether the candidate loadout was saved, an earlier confirmed loadout remains current, or no loadout is currently saved.
  - Unsaved candidate loadouts must never be referenced as the active match-start loadout.

## Entity: MatchStartLoadoutRecord

- **Description**: Reviewable record of which confirmed loadout, if any, became the player's official starting loadout when match setup locked or gameplay started.
- **Fields**:
  - `recordId` (string, unique)
  - `matchId` (string)
  - `participantId` (string)
  - `appliedLoadoutId` (string, nullable)
  - `startingLoadoutStatus` (enum: `latest_confirmed`, `prior_confirmed_retained`, `no_loadout`)
  - `sourceSaveAttemptId` (string, nullable)
  - `messageText` (string)
  - `recordedAt` (timestamp)
- **Validation Rules**:
  - `appliedLoadoutId` must be populated for `latest_confirmed` and `prior_confirmed_retained`, and must be empty for `no_loadout`.
  - `messageText` must explain which loadout outcome will apply at match start.
  - Only one `MatchStartLoadoutRecord` may exist per `matchId` + `participantId`.

## Relationships

- `UpcomingMatchSetupSession` 1:N `PowerupCatalogOption`.
- `UpcomingMatchSetupSession` 1:N `MatchPowerupLoadout`.
- `UpcomingMatchSetupSession` 1:N `LoadoutValidationResult`.
- `UpcomingMatchSetupSession` 1:0..1 `MatchStartLoadoutRecord`.
- `MatchPowerupLoadout` 1:N `LoadoutSaveAttempt`.
- `MatchPowerupLoadout` 0..1:1 `MatchStartLoadoutRecord`.
- `LoadoutSaveAttempt` N:1 `UpcomingMatchSetupSession`.

## State Transitions

### Setup session lifecycle
- `open -> locked` when match setup transitions the participant into final match-start preparation.
- `locked -> started` when gameplay begins for the participant.

### Loadout lifecycle
- `draft -> confirmed` when validation succeeds and save completes.
- `confirmed -> superseded` when a newer confirmed loadout replaces it while the setup window is still open.
- `confirmed -> active_at_match_start` when the match starts and no newer confirmed loadout supersedes it.
- `draft` never becomes `active_at_match_start` without first becoming `confirmed`.

### Save attempt lifecycle
- `initial_attempt -> confirmed` when the first save succeeds.
- `initial_attempt -> auto_retrying -> confirmed` when the automatic retry succeeds.
- `initial_attempt|auto_retrying -> manual_retry_required` when the automatic retry is exhausted and the setup window is still open.
- `manual_retry_required -> confirmed` when a later manual retry succeeds while the setup window is open.
- `initial_attempt|auto_retrying|manual_retry_required -> failed_window_locked` when the setup window locks before a successful save.

### Match-start record lifecycle
- `pending -> recorded` when the setup window locks or gameplay starts and the system records whether the player enters with the latest confirmed loadout, an earlier retained confirmed loadout, or no loadout.

## Data Lifecycle Rules

- Pre-match powerup selection, validation, save-attempt, and setup-window records are session-domain match-setup data.
- Match-start loadout records are retained as reviewable match-setup outcomes for dispute resolution and post-match inspection under existing session-domain retention policy.
- SQLite ownership for identity/profile/social/leaderboard data remains unchanged.
- Neo4j ownership for NHL player graph and teammate-validation data remains unchanged.

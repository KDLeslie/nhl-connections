# Contract: Real NHL Connection Validation Interface (UC-35)

## Purpose

Define externally visible behavior for active-match connection validation grounded in real NHL game participation, including canonical identity resolution, evidence-backed acceptance, unsupported-connection rejection, and temporary validation-unavailable handling within the shared submission endpoint.

## Roles

- `registered_user`: submit connection moves and receive validation outcomes in active matches.
- `guest_user`: submit connection moves and receive validation outcomes in active matches.
- `admin`: access operational review of validation evidence references when authorized review tooling requires it.

## Interfaces

### 1) Submit Connection Move

- **Method**: `POST`
- **Path**: `/api/matches/{matchId}/submissions`
- **Caller Role**: active participant (`registered_user` or `guest_user`) with valid session

#### Request Body
- `submissionId` (string)
- `turnId` (string)
- `submittedPlayerText` (string)

#### Request Policy Rules
- Validation is server-authoritative.
- Submitted player names must resolve to one canonical player identity before final validation.
- Qualifying teammate overlap exists only when both players appeared in the same regular season or playoff NHL game for the same team.
- Acceptance requires candidate evidence retrieval followed by NHL game-record verification.
- Accepted gameplay evidence is persisted and exposed as one deterministic `team + season + gameType` context derived from the qualifying NHL game records.

#### Accepted Response
- **Status**: `202 Accepted`
- **Body**:
  - `submissionId` (string)
  - `validationStatus` = `accepted`
  - `canonicalPlayerId` (string)
  - `turnAdvanced` = `true`
  - `stateChanged` = `true`
  - `evidenceSummary` (object, required)
    - `teamId` (string)
    - `teamDisplayName` (string, optional)
    - `seasonLabel` (string)
    - `gameType` (`regular_season` | `playoff`)
    - `evidenceSource` = `derived_from_nhl_game_records`

#### Rejected No-Evidence Response
- **Status**: `409 Conflict`
- **Body**:
  - `submissionId` (string)
  - `validationStatus` = `rejected_no_evidence`
  - `canonicalPlayerId` (string)
  - `turnAdvanced` = `false`
  - `stateChanged` = `false`
  - `reasonCode` = `no_qualifying_teammate_overlap`
  - `message` (string; clear invalid-connection feedback with retry guidance)

#### Ambiguous Identity Response
- **Status**: `200 OK`
- **Body**:
  - `submissionId` (string)
  - `validationStatus` = `ambiguous`
  - `turnAdvanced` = `false`
  - `stateChanged` = `false`
  - `disambiguation` (object)
    - `candidates` (array)
    - `expiresAt` (timestamp)

#### Validation Unavailable Response
- **Status**: `503 Service Unavailable`
- **Body**:
  - `submissionId` (string)
  - `validationStatus` = `validation_unavailable`
  - `turnAdvanced` = `false`
  - `stateChanged` = `false`
  - `reasonCode` = `nhl_validation_temporarily_unavailable`
  - `retryContext`
    - `retryMode` = `auto_retry_then_manual`
    - `stateExpectation` = `match_progress_unchanged`
  - `message` (string; temporary-unavailable guidance stating that match progress is unchanged and the player may resubmit after recovery)

### 2) Real-Time Validation Result Event

- **Channel**: `match/{matchId}/submission-feedback`
- **Event**: `submission_validation_result`
- **Recipients**: active match participants that must converge on the same authoritative validation outcome
- **Payload**:
  - `submissionId` (string)
  - `participantId` (string)
  - `validationStatus` (`accepted` | `rejected` | `ambiguous` | `validation_unavailable`)
  - `canonicalPlayerId` (string, optional)
  - `turnAdvanced` (boolean)
  - `stateChanged` (boolean)
  - `errors` (array, optional for rejected)
  - `disambiguation` (object, optional for ambiguous)
  - `evidenceSummary` (object, optional for accepted)
  - `retryContext` (object, optional for unavailable)

### 3) Validation Evidence Review

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/submissions/{submissionId}/evidence-reference`
- **Caller Role**: submitting participant; `admin` for approved operational review

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `submissionId` (string)
  - `validationStatus` = `accepted`
  - `acceptedPlayerId` (string)
  - `teamId` (string)
  - `teamDisplayName` (string, nullable)
  - `seasonLabel` (string)
  - `gameType` (`regular_season` | `playoff`)
  - `evidenceSource` = `derived_from_nhl_game_records`
  - `recordedAt` (timestamp)

## Policy Rules

- Accepted submissions must include one auditable evidence reference.
- No-evidence, ambiguous, and validation-unavailable outcomes must not mutate authoritative match progression.
- Validation-unavailable outcomes must fail closed and never accept unverified moves.
- The same teammate-overlap rule applies to every submission in the match.
- Real-time validation-result payloads must reflect the authoritative final outcome for each submission attempt.

## Behavioral Guarantees

- Players receive deterministic accepted or non-accepted validation outcomes for every submission attempt.
- Accepted moves are grounded in real NHL game evidence, not inferred or fabricated links.
- Ambiguous identities never produce guessed acceptance results.
- Temporary outages do not corrupt match state and allow retry after recovery.

## Error Semantics

- Unauthorized or invalid-session submissions return explicit authorization/session errors.
- Malformed request bodies return explicit request-validation errors.
- Unknown `submissionId` on evidence-review requests returns a scoped not-found error.

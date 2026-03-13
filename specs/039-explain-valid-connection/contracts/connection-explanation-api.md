# Contract: Connection Explanation Interface (UC-39)

## Purpose

Define externally visible behavior for showing accepted-connection explanations, including live turn-result display, additional supporting-record review, post-validation explanation-failure transparency, and history consistency.

## Roles

- `registered_user`: view live and historical accepted explanations for matches they participate in.
- `guest_user`: view live and historical accepted explanations for matches they participate in.
- `admin`: access operational review paths for explanation issues when authorized.

## Interfaces

### 1) Live Accepted Connection Explanation Event

- **Supports**: `FR-001`, `FR-001a`, `FR-001b`, `FR-001c`, `FR-002`, `FR-004`, `FR-004a`, `FR-004b`, `FR-004c`, `FR-009`, `FR-010`, `FR-011`, `FR-012`, `FR-014`, `FR-014a`, `FR-015`

- **Channel**: `match/{matchId}/accepted-connection`
- **Event**: `accepted_connection_explanation`
- **Recipients**: all active match participants in the authoritative match session
- **Trigger**: a connection submission is accepted and its primary explanation context is finalized
- **Precondition**: the backend has retrieved the selected supporting evidence record for the accepted submission, or has produced a post-validation explanation warning because complete retrieval could not be completed

#### Payload
- `submissionId` (string)
- `turnId` (string)
- `acceptedPlayerId` (string)
- `primaryExplanation` (object)
  - `explanationText` (string, nullable)
  - `teamId` (string, nullable)
  - `teamDisplayName` (string, nullable)
  - `seasonLabel` (string, nullable)
  - `gameType` (`regular_season` | `playoff`, nullable)
  - `completenessStatus` (`complete` | `incomplete`)
  - `missingFields` (array of `team` | `season` | `game_type` | `explanation_text`, optional)
- `additionalSupportingRecordCount` (integer)
- `transparencyWarning` (string, optional; required when explanation is incomplete or unavailable)
- `historyRecorded` (boolean, fixed: `true`)
- `nextTurnReady` (boolean, fixed: `true`)

#### Policy Rules
- Payload is server-authoritative and identical for all active match participants.
- `primaryExplanation` reflects the selected primary supporting record only.
- Required explanation context is shared team, season, and game type whenever available.
- The explanation payload reuses the same persisted `team + season + gameType` gameplay evidence context derived from NHL game-level source data.
- Missing fields must remain null or explicitly unresolved; they must not be guessed.
- `transparencyWarning` must state that the connection remains accepted when explanation details are incomplete or unavailable.
- For incomplete explanations, `transparencyWarning` must identify the missing required fields.
- For unavailable explanations, `transparencyWarning` must state that detailed explanation text could not be produced after acceptance.

### 2) Retrieve Additional Supporting Records

- **Supports**: `FR-007`, `FR-008`, `FR-008a`, `FR-008b`, `FR-008c`, `FR-008d`, `FR-014b`

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/submissions/{submissionId}/connection-explanations/supporting-records`
- **Caller Role**: active match participant for live-match review, authorized match participant after completion, or approved `admin` review path

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `submissionId` (string)
  - `acceptedPlayerId` (string)
  - `primaryExplanation` (object)
    - `explanationText` (string, nullable)
    - `teamDisplayName` (string, nullable)
    - `seasonLabel` (string, nullable)
    - `gameType` (`regular_season` | `playoff`, nullable)
    - `completenessStatus` (`complete` | `incomplete`)
  - `supportingRecords` (array)
    - `teamDisplayName` (string, nullable)
    - `seasonLabel` (string, nullable)
    - `gameType` (`regular_season` | `playoff`, nullable)
    - `explanationText` (string, nullable)

#### Not Found / Unauthorized Rules
- Unknown `submissionId` within the caller’s match scope returns a scoped not-found error.
- Non-participants and unauthorized sessions receive explicit authorization/session errors.
- Accepted connections with no additional supporting records return `200 OK` with an empty `supportingRecords` array, and clients may omit the review affordance.
- Retrieval of additional supporting records should satisfy the same 1-second normal-operation responsiveness target used for live explanation review surfaces.

### 3) Retrieve Historical Connection Explanation

- **Supports**: `FR-003`, `FR-013`, `FR-013a`, `FR-014b`

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/history/{submissionId}/connection-explanation`
- **Caller Role**: authorized match participant, including after match completion, or approved `admin` review path
- **Behavior Rule**: the historical response must replay the stored accepted explanation snapshot and any warning context shown at acceptance time rather than recomputing a replacement explanation

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `submissionId` (string)
  - `acceptedPlayerId` (string)
  - `primaryExplanation` (object)
    - `explanationText` (string, nullable)
    - `teamDisplayName` (string, nullable)
    - `seasonLabel` (string, nullable)
    - `gameType` (`regular_season` | `playoff`, nullable)
    - `completenessStatus` (`complete` | `incomplete`)
    - `missingFields` (array of `team` | `season` | `game_type` | `explanation_text`, optional)
  - `transparencyWarning` (string, optional)
  - `additionalSupportingRecordCount` (integer)
  - `matchesLiveAcceptedSnapshot` (boolean, fixed: `true`)

## Policy Rules

- Accepted connections must persist one primary explanation snapshot for later historical replay.
- All active match participants receive the same authoritative live explanation context for an accepted submission.
- Additional supporting records are optional review data and do not alter the accepted outcome.
- Invalid submissions return rejection feedback and never use the accepted-connection explanation contract.
- Post-validation explanation failures create a transparency warning and issue record, but do not invalidate the accepted connection.
- Historical explanation retrieval must replay the stored snapshot shown at acceptance time, not a recomputed replacement.
- Additional-supporting-record and historical-explanation retrieval should each return within 1 second for at least 95% of normal-operation requests scoped to accepted connections with stored snapshots.

## Behavioral Guarantees

- Players can understand why a connection was accepted from the live result without leaving the match flow.
- Players can inspect additional supporting records without changing the accepted connection.
- Explanation failures are surfaced honestly and never converted into a rejected move.
- History review remains consistent with the live accepted result shown earlier in the match.

## Error Semantics

- Unauthorized or invalid-session explanation requests return explicit authorization/session errors.
- Requests for accepted-connection explanation data on submissions outside the caller’s authorized match scope return explicit not-found errors.
- Requests for additional supporting records on accepted connections with no extra records return an empty `supportingRecords` array rather than an error.

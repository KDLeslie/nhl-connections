# Contract: Connection Metadata Display Interface (UC-36)

## Purpose

Define externally visible behavior for showing team, season, and game-type metadata for accepted teammate connections, including live turn-result display, alternate valid-context review, incomplete-metadata transparency, and history consistency.

## Roles

- `registered_user`: view live and historical accepted-connection metadata for matches they participate in.
- `guest_user`: view live and historical accepted-connection metadata for matches they participate in.
- `admin`: access operational review paths for metadata-quality issues when authorized.

## Interfaces

### 1) Live Accepted Connection Metadata Event

- **Supports**: `FR-001`, `FR-002`, `FR-002a`, `FR-003`, `FR-003a`, `FR-008`, `FR-009`, `FR-010`, `FR-012`, `FR-014`, `FR-014a`

- **Channel**: `match/{matchId}/accepted-connection`
- **Event**: `accepted_connection_metadata`
- **Recipients**: all active match participants in the authoritative match session
- **Trigger**: a connection submission is accepted and its primary metadata context is finalized

#### Payload
- `submissionId` (string)
- `turnId` (string)
- `acceptedPlayerId` (string)
- `primaryMetadata` (object)
  - `teamId` (string, nullable)
  - `teamDisplayName` (string, nullable)
  - `seasonLabel` (string, nullable)
  - `gameType` (`regular_season` | `playoff`, nullable)
  - `completenessStatus` (`complete` | `incomplete`)
  - `missingFields` (array of `team` | `season` | `game_type`, optional)
- `alternateContextCount` (integer)
- `transparencyNotice` (string, optional; required when metadata is incomplete)
- `historyRecorded` (boolean, fixed: `true`)

#### Policy Rules
- Payload is server-authoritative and identical for all active match participants.
- `primaryMetadata` reflects the selected primary evidence context only.
- `primaryMetadata` is derived from qualifying NHL game-level source records but persisted as the accepted `team + season + gameType` gameplay context.
- Missing metadata fields must remain null or explicitly unresolved; they must not be guessed.
- `transparencyNotice` must state that the connection remains accepted and must identify the missing required metadata fields when any exist.

### 2) Retrieve Additional Valid Contexts

- **Supports**: `FR-005`, `FR-005a`, `FR-006`, `FR-006a`, `FR-007`, `FR-013`, `FR-013a`

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/submissions/{submissionId}/connection-contexts`
- **Caller Role**: authorized match participant, including after match completion, or approved `admin` review path

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `submissionId` (string)
  - `acceptedPlayerId` (string)
  - `primaryMetadata` (object)
    - `teamId` (string, nullable)
    - `teamDisplayName` (string, nullable)
    - `seasonLabel` (string, nullable)
    - `gameType` (`regular_season` | `playoff`, nullable)
    - `completenessStatus` (`complete` | `incomplete`)
  - `alternateContexts` (array)
    - `teamId` (string)
    - `teamDisplayName` (string)
    - `seasonLabel` (string)
    - `gameType` (`regular_season` | `playoff`)

#### Not Found / Unauthorized Rules
- Unknown `submissionId` within the caller’s match scope returns a scoped not-found error.
- Non-participants and unauthorized sessions receive explicit authorization/session errors.
- Accepted connections with no additional valid contexts return `200 OK` with an empty `alternateContexts` array, and clients may omit the review affordance.

### 3) Retrieve Historical Connection Metadata

- **Supports**: `FR-003`, `FR-003a`, `FR-004`, `FR-011`, `FR-012`, `FR-013`, `FR-013a`

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/history/{submissionId}/connection-metadata`
- **Caller Role**: authorized match participant, including after match completion, or approved `admin` review path

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `submissionId` (string)
  - `acceptedPlayerId` (string)
  - `primaryMetadata` (object)
    - `teamId` (string, nullable)
    - `teamDisplayName` (string, nullable)
    - `seasonLabel` (string, nullable)
    - `gameType` (`regular_season` | `playoff`, nullable)
    - `completenessStatus` (`complete` | `incomplete`)
    - `missingFields` (array of `team` | `season` | `game_type`, optional)
  - `transparencyNotice` (string, optional)
  - `alternateContextCount` (integer)
  - `matchesLiveAcceptedSnapshot` (boolean, fixed: `true`)

## Policy Rules

- Accepted connections must persist one primary metadata snapshot for later historical replay.
- All active match participants receive the same authoritative live metadata context for an accepted submission.
- Additional valid contexts are optional review data and do not alter the accepted outcome.
- Incomplete metadata must create a transparency notice and review flag, but must not invalidate the accepted connection.
- Historical metadata retrieval must replay the stored snapshot shown at acceptance time, not a recomputed replacement.
- The primary metadata snapshot remains stable across live display, reconnect or resync replay, additional-context review, and history retrieval unless an explicit correction workflow is defined elsewhere.

## Behavioral Guarantees

- Players can understand why a connection was accepted from the live result without leaving the match flow.
- Players can inspect alternate valid contexts without changing the accepted connection.
- Missing metadata is surfaced honestly and never replaced with fabricated values.
- History review remains consistent with the live accepted result shown earlier in the match.

## Error Semantics

- Unauthorized or invalid-session metadata requests return explicit authorization/session errors.
- Requests for accepted-connection metadata on submissions outside the caller’s authorized match scope return explicit not-found errors.
- Requests for alternate contexts on accepted connections with no additional valid contexts return an empty `alternateContexts` array rather than an error.

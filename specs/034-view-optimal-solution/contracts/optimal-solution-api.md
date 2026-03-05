# Contract: Optimal Solution View Interface (UC-34)

## Purpose

Define externally visible behavior for viewing optimal solution for completed solo games, including owner-scoped access control, unavailable semantics, and cancel/close behavior.

## Roles

- `guest_user`: solo player role allowed to view owned completed-game optimal solutions.
- `registered_user`: authenticated player role allowed to view owned completed-game optimal solutions.
- `admin`: no privileged cross-owner bypass defined in this feature scope.

## Interfaces

### 1) Get Optimal Solution for Completed Solo Game

- **Method**: `GET`
- **Path**: `/api/practice/single-player/completed-games/{completedGameId}/optimal-solution`
- **Caller Role**: owning player session (`guest_user` or `registered_user`)

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `completedGameId` (string)
  - `solutionStatus` = `available`
  - `startPlayer` (object: `playerId`, `displayName`)
  - `endPlayer` (object: `playerId`, `displayName`)
  - `optimalPath` (ordered array)
    - step item: `sequenceIndex`, `playerId`, `displayName`
  - `minimumStepCount` (integer)
  - `displayLatencyMs` (integer)

#### Behavioral Guarantees
- `optimalPath` is valid and minimum-length for the completed game’s start/end pair.
- Adjacent path pairs satisfy teammate validation constraints.
- Path includes both start and end players.
- Repeated requests for unchanged completed game remain valid and minimum-length.
- `displayLatencyMs` is required for each successful available-solution response and is counted toward FR-015 policy evaluation when request scope is eligible.

### 2) Unavailable Optimal Solution Response

- **Status**: `409 Conflict`
- **Body**:
  - `completedGameId` (string)
  - `solutionStatus` = `unavailable`
  - `message` (string)
  - `showSolution` = `false`

#### Behavioral Guarantees
- No partial or misleading optimal path payload is returned.
- Player receives clear unavailable feedback while remaining in stable review flow.

### 3) Temporary Retrieval Failure Response

- **Status**: `503 Service Unavailable`
- **Body**:
  - `completedGameId` (string)
  - `solutionStatus` = `temporary_unavailable`
  - `message` (string)
  - `nextStep` = `retry_manually`
  - `retryEligible` = `true`
  - `showSolution` = `false`

#### Behavioral Guarantees
- Temporary retrieval interruption is distinguished from generic unavailable outcomes.
- Response instructs manual retry and supports recoverable retry flow.

### 4) Ownership-Denied Response (Non-Owned Completed Game)

- **Status**: `403 Forbidden`
- **Body**:
  - `completedGameId` (string)
  - `solutionStatus` = `access_denied`
  - `errorCode` = `ownership_denied`
  - `message` (string)
  - `pathContentDisclosed` = `false`
  - `pathMetadataDisclosed` = `false`

#### Behavioral Guarantees
- Ownership-denied responses MUST NOT include `optimalPath`, `minimumStepCount`, `startPlayer`, `endPlayer`, `solutionId`, or equivalent path metadata fields.
- Ownership-denied responses MUST expose denial-only fields and MUST NOT leak path content or path metadata.

### 5) Close/Cancel Optimal Solution View

- **Method**: `POST`
- **Path**: `/api/practice/single-player/completed-games/{completedGameId}/optimal-solution/close`
- **Caller Role**: owning player session (`guest_user` or `registered_user`)

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `completedGameId` (string)
  - `solutionStatus` = `closed`
  - `stateChanged` = `false`
  - `message` (string)

#### Behavioral Guarantees
- Closing/canceling optimal-solution view does not mutate completed-game results.
- Pre-display cancel path returns to prior state without solution payload display.

## FR-015 Conformance Policy Semantics

- FR-015 conformance is evaluated over rolling windows of at least 300 in-scope requests.
- In-scope requests are owner-authorized, existing completed-game retrieval requests that return `solutionStatus = available` under normal operation.
- Normal operation excludes simulated outages, fault injection, and intentional network impairment.
- A window is conformant when at least 95% of in-scope requests satisfy `displayLatencyMs <= 1000`.

## Access and Security Semantics

- Session ownership check is mandatory for all endpoints.
- Non-owned `completedGameId` requests return the explicit ownership-denied schema defined above with mandatory non-disclosure fields.
- No additional secret material is introduced by this feature.

## FR Traceability Annotations

- **FR-001 / FR-001a / FR-001b / FR-001c**: Owned completed-game request scope, owner-only authorization, and ownership-denied non-disclosure semantics.
- **FR-002 / FR-003 / FR-004**: Retrieve and present ordered optimal path with endpoints.
- **FR-005 / FR-006 / FR-007**: Teammate-valid minimum-length optimality guarantees and tie handling.
- **FR-008 / FR-008a / FR-009**: Unavailable and temporary-unavailable semantics with non-misleading output.
- **FR-010 / FR-011 / FR-012 / FR-013**: Cancel/close lifecycle semantics with non-mutating behavior.
- **FR-014 / FR-015**: Clear ordered presentation and measurable display-latency target.

## Error Semantics

- Unauthorized/expired session: authentication error response.
- Non-owned completed game: explicit ownership-denied response with `pathContentDisclosed = false` and `pathMetadataDisclosed = false`.
- Completed game not found: scoped not-found response.
- Retrieval interruption: temporary-unavailable response with manual retry guidance.

# Contract: Matchmaking Concurrency and Capacity Control Interface (UC-41)

## Purpose

Define externally visible behavior for high-concurrency matchmaking, including deterministic duplicate handling, operational envelope guarantees, quantified capacity threshold/hysteresis behavior, queue-boundary precedence, outage retry guidance requirements, non-retry closure semantics, and quality-policy visibility.

## Roles

- `registered_user`: request matchmaking and receive assignment/queue/recovery feedback.
- `guest_user`: request matchmaking and receive assignment/queue/recovery feedback.
- `admin`: view operational summary and policy-quality outputs.

## Interfaces

### 1) Submit Matchmaking Request

- **Method**: `POST`
- **Path**: `/api/matchmaking/requests`
- **Caller Role**: `registered_user` or `guest_user` with valid session

#### Request Body
- `sessionId` (string)
- `requestedMode` (string)

#### Duplicate/Idempotency Semantics
- One active request per `playerId + sessionId`.
- Duplicate while canonical request is active: return canonical active request state.
- Duplicate while canonical request is terminalizing/terminal: return canonical terminal outcome and MUST NOT reopen or duplicate processing (FR-001b).

#### Success: Assigned Immediately
- **Status**: `201 Created`
- **Body**:
  - `requestId` (string)
  - `status` = `matched`
  - `matchId` (string)
  - `assignedAt` (timestamp)

#### Success: Queued
- **Status**: `202 Accepted`
- **Body**:
  - `requestId` (string)
  - `status` = `queued`
  - `queuePolicy` = `fifo`
  - `queuedAt` (timestamp)
  - `maxQueueWaitSeconds` = `300`
  - `message` (delay notice)

#### Temporary Unavailable
- **Status**: `503 Service Unavailable`
- **Body**:
  - `requestId` (nullable)
  - `status` = `failed`
  - `reason` = `matchmaking_temporarily_unavailable`
  - `retryRequired` = `true`
  - `retryWindowSeconds` = `300`
  - `message` (explicit retry guidance)

### 2) Poll Matchmaking Request Status

- **Method**: `GET`
- **Path**: `/api/matchmaking/requests/{requestId}`
- **Caller Role**: request owner or `admin`

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `requestId` (string)
  - `status` (`pending` | `queued` | `matched` | `expired` | `failed` | `closed_no_retry`)
  - `queuePosition` (integer, optional)
  - `expiresAt` (timestamp, optional)
  - `retryDeadlineAt` (timestamp, optional)
  - `eligibleForRetry` (boolean)
  - `matchId` (string, optional)
  - `failureReason` (string, optional)

### 3) Retry After Outage Recovery

- **Method**: `POST`
- **Path**: `/api/matchmaking/requests/{requestId}/retry`
- **Caller Role**: request owner

#### Rule
- Retry allowed only if request is non-terminal and within retry window; terminal/closed requests require fresh request creation (FR-014).

#### Success Response
- **Status**: `202 Accepted`
- **Body**:
  - `requestId` (string)
  - `status` (`pending` or `queued`)
  - `message` (retry accepted)

#### Retry Window Missed
- **Status**: `410 Gone`
- **Body**:
  - `requestId` (string)
  - `status` = `closed_no_retry`
  - `reason` = `retry_window_missed`
  - `message` = `Previous request closed; submit a new matchmaking request.`

### 4) Matchmaking Notification Event Stream

- **Transport**: server push channel
- **Channel**: `matchmaking/{playerId}/events`

#### Event Types
- `matchmaking_delay_notice`
- `matchmaking_retry_prompt`
- `matchmaking_expired`
- `matchmaking_assigned`
- `matchmaking_retry_window_closed`

#### Event: Retry Prompt (FR-010b)
- `eventType` = `matchmaking_retry_prompt`
- `requestId` (string)
- `occurredAt` (timestamp)
- `serviceRestored` = `true`
- `requiredAction` = `retry_matchmaking`
- `priorRequestEligibility` (`eligible_for_retry` | `ineligible_terminal`)
- `message` (string)

#### Event: Retry Window Closed (FR-010c)
- `eventType` = `matchmaking_retry_window_closed`
- `requestId` (string)
- `occurredAt` (timestamp)
- `requiredAction` = `submit_new_request`
- `message` (string)

### 5) Admin Operational Summary

- **Method**: `GET`
- **Path**: `/api/matchmaking/operational-summary`
- **Caller Role**: `admin`

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `availabilityMode` (`available` | `capacity_controlled` | `unavailable`)
  - `capacityTrigger` (`utilization_threshold` | `service_outage` | `none`)
  - `queueDepth` (integer)
  - `p95QueueWaitSeconds` (number)
  - `throttleRatePerMinute` (number)
  - `p95AssignmentLatencySeconds` (number)
  - `normalLoadFailureRatePercent` (number)
  - `normalLoadFailureRateLimitPercent` = `1.0`
  - `normalLoadFailureRateCompliant` (boolean)

### 6) Get Matchmaking Policy Profile

- **Method**: `GET`
- **Path**: `/api/matchmaking/policy-profile`
- **Caller Role**: `admin`

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `operationalEnvelope`:
    - `maxSimultaneousRequests` = `100`
    - `maxConcurrentActiveMatches` = `100`
  - `capacityPolicy`:
    - `entryUtilizationPercent` = `85`
    - `entryWindowSeconds` = `60`
    - `entryConsecutiveWindows` = `2`
    - `exitUtilizationPercent` = `70`
    - `exitWindowSeconds` = `60`
    - `exitConsecutiveWindows` = `2`
  - `queuePolicy`:
    - `order` = `fifo`
    - `expirySeconds` = `300`
    - `sameCycleBoundaryPrecedence` = `assignment_if_selected_before_expiry_evaluation`
  - `recoveryPolicy`:
    - `explicitRetryRequired` = `true`
    - `retryWindowSeconds` = `300`
    - `nonRetryClosure` = `closed_no_retry_then_fresh_request_required`
  - `precedencePolicy`:
    - `fairnessAndCorrectnessOverSpeed` = `true`
    - `retryOnlyForNonTerminalRequests` = `true`

## Policy Rules

- Declared operational envelope is contract-visible and normative (FR-004a).
- Capacity mode entry/exit thresholds and hysteresis are contract-visible and normative (FR-005b, FR-005c).
- Same-cycle expiry-versus-assignment precedence is explicit and deterministic (FR-008b).
- Retry guidance payload requirements are explicit and mandatory (FR-010b).
- Non-retry closure semantics and fresh-request requirement are explicit (FR-010c).
- Normal-load failure-rate constraint <=1% (excluding planned temporary unavailability) is contract-visible (FR-011a).
- Precedence hierarchy explicitly favors fairness/correctness over speed; retry applies only to non-terminal requests (FR-014).

## Error Semantics

- No silent drops: every request resolves to `matched`, `expired`, `failed`, or `closed_no_retry` with explicit feedback.
- Duplicate terminal-transition requests return terminal outcome and do not create new processing branches.
- Assignment/expiry boundary conflicts use explicit precedence rule defined in policy profile.

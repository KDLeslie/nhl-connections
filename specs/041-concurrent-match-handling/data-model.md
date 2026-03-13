# Data Model: Handle Many Concurrent Matches (UC-41)

## Entity: MatchmakingPolicyProfile

### Fields
- `policyId`: unique policy profile identifier.
- `maxSimultaneousRequests`: integer (`100`).
- `maxConcurrentActiveMatches`: integer (`100`).
- `capacityEntryUtilizationPercent`: integer (`85`).
- `capacityEntryConsecutiveWindowCount`: integer (`2`).
- `capacityEntryWindowSeconds`: integer (`60`).
- `capacityExitUtilizationPercent`: integer (`70`).
- `capacityExitConsecutiveWindowCount`: integer (`2`).
- `capacityExitWindowSeconds`: integer (`60`).
- `queueExpirySeconds`: integer (`300`).
- `postRecoveryRetryWindowSeconds`: integer (`300`).
- `normalLoadFailureRateLimitPercent`: number (`1.0`).

### Validation Rules
- Entry threshold must be greater than exit threshold to enforce hysteresis.
- Envelope fields are normative limits for overload policy activation.

## Entity: MatchmakingRequest

### Fields
- `requestId`: unique request identifier.
- `playerId`: request owner identifier.
- `sessionId`: active player session identifier.
- `submittedAt`: request submission timestamp.
- `status`: `pending`, `queued`, `matched`, `expired`, `failed`, `closed_no_retry`.
- `terminalizedAt`: terminal-state timestamp (`matched`, `expired`, `failed`, `closed_no_retry`).
- `expiryAt`: timestamp for queue expiry boundary.
- `recoveryRetryDeadlineAt`: timestamp for post-recovery retry deadline.
- `failureReason`: optional (`capacity_expired`, `service_unavailable`, `invalid_session`, `retry_window_missed`, `other`).
- `eligibilityState`: `eligible_for_retry`, `ineligible_terminal`.

### Validation Rules
- At most one active (`pending` or `queued`) request per `playerId + sessionId`.
- Duplicate arrival during terminal transition must return terminal outcome and must not create new active state (FR-001b).
- Requests in terminal states cannot re-enter active states.
- Non-retry after recovery deadline transitions to `closed_no_retry` with explicit fresh-request requirement.

## Entity: DuplicateResolutionRecord

### Fields
- `resolutionId`: unique identifier.
- `incomingRequestFingerprint`: duplicate detection key.
- `resolvedToRequestId`: canonical request reference.
- `resolutionType`: `active_idempotent` or `terminal_reflection`.
- `resolvedAt`: timestamp.

### Validation Rules
- `terminal_reflection` resolution requires canonical request in a terminal state.

## Entity: CapacityQueueEntry

### Fields
- `queueEntryId`: unique queue entry identifier.
- `requestId`: associated request.
- `enqueuedAt`: queue insertion timestamp.
- `queuePosition`: FIFO order index.
- `assignmentSelectedAt`: optional timestamp when selected for assignment.
- `dequeueReason`: `matched`, `expired`, `cancelled`.

### Validation Rules
- FIFO ordering by `enqueuedAt` then `queueEntryId` for deterministic tie-break.
- Same-cycle boundary: if `assignmentSelectedAt` occurs before expiry evaluation in the same cycle, assignment precedence applies (FR-008b).

## Entity: MatchmakingAvailabilityState

### Fields
- `stateId`: identifier for state snapshot.
- `mode`: `available`, `capacity_controlled`, `unavailable`.
- `enteredAt`: timestamp state started.
- `triggerType`: `utilization_threshold`, `service_outage`, `manual_override`.
- `entryWindowSamples`: utilization sample set for entry evaluation.
- `exitWindowSamples`: utilization sample set for exit evaluation.

### Validation Rules
- Enter `capacity_controlled` only when entry thresholds are satisfied for required consecutive windows.
- Exit `capacity_controlled` only when exit thresholds are satisfied for required consecutive windows.

## Entity: MatchmakingNotification

### Fields
- `notificationId`: unique notification identifier.
- `playerId`: recipient player.
- `requestId`: related request.
- `type`: `delay_notice`, `retry_prompt`, `expiry_feedback`, `unavailable_notice`, `retry_window_closed`.
- `serviceRestored`: boolean (required for `retry_prompt`).
- `requiredAction`: string (required for `retry_prompt`; expected `retry_matchmaking`).
- `priorRequestEligibility`: `eligible_for_retry`, `ineligible_terminal` (required for `retry_prompt`).
- `sentAt`: delivery timestamp.

### Validation Rules
- `retry_prompt` requires all FR-010b fields.
- `retry_window_closed` requires explicit fresh-request instruction.

## Entity: MatchSession

### Fields
- `matchId`: unique match identifier.
- `status`: `forming`, `active`, `paused`, `completed`, `cancelled`.
- `participantIds`: assigned players.

### Validation Rules
- Match state must remain isolated by `matchId`.

## Entity: MatchmakingReliabilitySnapshot

### Fields
- `snapshotId`: unique identifier.
- `windowType`: `normal_expected_load`.
- `requestFailureRatePercent`: measured percent.
- `plannedUnavailabilityExcluded`: boolean.
- `withinPolicy`: boolean.
- `capturedAt`: timestamp.

### Validation Rules
- `withinPolicy` true only when `requestFailureRatePercent <= 1.0` and exclusions are correctly applied.

## Entity: MatchmakingPrecedencePolicy

### Fields
- `precedenceId`: identifier.
- `fairnessOverSpeed`: boolean (`true`).
- `retryOnlyForNonTerminal`: boolean (`true`).
- `boundaryRule`: `assignment_precedes_expiry_if_selected_first_same_cycle`.

### Validation Rules
- Policy must be applied consistently to lifecycle and contract semantics.

## Relationships
- `MatchmakingPolicyProfile` governs `MatchmakingAvailabilityState`, `MatchmakingRequest`, and `MatchmakingReliabilitySnapshot` evaluation.
- `MatchmakingRequest` 1:0..1 `CapacityQueueEntry`.
- `MatchmakingRequest` 1:N `MatchmakingNotification`.
- `DuplicateResolutionRecord` references canonical `MatchmakingRequest`.
- `MatchmakingPrecedencePolicy` applies to duplicate resolution, queue boundary handling, and retry eligibility.

## State Transitions

### MatchmakingRequest State Machine
- `pending -> matched`: assignment succeeds.
- `pending -> queued`: capacity-controlled acceptance.
- `pending -> failed`: immediate rejection (for example unavailable/invalid session).
- `queued -> matched`: dequeued and assigned.
- `queued -> expired`: queue wait exceeded policy limit.
- `queued -> failed`: unrecoverable processing error.
- `failed (service_unavailable) -> pending|queued`: explicit retry within recovery window.
- `failed (service_unavailable) -> closed_no_retry`: retry window missed (FR-010c).
- `any terminal -> terminal_reflection`: duplicate request resolved to same terminal outcome (FR-001b).

### Availability State Machine
- `available -> capacity_controlled`: >=85% for two consecutive 60-second windows.
- `capacity_controlled -> available`: <70% for two consecutive 60-second windows.
- `available|capacity_controlled -> unavailable`: outage transition.
- `unavailable -> available`: service recovered; explicit retry flow active for delayed requests.

## Scale and Quality Envelope
- Supported envelope: up to 100 simultaneous requests and up to 100 active matches before overload policy behavior.
- Normal expected load quality: request failure rate <=1% excluding planned temporary unavailability windows.

# Data Model: Enforce Server-Authoritative Game State (UC-43)

## Entity: AuthoritativeMatchState

- **Description**: Canonical server-owned state for an active match.
- **Fields**:
  - `matchId` (string, unique)
  - `matchStatus` (enum: `forming`, `active`, `paused`, `completed`, `cancelled`)
  - `stateVersion` (integer, monotonic)
  - `turnOwnerParticipantId` (string)
  - `timerRemainingMs` (integer)
  - `scoreState` (object)
  - `updatedAt` (timestamp)
- **Validation Rules**:
  - `stateVersion` increments only on server-accepted valid actions.
  - No client-originated local mutation can directly modify authoritative state.

## Entity: ClientActionSubmission

- **Description**: A client-requested action intended to change game state.
- **Fields**:
  - `actionId` (string, unique)
  - `matchId` (string)
  - `participantId` (string)
  - `sessionId` (string)
  - `actionType` (string)
  - `payload` (object)
  - `submittedAt` (timestamp)
  - `fingerprint` (string)
- **Validation Rules**:
  - `participantId` and `sessionId` must correspond to an authorized active participant.
  - Submission payload must be schema-valid before gameplay-rule validation.

## Entity: ActionValidationOutcome

- **Description**: Server decision for a client action submission.
- **Fields**:
  - `outcomeId` (string, unique)
  - `actionId` (string)
  - `matchId` (string)
  - `status` (enum: `accepted`, `rejected_invalid`, `rejected_out_of_turn`, `rejected_suspicious`, `rejected_replay`, `rejected_unavailable`)
  - `reasonCode` (string)
  - `nextActionGuidance` (enum: `retry_allowed`, `retry_after_recovery`, `wait_for_turn`, `refresh_state`, `reauthenticate`, `blocked_for_security_review`)
  - `evaluatedAt` (timestamp)
- **Validation Rules**:
  - Only `accepted` outcomes can trigger authoritative state transitions.
  - Rejected outcomes must not mutate any authoritative state fields.
  - Rejected outcomes must include `nextActionGuidance`.

## Entity: ReplayProtectionWindow

- **Description**: Policy model for duplicate/replay submission rejection.
- **Fields**:
  - `policyId` (string, unique)
  - `replayWindowMs` (integer, fixed: 100)
  - `fingerprintScope` (enum: `match_player_action_payload`)
- **Validation Rules**:
  - Duplicate submissions with same fingerprint within `replayWindowMs` are classified `rejected_replay`.

## Entity: ConcurrentSubmissionResolutionPolicy

- **Description**: Deterministic processing policy for near-simultaneous submissions within the same match.
- **Fields**:
  - `policyId` (string, unique)
  - `orderingRule` (enum: `server_receive_time_then_ingress_sequence`)
  - `timestampSource` (enum: `serverReceivedAt`)
  - `tieBreaker` (enum: `ingressSequenceMonotonicAsc`)
  - `deterministicIsolationRule` (enum: `per_submission_outcome_no_rollback`)
- **Validation Rules**:
  - Submission evaluation order MUST use ascending `serverReceivedAt`; ties MUST use ascending `ingressSequence`.
  - Each submission outcome is evaluated against authoritative state as-of its deterministic processing position.
  - Accepted submissions can commit state; rejected submissions cannot trigger rollback side effects on committed valid actions.

## Entity: SuspiciousActionAuditRecord

- **Description**: Audit record for suspicious/tampered rejected submissions.
- **Fields**:
  - `auditId` (string, unique)
  - `actionId` (string)
  - `matchId` (string)
  - `participantId` (string)
  - `sessionId` (string)
  - `reasonCode` (string)
  - `recordedAt` (timestamp)
  - `severity` (enum: `normal`, `high`)
- **Validation Rules**:
  - Every `rejected_suspicious` outcome MUST create an audit record.
  - `severity=high` when threshold policy is met (5 suspicious submissions in 10 minutes per player/session).

## Entity: SuspiciousThresholdPolicy

- **Description**: Policy constants for high-severity suspicious event classification.
- **Fields**:
  - `policyId` (string, unique)
  - `highSeverityCountThreshold` (integer, fixed: 5)
  - `highSeverityWindowMinutes` (integer, fixed: 10)
  - `scope` (enum: `player_session`)
- **Validation Rules**:
  - Threshold evaluation uses rolling 10-minute window per `participantId + sessionId`.

## Entity: ReconnectResynchronizationSnapshot

- **Description**: Current authoritative state delivered to reconnecting clients.
- **Fields**:
  - `snapshotId` (string, unique)
  - `matchId` (string)
  - `stateVersion` (integer)
  - `statePayload` (object)
  - `generatedAt` (timestamp)
- **Validation Rules**:
  - Reconnecting client must receive snapshot before in-sync status is restored.

## Relationships

- `AuthoritativeMatchState` 1:N `ClientActionSubmission`.
- `ClientActionSubmission` 1:1 `ActionValidationOutcome`.
- `ActionValidationOutcome` 1:0..1 `SuspiciousActionAuditRecord`.
- `ReplayProtectionWindow` governs `ClientActionSubmission` duplicate evaluation.
- `ConcurrentSubmissionResolutionPolicy` governs deterministic ordering for `ClientActionSubmission` evaluation.
- `SuspiciousThresholdPolicy` governs `SuspiciousActionAuditRecord` severity classification.
- `AuthoritativeMatchState` 1:N `ReconnectResynchronizationSnapshot`.

## State Transitions

### Action Processing
- `submitted -> validated -> accepted -> applied -> broadcast`.
- `submitted -> validated -> rejected_invalid|rejected_out_of_turn|rejected_suspicious|rejected_replay`.
- `simultaneous_submissions -> deterministically_ordered -> per_submission_validated -> accepted_or_rejected`.

### Authoritative State Mutation
- `version_n -> version_n+1` only after `accepted` action outcome.
- `rejected_*` outcomes keep state version unchanged.

### Reconnect Flow
- `client_disconnected -> server_state_continues`.
- `client_reconnected -> snapshot_delivered -> client_in_sync`.

## Data Lifecycle Rules

- Action outcomes and suspicious audit records remain available for operational review windows.
- Authoritative state snapshots are runtime session-domain artifacts used for live sync and reconnect.
- Identity/profile data ownership remains in SQLite; NHL graph validation ownership remains in Neo4j.

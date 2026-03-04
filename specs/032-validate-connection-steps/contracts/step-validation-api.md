# Contract: Step Validation Interface (UC-32)

## Purpose

Define externally visible behavior for recognized-player step submission, teammate-rule-profile-aware validation, clear feedback outcomes, and cancellation handling in solo connection challenges.

## Roles

- `guest_user`: primary solo player for challenge and step submission.
- `registered_user`: authenticated solo player with identical step-validation behavior.
- `admin`: no privileged gameplay submission path in this feature.

## Interfaces

### 1) Get Active Solo Challenge State

- **Method**: `GET`
- **Path**: `/api/practice/single-player/{challengeId}`
- **Caller Role**: challenge owner (`guest_user` or `registered_user`)

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `challengeId` (string)
  - `status` (`active` | `completed` | `abandoned`)
  - `currentPlayer` (object: `playerId`, `displayName`)
  - `acceptedChain` (array of player objects)
  - `activeRuleProfile` (object)
    - `ruleProfileId` (string)
    - `profileName` (string)
    - `profileDescription` (string)
  - `submissionUiState` (object)
    - `submitEnabled` (boolean)
    - `cancelEnabled` (boolean)

#### Policy Guarantees
- Active challenge rule profile is returned at challenge start and remains available during submission flow.
- Canonical rule term for this interface is **active challenge rule profile**; legacy "active match rule profile" wording maps to the same policy object.
- If baseline UC/AT wording implies uniform teammate rules, the bound active challenge rule profile takes precedence; if no alternate profile is assigned, the default baseline profile applies.
- Current player and accepted chain reflect authoritative state only.

### 2) Submit Connection Step

- **Method**: `POST`
- **Path**: `/api/practice/single-player/{challengeId}/submissions`
- **Caller Role**: challenge owner (`guest_user` or `registered_user`)

#### Request Body
- `selectedPlayerId` (string; recognized NHL player identity)

#### Request Policy Rules
- Submission is accepted only for recognized player identities.
- Validation applies the active challenge rule profile.
- At most one authoritative outcome is produced per submission.
- Retry-window boundary semantics: authoritative validation results received at or before 2000ms from dependency-unavailable detection determine final outcome; results received after that boundary cannot override a finalized `temporary_unavailable` outcome.

#### Accepted Response
- **Status**: `200 OK`
- **Body**:
  - `submissionOutcome` = `accepted`
  - `fromPlayerId` (string)
  - `toPlayerId` (string)
  - `currentPlayer` (object)
  - `acceptedChain` (array)
  - `feedbackType` = `valid_step`
  - `feedbackMessage` (string)
  - `feedbackLatencyMs` (integer)

#### Invalid Connection Response
- **Status**: `422 Unprocessable Entity`
- **Body**:
  - `submissionOutcome` = `rejected_invalid_connection`
  - `fromPlayerId` (string)
  - `toPlayerId` (string)
  - `feedbackType` = `invalid_step`
  - `feedbackMessage` (string)
  - `nextStep` = `submit_different_player`
  - `progressUnchanged` = `true`
  - `feedbackLatencyMs` (integer)

#### Player Selection Invalid Response
- **Status**: `400 Bad Request`
- **Body**:
  - `submissionOutcome` = `rejected_unrecognized_player`
  - `feedbackType` = `invalid_step`
  - `feedbackMessage` (string)
  - `nextStep` = `select_recognized_player`
  - `progressUnchanged` = `true`

#### Dependency Unavailable Response
- **Status**: `503 Service Unavailable`
- **Body**:
  - `submissionOutcome` = `temporary_unavailable`
  - `retryWindowMs` = `2000`
  - `feedbackType` = `temporary_unavailable`
  - `feedbackMessage` (string)
  - `nextStep` = `manual_resubmit`
  - `progressUnchanged` = `true`
  - `feedbackLatencyMs` (integer)
  - `retryWindowClosed` (boolean; `true` when response finalizes at boundary)

#### Behavioral Guarantees
- At least 95% of finalized submissions in normal operation include `feedbackLatencyMs <= 1000`.
- Submission outcomes must match authoritative teammate-data results under active challenge rule profile.
- Invalid, temporary-unavailable, and canceled paths do not mutate `currentPlayer` or `acceptedChain`.
- A submission finalized as `temporary_unavailable` at retry-window expiry remains final; late authoritative results (arriving after the 2-second boundary) MUST NOT mutate outcome or state.

### 3) Cancel In-Progress Step Entry

- **Method**: `POST`
- **Path**: `/api/practice/single-player/{challengeId}/submissions/cancel`
- **Caller Role**: challenge owner (`guest_user` or `registered_user`)

#### Request Body
- optional draft context only (`draftId`, nullable)

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `submissionOutcome` = `canceled`
  - `validationExecuted` = `false`
  - `progressUnchanged` = `true`
  - `message` (string)

## FR Traceability Annotations

- **FR-001/FR-001a**: Recognized-player gated submission path.
- **FR-002/FR-002a/FR-003**: Rule-profile-aware teammate validation and acceptance criteria.
- **FR-004**: Accepted step advances current player and accepted chain.
- **FR-005/FR-006/FR-007**: Invalid-connection rejection with unchanged progress and corrective guidance.
- **FR-008**: Consecutive independent submission processing.
- **FR-009/FR-010**: Cancel endpoint semantics with no validation execution.
- **FR-011**: Outcome alignment to authoritative teammate data under active challenge rule profile.
- **FR-012**: Clear accepted/rejected feedback payloads.
- **FR-013**: Unrecognized-player rejection semantics.
- **FR-014**: Feedback latency target reflected in response timing fields and guarantees.
- **FR-015/FR-015a/FR-016**: Temporary dependency retry cap, boundary-precedence rule, and manual resubmission outcome.
- **FR-017**: Active rule-profile visibility in challenge state response.
- **Terminology and Rule Precedence (spec.md §Terminology and Rule Precedence)**: Contract policy uses canonical "active challenge rule profile" naming and explicit baseline-versus-bound-profile precedence.

## Error Semantics

- Unauthorized or cross-session challenge access returns authorization/session errors.
- Unknown `challengeId` returns scoped not-found/access-denied response.
- Submission attempted when challenge is not `active` returns invalid-state conflict response.

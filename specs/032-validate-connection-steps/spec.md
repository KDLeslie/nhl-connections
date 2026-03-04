# Feature Specification: Validate Each Step of Connection

**Feature Branch**: `[032-validate-connection-steps]`  
**Created**: 2026-03-04  
**Status**: Draft  
**Input**: User description: "Each feature should come from a single user story. Each feature should have its own Git branch, following the naming convention as follows: `XXX-description-of-branch`, where XXX is the use case number. For each use case provided in the folders, please create the specification from the Use Case (in `UCs`) and the acceptance tests (in `ATs`). Please do this for UC-32. Branch starts with 032."

## Clarifications

### Session 2026-03-04

- Q: How should unrecognized/non-NHL player input be handled during step submission? → A: Block submit until a recognized player is selected; unrecognized input is not submitted for validation.
- Q: What validation-feedback latency target should apply? → A: Show accept/reject feedback within 1 second for at least 95% of submissions in normal operation.
- Q: How should temporary teammate-data unavailability be handled during validation? → A: Auto-retry validation for up to 2 seconds, then show temporary-unavailable feedback and require manual resubmission.
- Q: Which teammate eligibility rule should validation use? → A: Teammate eligibility rules differ per match.
- Q: How should the active teammate-rule profile be communicated to players? → A: Show the active teammate-rule profile clearly at challenge start and keep it visible during step submission.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Validate Correct Step (Priority: P1)

As a solo player, I can submit a next player and get immediate confirmation when the submitted player is a valid teammate connection so I can continue solving the challenge with confidence.

**Why this priority**: Core gameplay depends on correct step validation and progression.

**Independent Test**: Start an active challenge, submit a known valid teammate step, and verify validation success and chain progression.

**Acceptance Scenarios**:

1. **Given** an active challenge with current player `P`, **When** the player submits `T` and `P` and `T` were teammates, **Then** the system confirms the step as valid and allows continued play.
2. **Given** an active challenge with valid chain `P0 -> P1 -> P2`, **When** the player submits `P1` then `P2`, **Then** each step is validated independently and chain progression updates after each accepted step.

---

### User Story 2 - Reject Incorrect Step Without Progress Loss (Priority: P1)

As a solo player, I can see when a step is invalid and keep my existing accepted chain unchanged so I do not lose or corrupt valid progress.

**Why this priority**: Preventing false progression is required for fair and accurate puzzle outcomes.

**Independent Test**: Submit a known invalid teammate step from an active challenge and verify rejection feedback with no change to current player or chain.

**Acceptance Scenarios**:

1. **Given** an active challenge with current player `P`, **When** the player submits `X` and `P` and `X` were never teammates, **Then** the step is marked invalid, the player is notified, and progress remains unchanged.
2. **Given** an invalid submission is rejected, **When** the player submits a valid teammate `T` for the same current player, **Then** the valid step is accepted and progression resumes from the unchanged prior state.

---

### User Story 3 - Cancel Submission Cleanly (Priority: P2)

As a solo player, I can cancel an in-progress step entry before final submit so the game state remains unchanged when I decide not to continue that submission.

**Why this priority**: Cancel behavior reduces accidental submissions and preserves user control.

**Independent Test**: Begin entering a step, cancel before final submission, and verify no validation outcome or state change occurs.

**Acceptance Scenarios**:

1. **Given** an active challenge and an in-progress step entry, **When** the player cancels before final submit, **Then** the system ends that submission attempt without validating and without changing current player or chain.

### Edge Cases

- Submitted player is recognized but identical to the current player; the step is rejected and progress remains unchanged.
- Duplicate rapid submits of the same invalid step produce only one rejection outcome and no chain progression.
- Player entry does not match a recognized NHL player; submission control remains unavailable until a recognized player is selected.
- Teammate data is temporarily unavailable; the system retries within the 2-second window and, if still unavailable at boundary, returns temporary-unavailable feedback with explicit manual-resubmission guidance while keeping state unchanged.
- Consecutive invalid submissions do not alter the accepted chain or advance the current player.
- Cancel is triggered immediately before final submit; no validation feedback is shown.

## Requirements *(mandatory)*

### Assumptions

- This feature applies to solo practice challenge sessions only.
- Teammate validity is determined by authoritative NHL teammate relationship records using the rule profile assigned to the active challenge.
- If no alternate rule profile is assigned before challenge start, the default rule profile uses same-team overlapping-season teammate eligibility (UC-32/AT-32 baseline).
- A rejected or canceled submission never changes accepted chain state.
- Player-facing feedback is shown for accepted and rejected submissions within the same active challenge context.

### Dependencies

- An authoritative NHL player identity source is available to resolve recognized player selection.
- Authoritative NHL teammate relationship data is available for submitted player-pair validation.
- An active solo challenge session context exists before submission or cancel actions are evaluated.

### Terminology and Rule Precedence

- Canonical term for rule configuration is **active challenge rule profile** (formerly referred to as "active match rule profile").
- The active challenge rule profile MUST be selected and displayed before the first finalized submission of a challenge.
- The selected active challenge rule profile MUST remain unchanged for that challenge's active lifetime.
- When UC/AT baseline wording implies a single uniform teammate rule, the clarified per-challenge rule-profile policy takes precedence; if no alternate profile is assigned, the default baseline profile (same-team overlapping-season teammate eligibility) applies.
- **Normal operation** for latency measurements means finalized submissions processed without simulated dependency outages or injected fault conditions, while authenticated challenge-owner traffic is handled under the standard UC-32 validation workload in the test environment.

### Functional Requirements

- **FR-001**: The system MUST allow a solo player in an active challenge to submit a next-player step from the current player.
- **FR-001a**: The system MUST allow final submission only when the selected next player is recognized as a valid NHL player identity from the authoritative NHL player identity source.
- **FR-002**: The system MUST validate each submitted step against teammate relationship data for the current player and submitted player.
- **FR-002a**: The system MUST apply the teammate-eligibility rule profile assigned to the active challenge when determining whether a step is valid.
- **FR-003**: The system MUST accept a submitted step only when the submitted player is a legitimate teammate connection for the current player.
- **FR-004**: For each accepted step, the system MUST append the submitted player to the accepted chain in order and set that player as the new current player.
- **FR-005**: The system MUST return outcome `rejected_invalid_connection` when the submitted player is not a legitimate teammate connection for the current player.
- **FR-006**: For each non-accepted outcome (`rejected_invalid_connection`, `rejected_unrecognized_player`, `temporary_unavailable`, or `canceled`), the system MUST keep the current player and accepted chain unchanged.
- **FR-007**: When a step is rejected, the system MUST notify the player that the step is invalid and instruct the player to submit a different player.
- **FR-008**: The system MUST support validating multiple consecutive submissions in one active challenge and evaluate each submission independently.
- **FR-009**: The system MUST allow the player to cancel an in-progress submission before final submit.
- **FR-010**: If a submission is canceled before final submit, the system MUST end that attempt with outcome `canceled` without running validation.
- **FR-011**: Validation outcomes for known valid and known invalid teammate pairs MUST match authoritative teammate relationship data under the active challenge rule profile.
- **FR-012**: The system MUST show objective feedback content: accepted outcomes include a positive confirmation plus progression confirmation (`currentPlayer`/chain advanced), and rejected or temporary-unavailable outcomes include rejection reason category, explicit next-step guidance, and unchanged-state confirmation.
- **FR-012a**: Submission feedback payloads MUST include explicit fields `outcome`, `reasonCategory`, `nextStepGuidance`, and `stateChange` (`advanced` or `unchanged`) so contract tests can validate objective feedback semantics across accepted, rejected, temporary-unavailable, and canceled outcomes.
- **FR-013**: If player input is not recognized as an NHL player identity, the system MUST prevent submission and provide clear guidance to choose a recognized player; if an invalid identity still reaches validation request handling, the outcome MUST be `rejected_unrecognized_player`.
- **FR-014**: In normal operation, the system MUST present accepted/rejected step feedback within 1 second for at least 95% of finalized submissions.
- **FR-015**: If teammate data is temporarily unavailable, the system MUST retry validation for up to 2 seconds before returning outcome `temporary_unavailable`.
- **FR-015a**: The 2-second retry window starts at first dependency-unavailable detection for that submission; if authoritative validation result arrives at or before the 2-second boundary it MUST determine the final outcome, and results arriving after the boundary MUST NOT override a finalized `temporary_unavailable` outcome.
- **FR-016**: When temporary-unavailable is returned, the system MUST require manual resubmission after the finalized outcome.
- **FR-017**: The system MUST present the active challenge rule profile at challenge start and keep it visible during step submission.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: The feature MUST preserve separation of responsibilities between gameplay interaction flow, challenge state management, and teammate validation logic.
- **CR-002 (Data Boundaries)**: The feature MUST preserve ownership boundaries where account/profile ownership remains outside this scope and NHL teammate relationship validation remains in gameplay graph ownership.
- **CR-003 (Security)**: The feature MUST enforce challenge access according to active session context and MUST avoid exposing unrelated account/profile data during solo validation feedback.
- **CR-004 (Real-Time Integrity)**: The feature MUST ensure each submitted step receives one authoritative outcome and must not allow invalid or canceled submissions to alter accepted challenge state.
- **CR-005 (Testing and CI)**: The feature MUST include automated coverage for valid-step acceptance, invalid-step rejection, unchanged-state guarantees, cancel flow, and consecutive-step validation before merge.
- **CR-006 (Traceability)**: The feature MUST trace story and requirement coverage to `UCs/UC-32.md`, `SCs/SC-32.md`, and `ATs/AT-32.md`.
- **CR-007 (Documentation)**: The feature MUST update player-facing gameplay guidance describing valid-step confirmation, invalid-step handling, and canceled-submission behavior.

### Key Entities *(include if feature involves data)*

- **Active Challenge**: A solo session state containing current player, accepted chain, and challenge in-progress status.
- **Connection Step Submission**: A player-provided next-player candidate tied to the current player for a single validation attempt.
- **Step Validation Outcome**: Canonical submission outcomes are `accepted`, `rejected_invalid_connection`, `rejected_unrecognized_player`, `temporary_unavailable`, and `canceled`; each outcome has explicit feedback and state-change rules.
- **Teammate Relationship Record**: Authoritative evidence indicating whether two NHL players were teammates under challenge validation rules.

### Requirement-to-Validation Traceability

- **FR-001 / FR-001a / FR-013** map to **SC-007** and **Quickstart §2** for recognized-player submission gating and request validity.
- **FR-002 / FR-002a / FR-003 / FR-011** map to **SC-001**, **SC-006**, and **Quickstart §3/§4/§9** for authoritative teammate-validation correctness.
- **FR-004 / FR-008** map to **SC-001** and **SC-004** for ordered accepted-chain progression.
- **FR-005 / FR-006 / FR-007 / FR-012 / FR-012a** map to **SC-002** and **SC-005** for rejection outcomes, unchanged-state guarantees, and objective feedback quality.
- **FR-009 / FR-010** map to **SC-003** and **Quickstart §7** for cancel-without-validation behavior.
- **FR-014** maps to **SC-007** and **Quickstart §11** for latency target verification.
- **FR-015 / FR-015a / FR-016** map to **SC-008**, **SC-009**, and **Quickstart §10** for retry-window and boundary-precedence behavior.
- **FR-017** maps to **SC-010** and **Quickstart §1** for active rule-profile visibility.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In a test set of at least 200 known-valid submissions, 100% are accepted and allow continued chain building.
- **SC-002**: In a test set of at least 200 known-invalid submissions, 100% are rejected and 100% keep current player and accepted chain unchanged.
- **SC-003**: In a test set of at least 100 cancel-before-submit events, 100% end without validation outcome and without state change.
- **SC-004**: In a test set of at least 150 consecutive multi-step submissions, 100% of accepted steps update chain order correctly one step at a time.
- **SC-005**: In a moderated usability run with at least 20 solo players, at least 90% correctly identify from feedback whether their last step was accepted or rejected.
- **SC-006**: In acceptance verification against authoritative teammate data for known pairs, outcome agreement is 100%.
- **SC-007**: In a test set of at least 300 finalized submissions under normal operation (no simulated outages/fault injection), at least 95% show accept/reject feedback within 1 second.
- **SC-008**: In a test set of at least 100 simulated temporary teammate-data outages shorter than 2 seconds, at least 95% of submissions resolve automatically without user resubmission.
- **SC-009**: In a test set of at least 100 simulated temporary teammate-data outages longer than 2 seconds, 100% return temporary-unavailable feedback with no accepted-chain state change.
- **SC-010**: In a test set of at least 100 challenges with differing teammate-rule profiles, 100% display the active rule profile at challenge start and keep it visible throughout submission flow.

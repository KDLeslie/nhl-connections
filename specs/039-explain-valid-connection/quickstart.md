# Quickstart: Explain Why a Connection Is Valid (UC-39)

## Objective

Validate that accepted teammate connections show a human-readable explanation with shared team, season, and game type in live turn results, expose additional supporting records when present, surface post-validation explanation failures honestly, and replay the same explanation in match history.

## Preconditions

- Active multiplayer match session exists.
- A valid connection-validation flow is already available and can accept or reject a submission.
- Test data includes:
  - one accepted connection with complete explanation fields
  - one rejected connection
  - one accepted connection with multiple valid supporting records
  - one accepted connection whose explanation retrieval fails or returns incomplete details after validation
  - one match history view capable of retrieving prior accepted connections

## Validation Flow

### 1) Display explanation for accepted connection (AT-39-01)
1. Start from an active turn with a valid submitted connection.
2. Allow the server-authoritative validation flow to accept the move.

Expected:
- The system retrieves supporting evidence and formats a human-readable explanation.
- The explanation names the shared team, season, and game type used to justify the accepted move.
- The accepted turn result shows that explanation to all active match participants.
- The displayed explanation is stored for match history review.
- The match proceeds to the next turn using the accepted result.

### 2) Verify history snapshot creation
1. Retrieve the recorded history entry for the accepted submission.

Expected:
- Stored history explanation matches the live accepted explanation snapshot.
- History replay does not require recomputing a different primary explanation.

### 3) Confirm invalid submission does not show accepted explanation (AT-39-02)
1. Submit a connection that fails teammate validation.

Expected:
- The move is rejected.
- The system shows invalid-reason feedback.
- No accepted-connection explanation is displayed for the rejected move.

### 4) Review additional supporting records (AT-39-03)
1. Accept a connection with multiple valid supporting records.
2. Open the additional-supporting-record detail view for that accepted connection during the live match.

Expected:
- The default turn result shows one primary explanation.
- All active match participants can review additional supporting records on demand.
- Reviewing additional records does not change the accepted outcome or primary explanation.

### 5) Handle post-validation explanation failure transparently (AT-39-04)
1. Accept a connection whose validation succeeds.
2. Trigger explanation retrieval failure or incomplete explanation output after acceptance.

Expected:
- The connection remains accepted.
- If explanation text is unavailable, the transparency warning states that the move was accepted but detailed explanation text could not be produced.
- If explanation context is incomplete, the transparency warning identifies which required explanation fields are unavailable.
- The issue is recorded for correction.
- Match progression remains stable and advances normally after the accepted outcome.

### 6) SC-006 latency verification
1. Execute at least 300 accepted connections under normal operation with supporting evidence available.
2. Measure elapsed time from authoritative acceptance finalization to explanation availability in the live accepted payload.

Expected:
- At least 95% of accepted connections expose their explanation within 1 second.

### 7) SC-007 retrieval latency verification
1. Execute at least 200 additional-supporting-record and history-review requests for accepted connections with stored explanation snapshots under normal operation.
2. Measure elapsed time from request receipt to response availability for both retrieval paths.

Expected:
- At least 95% of additional-supporting-record and history-review requests return within 1 second.

## Traceability

- UC: `UCs/UC-39.md`
- SC: `SCs/SC-39.md`
- AT: `ATs/AT-39.md`
- Spec: `specs/039-explain-valid-connection/spec.md`
- Plan: `specs/039-explain-valid-connection/plan.md`
- Research: `specs/039-explain-valid-connection/research.md`
- Data model: `specs/039-explain-valid-connection/data-model.md`
- Contract: `specs/039-explain-valid-connection/contracts/connection-explanation-api.md`

## Automated Verification Mapping

- AT-39-01: `backend/tests/acceptance/connection-explanation.at-39.acceptance.test.js` (`AT-39-01`)
- AT-39-02: `backend/tests/acceptance/connection-explanation.at-39.acceptance.test.js` (`AT-39-02`)
- AT-39-03: `backend/tests/acceptance/connection-explanation.at-39.acceptance.test.js` (`AT-39-03`)
- AT-39-04: `backend/tests/acceptance/connection-explanation.at-39.acceptance.test.js` (`AT-39-04`)
- Contract suite: `tests/contract/test_connection_explanation_*.test.js`
- Integration suite: `tests/integration/test_connection_explanation_*.test.js`

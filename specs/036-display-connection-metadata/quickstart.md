# Quickstart: Display Connection Metadata (UC-36)

## Objective

Validate that accepted teammate connections show team, season, and game type in live turn results, expose additional valid contexts when present, surface incomplete metadata honestly, and replay the same metadata in match history.

## Preconditions

- Active multiplayer match session exists.
- A valid connection-validation flow is already available and can accept a submission.
- Test data includes:
  - one accepted connection with complete team/season/game-type metadata
  - one accepted connection with multiple valid metadata contexts
  - one accepted connection whose selected primary context is missing one or more metadata fields
  - one match history view capable of retrieving prior accepted connections

## Validation Flow

### 1) Display metadata for accepted connection (AT-36-01)
1. Start from an active turn with a valid submitted connection.
2. Allow the server-authoritative validation flow to accept the move.

Expected:
- The system selects supporting evidence and retrieves team, season, and game type.
- The accepted turn result shows the connection with that metadata.
- All active match participants receive the same live accepted metadata context.
- The displayed metadata is stored in match history.

### 2) Verify history snapshot creation
1. Retrieve the recorded history entry for the accepted submission.

Expected:
- Stored history metadata matches the live accepted metadata snapshot.
- History replay does not require recomputing a different primary context.

### 3) Review additional valid contexts (AT-36-02)
1. Accept a connection with multiple valid metadata contexts.
2. Open the additional-context detail view for that accepted connection.

Expected:
- The default turn result shows one primary metadata record.
- Additional valid contexts are retrievable on demand.
- Reviewing alternate contexts does not change the accepted outcome or primary context.

### 4) Handle incomplete metadata transparently (AT-36-03)
1. Accept a connection whose selected supporting record is missing one or more required metadata fields.
2. Observe live accepted feedback.

Expected:
- Connection remains accepted.
- Transparency notice indicates metadata is incomplete.
- Missing values are not fabricated.
- Data-quality review flag is recorded.

### 5) Replay the same metadata in history (AT-36-04)
1. Complete one or more additional turns after an accepted connection.
2. Open detailed match history for the earlier accepted connection.

Expected:
- History view shows the same primary team, season, and game type shown at acceptance time.
- If a transparency notice existed live, the historical view shows the same incomplete-context condition.

### 6) SC-005 latency verification
1. Execute at least 300 accepted connections under normal operation with complete metadata available.
2. Measure elapsed time from authoritative acceptance finalization to metadata availability in the live accepted payload.

Expected:
- At least 95% of accepted connections expose primary metadata within 1 second.

## Traceability

- UC: `UCs/UC-36.md`
- SC: `SCs/SC-36.md`
- AT: `ATs/AT-36.md`
- Spec: `specs/036-display-connection-metadata/spec.md`
- Plan: `specs/036-display-connection-metadata/plan.md`
- Research: `specs/036-display-connection-metadata/research.md`
- Data model: `specs/036-display-connection-metadata/data-model.md`
- Contract: `specs/036-display-connection-metadata/contracts/connection-metadata-api.md`

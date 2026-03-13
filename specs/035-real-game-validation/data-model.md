# Data Model: Validate Real NHL Connections (UC-35)

## Entity: ConnectionSubmission

- **Description**: A player's attempt to submit the next NHL player in an active connection chain.
- **Fields**:
  - `submissionId` (string, unique)
  - `matchId` (string)
  - `turnId` (string)
  - `participantId` (string)
  - `currentPlayerId` (string)
  - `submittedPlayerText` (string)
  - `submittedAt` (timestamp)
  - `status` (enum: `pending`, `accepted`, `rejected_no_evidence`, `blocked_ambiguous_identity`, `validation_unavailable`)
- **Validation Rules**:
  - Each submission has exactly one final outcome.
  - Only submissions in `pending` state may continue through identity resolution and evidence evaluation.

## Entity: CanonicalPlayerResolution

- **Description**: The authoritative identity-resolution result for a submitted player name before teammate validation proceeds.
- **Fields**:
  - `submissionId` (string, unique)
  - `submittedPlayerText` (string)
  - `resolutionStatus` (enum: `resolved`, `ambiguous_blocked`)
  - `canonicalPlayerId` (string, nullable)
  - `candidatePlayerIds` (array of string)
  - `resolvedAt` (timestamp)
- **Validation Rules**:
  - `canonicalPlayerId` is required when `resolutionStatus=resolved`.
  - `canonicalPlayerId` must be empty when `resolutionStatus=ambiguous_blocked`.
  - Validation against NHL evidence cannot proceed until `resolutionStatus=resolved`.

## Entity: TeammateEvidenceCandidate

- **Description**: Candidate NHL-game-based overlap evidence between the current player and the submitted canonical player.
- **Fields**:
  - `candidateId` (string, unique)
  - `submissionId` (string)
  - `currentPlayerId` (string)
  - `submittedCanonicalPlayerId` (string)
  - `teamId` (string)
  - `seasonLabel` (string)
  - `gameId` (string)
  - `gameType` (enum: `regular_season`, `playoff`)
  - `evidenceStatus` (enum: `candidate`, `qualifying`, `non_qualifying`)
- **Validation Rules**:
  - Only regular season and playoff NHL game records are eligible.
  - A candidate becomes `qualifying` only if both players appeared in the same NHL game for the same team.
  - Non-qualifying candidates cannot justify acceptance.

## Entity: ValidationEvidenceReference

- **Description**: The auditable reference recorded when a submission is accepted.
- **Fields**:
  - `evidenceReferenceId` (string, unique)
  - `submissionId` (string, unique)
  - `currentPlayerId` (string)
  - `acceptedPlayerId` (string)
  - `supportingTeamId` (string)
  - `supportingSeasonLabel` (string)
  - `supportingGameType` (enum: `regular_season`, `playoff`)
  - `evidenceSource` (enum, fixed: `derived_from_nhl_game_records`)
  - `recordedAt` (timestamp)
- **Validation Rules**:
  - Exactly one evidence reference is recorded for each accepted submission.
  - Evidence reference fields must correspond to one or more `qualifying` teammate evidence candidates.
  - `supportingTeamId + supportingSeasonLabel + supportingGameType` is the persisted gameplay evidence shape reused by metadata and explanation features.

## Entity: ValidationOutcome

- **Description**: The authoritative result of evaluating a connection submission.
- **Fields**:
  - `outcomeId` (string, unique)
  - `submissionId` (string, unique)
  - `outcome` (enum: `accepted`, `rejected_no_evidence`, `blocked_ambiguous_identity`, `validation_unavailable`)
  - `turnAdvanced` (boolean)
  - `stateChanged` (boolean)
  - `reasonCode` (string, nullable)
  - `evaluatedAt` (timestamp)
- **Validation Rules**:
  - `turnAdvanced=true` and `stateChanged=true` only when `outcome=accepted`.
  - Non-accepted outcomes must preserve authoritative match progression.
  - `reasonCode` is required for non-accepted outcomes.

## Entity: ValidationUnavailableRecord

- **Description**: The temporary-unavailable record produced when required NHL validation access cannot be completed.
- **Fields**:
  - `submissionId` (string, unique)
  - `dependencyName` (enum: `nhl_data_store`, `evidence_lookup_service`)
  - `availabilityStatus` (enum, fixed: `temporarily_unavailable`)
  - `retryAllowed` (boolean, fixed: true)
  - `stateExpectation` (enum, fixed: `match_progress_unchanged`)
  - `recordedAt` (timestamp)
- **Validation Rules**:
  - An unavailable record is required for every `validation_unavailable` outcome.
  - Unavailable outcomes must not include an accepted evidence reference.

## Entity: MatchProgressSnapshot

- **Description**: The authoritative match-state snapshot used to verify progression changes or unchanged-state guarantees.
- **Fields**:
  - `snapshotId` (string, unique)
  - `matchId` (string)
  - `turnId` (string)
  - `currentPlayerId` (string)
  - `chainStateHash` (string)
  - `capturedAt` (timestamp)
- **Validation Rules**:
  - Accepted outcomes produce a new authoritative snapshot after chain advancement.
  - Rejected, blocked, and unavailable outcomes require equivalent before/after progression state for the same submission.

## Relationships

- `ConnectionSubmission` 1:1 `CanonicalPlayerResolution`.
- `ConnectionSubmission` 1:0..* `TeammateEvidenceCandidate`.
- `ConnectionSubmission` 1:1 `ValidationOutcome`.
- `ConnectionSubmission` 1:0..1 `ValidationEvidenceReference` (required only when accepted).
- `ConnectionSubmission` 1:0..1 `ValidationUnavailableRecord` (required only when validation unavailable).
- `ConnectionSubmission` links to pre- and post-evaluation `MatchProgressSnapshot` records for state-integrity verification.

## State Transitions

### Submission lifecycle
- `pending -> accepted` when canonical identity resolves and qualifying evidence exists.
- `pending -> rejected_no_evidence` when canonical identity resolves but no qualifying evidence exists.
- `pending -> blocked_ambiguous_identity` when canonical identity cannot be resolved safely.
- `pending -> validation_unavailable` when required evidence access is temporarily unavailable.

### Evidence evaluation lifecycle
- Candidate teammate evidence is retrieved after canonical identity resolution.
- Each candidate is checked against NHL game participation records.
- One or more `qualifying` candidates may justify acceptance.
- No `qualifying` candidates results in `rejected_no_evidence`.

### Match progression lifecycle
- Accepted outcome advances the chain to the accepted player and records one evidence reference.
- Rejected, blocked, and unavailable outcomes preserve the current chain state and turn context.

## Data Lifecycle Rules

- Submission, resolution, evidence-candidate, outcome, unavailable, and progression-snapshot records are session-domain runtime data.
- SQLite ownership for identity/profile/social/leaderboard data remains unchanged.
- Neo4j ownership for NHL player graph and gameplay validation evidence remains unchanged.

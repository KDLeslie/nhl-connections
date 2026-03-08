# Data Model: Maintain Player ELO Rating (UC-25)

## Entity: CompetitiveRatingEnsureRequest

- **Description**: A player-scoped request to ensure a persistent ELO exists before or during an eligible competitive context.
- **Fields**:
  - `requestId` (string, unique)
  - `requestingRole` (enum: `registered_user`, `guest_user`)
  - `accountId` (string, nullable; required for `registered_user`)
  - `requestedContext` (enum: `competitive_profile`, `ranked_queue`, `ranked_match`)
  - `requestedAt` (timestamp)
  - `requestOutcome` (enum: `existing_rating`, `baseline_created`, `guest_restricted`, `temporary_unavailable`)
- **Validation Rules**:
  - `registered_user` requests require non-null `accountId`.
  - `guest_user` requests must not create or persist an ELO.
  - One request resolves to exactly one `requestOutcome`.

## Entity: CompetitiveRatingRecord

- **Description**: The persistent account-linked ELO value used for competitive comparison.
- **Fields**:
  - `competitiveRatingId` (string, unique)
  - `accountId` (string, unique)
  - `eloRating` (number)
  - `initializationSource` (enum: `baseline_assignment`, `existing_profile_value`)
  - `initializedAt` (timestamp)
  - `lastRetrievedAt` (timestamp)
- **Validation Rules**:
  - Each `accountId` may have at most one persistent competitive rating record.
  - `eloRating` must be present for every persisted record.
  - Existing `eloRating` values must be reused as-is during retrieval and must not be reset by the ensure flow.
  - If the record exists but required rating data is unreadable or missing, the feature must surface temporary unavailability and must not replace the record with a new baseline during UC-25 flows.

## Entity: CompetitiveRatingInitializationAttempt

- **Description**: The tracked attempt to create a first-time baseline ELO for a registered account that does not yet have one.
- **Fields**:
  - `attemptId` (string, unique)
  - `accountId` (string)
  - `requestedContext` (enum: `competitive_profile`, `ranked_queue`, `ranked_match`)
  - `attemptStatus` (enum: `pending`, `persisted`, `failed_temporary`)
  - `baselineValueApplied` (number, nullable)
  - `attemptedAt` (timestamp)
  - `resolvedAt` (timestamp, nullable)
- **Validation Rules**:
  - A `persisted` attempt must result in exactly one `CompetitiveRatingRecord`.
  - `failed_temporary` attempts must not create a durable duplicate or partial second rating record.
  - Concurrent attempts for the same `accountId` must resolve to one final persisted rating record.

## Entity: CompetitiveRatingAccessOutcome

- **Description**: The player-visible result of trying to access competitive rating data in a specific context.
- **Fields**:
  - `outcomeId` (string, unique)
  - `requestId` (foreign key to `CompetitiveRatingEnsureRequest`)
  - `availabilityStatus` (enum: `rating_available`, `guest_restricted`, `temporary_unavailable`)
  - `failureReason` (enum: `none`, `storage_unavailable`, `existing_record_invalid`, `guest_restricted`)
  - `contextAccessAllowed` (boolean)
  - `displayedEloRating` (number, nullable)
  - `messageCode` (enum: `NONE`, `ACCOUNT_REQUIRED`, `RANKING_TEMPORARILY_UNAVAILABLE`)
  - `generatedAt` (timestamp)
- **Validation Rules**:
  - `displayedEloRating` is required only when `availabilityStatus=rating_available`.
  - `contextAccessAllowed=false` is required for `temporary_unavailable` outcomes in `ranked_queue` or `ranked_match`.
  - `contextAccessAllowed=true` is allowed for `temporary_unavailable` outcomes in `competitive_profile` so the warning can still be shown.
  - `guest_restricted` outcomes must never include `displayedEloRating`.
  - `failureReason=existing_record_invalid` must not trigger a new baseline assignment through the ensure flow.

## Entity: CompetitiveRatingDisplayProjection

- **Description**: The normalized display data shown in one approved player-owned competitive context.
- **Fields**:
  - `projectionId` (string, unique)
  - `accountId` (string)
  - `displayContext` (enum: `competitive_profile`, `ranked_queue`, `ranked_match`)
  - `eloRating` (number, nullable)
  - `warningState` (enum: `none`, `temporary_unavailable`, `account_required`)
  - `capturedAt` (timestamp)
- **Validation Rules**:
  - `displayContext` is limited to the three approved contexts in the spec clarification.
  - Projections for the same `accountId` must show the same `eloRating` across contexts unless a separate rating-update feature changes the stored value.
  - `warningState=temporary_unavailable` or `account_required` must not be shown together with a newly confirmed persistent ELO.

## Entity: CompetitiveRatingOperationalEvent

- **Description**: Reviewable operational record for temporary-unavailable creation failures, unreadable existing-rating detection, and duplicate-initialization suppression.
- **Fields**:
  - `eventId` (string, unique)
  - `accountId` (string, nullable)
  - `eventType` (enum: `creation_temporarily_unavailable`, `existing_rating_invalid`, `duplicate_init_suppressed`)
  - `sourceContext` (enum: `competitive_profile`, `ranked_queue`, `ranked_match`)
  - `correlationRequestId` (string)
  - `occurredAt` (timestamp)
  - `metadata` (object, excludes secrets and full credentials)
- **Validation Rules**:
  - Events must not expose secrets or plaintext credentials.
  - `duplicate_init_suppressed` events may occur only when the final account state still resolves to one persistent ELO record.
  - Operational events must not change player-visible rating state by themselves.

## Relationships

- `CompetitiveRatingEnsureRequest` -> `CompetitiveRatingAccessOutcome`: one-to-one outcome per request.
- `CompetitiveRatingEnsureRequest` -> `CompetitiveRatingInitializationAttempt`: zero-or-one initialization attempt when no persistent ELO exists.
- `CompetitiveRatingRecord` -> `CompetitiveRatingInitializationAttempt`: one record may be created by one successful initialization attempt.
- `CompetitiveRatingRecord` -> `CompetitiveRatingDisplayProjection`: one-to-many across competitive profile, ranked queue, and active ranked match contexts.
- `CompetitiveRatingEnsureRequest` -> `CompetitiveRatingOperationalEvent`: zero-to-many reviewable operational events.

## State Transitions

### Ensure Request Flow
- `received` -> `existing_rating`
- `received` -> `baseline_created`
- `received` -> `guest_restricted`
- `received` -> `temporary_unavailable`

### Initialization Attempt Flow
- `pending` -> `persisted`
- `pending` -> `failed_temporary`
- `failed_temporary` -> `pending` -> `persisted`

### Context Access Flow
- `competitive_profile` -> `rating_available`
- `competitive_profile` -> `temporary_unavailable`
- `ranked_queue|ranked_match` -> `rating_available`
- `ranked_queue|ranked_match` -> `temporary_unavailable` with `contextAccessAllowed=false`
- `any approved context` -> `guest_restricted`
- `existing_record_invalid` -> `temporary_unavailable` without baseline overwrite

## Data Lifecycle Rules

- Persistent ELO records are durable account/profile data and remain owned by SQLite-backed identity/profile storage.
- Initialization attempts and access outcomes exist to coordinate first-time creation and user-visible feedback; they must not create multiple durable ELO records for the same account.
- Operational events exist for review and diagnosis of temporary-unavailable and duplicate-init conditions; they do not own ELO state and do not alter player-facing outcomes on their own.
- Competitive rating projections are player-facing views derived from the single persistent ELO record and do not independently own rating state.
- Neo4j ownership remains outside this model and continues to own NHL teammate graph validation for gameplay features unrelated to ELO persistence.

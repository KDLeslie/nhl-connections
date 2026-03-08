# Data Model: View Opponents' ELO in Match (UC-27)

## Entity: MatchParticipantRatingViewRequest

- **Description**: A player-scoped request to load rating context for the participants in one current pre-match room or active match.
- **Fields**:
  - `requestId` (string, unique)
  - `requestingRole` (enum: `registered_user`, `guest_user`)
  - `requestingParticipantId` (string, unique within match session)
  - `matchId` (string)
  - `matchPhase` (enum: `pre_match`, `in_match`)
  - `matchMode` (enum: `ranked`, `non_ranked`)
  - `privacyRestricted` (boolean)
  - `requestSource` (enum: `roster_open`, `panel_open`, `manual_retry`, `auto_retry`, `reconnect_reload`, `panel_refresh`)
  - `requestedAt` (timestamp)
  - `requestOutcome` (enum: `success`, `partial_success`, `temporary_unavailable`, `forbidden`)
- **Validation Rules**:
  - `requestingParticipantId` must belong to the `matchId`.
  - `requestOutcome=forbidden` is required when the caller lacks access to the current match roster.
  - One request resolves to exactly one `requestOutcome`.

## Entity: MatchParticipantRatingView

- **Description**: The player-visible rating context for one participant in the current match roster.
- **Fields**:
  - `viewId` (string, unique)
  - `requestId` (foreign key to `MatchParticipantRatingViewRequest`)
  - `participantId` (string)
  - `displayName` (string)
  - `ratingState` (enum: `exact_rating`, `provisional_unrated`, `rating_hidden`, `temporarily_unavailable`)
  - `stateLabelKey` (enum: `EXACT_RATING`, `PROVISIONAL_OR_UNRATED`, `RATING_HIDDEN`, `RATING_TEMPORARILY_UNAVAILABLE`)
  - `exactEloRating` (number, nullable)
  - `policyReason` (enum: `ranked_exact_display`, `non_ranked_restriction`, `privacy_restriction`, `no_established_rating`, `retrieval_temporarily_unavailable`)
  - `isCurrentRosterMember` (boolean)
  - `generatedAt` (timestamp)
- **Validation Rules**:
  - Every `ratingState` must map to exactly one canonical `stateLabelKey` so localized presentation keeps the same meaning across roster and participant-panel surfaces.
  - `exactEloRating` is required only when `ratingState=exact_rating`.
  - `ratingState=rating_hidden` must never include `exactEloRating`.
  - `ratingState=provisional_unrated` must never include `exactEloRating`.
  - `ratingState=temporarily_unavailable` must never include a guessed or cached exact value as current.
  - `isCurrentRosterMember` must be `true` for every participant returned to the client.

## Entity: MatchRatingVisibilityPolicyEvaluation

- **Description**: The policy result that determines whether a participant's rating should be shown exactly or restricted for a given request.
- **Fields**:
  - `policyEvaluationId` (string, unique)
  - `requestId` (foreign key to `MatchParticipantRatingViewRequest`)
  - `matchMode` (enum: `ranked`, `non_ranked`)
  - `privacyRestricted` (boolean)
  - `allowedDisplay` (enum: `exact_rating`, `rating_hidden`)
  - `evaluatedAt` (timestamp)
- **Validation Rules**:
  - `allowedDisplay=exact_rating` is allowed only when `matchMode=ranked` and `privacyRestricted=false`.
  - `allowedDisplay=rating_hidden` is required when `matchMode=non_ranked` or `privacyRestricted=true`.
  - Policy evaluation applies to the request as a whole, but participant state may still differ for provisional or temporarily unavailable participants.

## Entity: MatchParticipantRatingRetrievalAttempt

- **Description**: The tracked attempt to retrieve rating context for all current participants in the request scope.
- **Fields**:
  - `attemptId` (string, unique)
  - `requestId` (foreign key to `MatchParticipantRatingViewRequest`)
  - `attemptType` (enum: `initial`, `auto_retry`, `manual_retry`, `reconnect_reload`)
  - `attemptStatus` (enum: `in_progress`, `succeeded`, `partially_succeeded`, `failed_temporary`)
  - `retrySequenceNumber` (number, nullable)
  - `nextRetryDueAt` (timestamp, nullable)
  - `startedAt` (timestamp)
  - `resolvedAt` (timestamp, nullable)
  - `retryable` (boolean)
- **Validation Rules**:
  - `failed_temporary` attempts must keep the roster usable and permit later retry behavior.
  - `partially_succeeded` is valid only when at least one participant state can be shown and at least one participant remains `temporarily_unavailable`.
  - The first `auto_retry` attempt after a temporary failure must have `nextRetryDueAt` no more than 5 seconds after the failed attempt resolves.
  - Subsequent `auto_retry` attempts while the panel remains open must have `nextRetryDueAt` no more than 15 seconds after the previous failed retry resolves.
  - `reconnect_reload` attempts must reuse the same match-scoped access rules as the initial request.

## Entity: MatchParticipantRatingPanelState

- **Description**: The normalized panel or roster UI state shown to the requesting player after one retrieval attempt.
- **Fields**:
  - `panelStateId` (string, unique)
  - `requestId` (foreign key to `MatchParticipantRatingViewRequest`)
  - `panelAvailability` (enum: `loading`, `loaded`, `partial_success`, `temporarily_unavailable`)
  - `loadingVisible` (boolean)
  - `temporaryNoticeVisible` (boolean)
  - `autoRetryScheduled` (boolean)
  - `manualRetryAvailable` (boolean)
  - `retryControlsOperable` (boolean)
  - `noticeTextKey` (enum: `NONE`, `MATCH_PARTICIPANT_RATINGS_TEMPORARILY_UNAVAILABLE`)
  - `lastUpdatedAt` (timestamp)
- **Validation Rules**:
  - `loadingVisible=true` is required when `panelAvailability=loading`.
  - `temporaryNoticeVisible=true` is required when `panelAvailability=temporarily_unavailable` or `panelAvailability=partial_success`.
  - `autoRetryScheduled=true` and `manualRetryAvailable=true` are required for retryable temporary failures.
  - `retryControlsOperable=true` is required whenever `manualRetryAvailable=true`.
  - `noticeTextKey=MATCH_PARTICIPANT_RATINGS_TEMPORARILY_UNAVAILABLE` is required whenever `temporaryNoticeVisible=true`.
  - `panelAvailability=loaded` must not show a temporary-unavailable notice.

## Entity: MatchParticipantRatingOperationalEvent

- **Description**: Reviewable operational record for temporary retrieval failures, policy-application failures, and participant-alignment suppression incidents.
- **Fields**:
  - `eventId` (string, unique)
  - `matchId` (string)
  - `requestId` (string)
  - `eventType` (enum: `rating_retrieval_temporarily_unavailable`, `policy_application_failure`, `participant_alignment_suppressed`)
  - `affectedParticipantId` (string, nullable)
  - `occurredAt` (timestamp)
  - `metadata` (object, excludes secrets and hidden exact values)
- **Validation Rules**:
  - Operational events must not expose exact hidden ELO values or secrets.
  - `participant_alignment_suppressed` may occur only when the player-visible output still avoids attaching one participant's rating state to another participant.
  - Operational events must not change player-visible roster state by themselves.

## Relationships

- `MatchParticipantRatingViewRequest` -> `MatchRatingVisibilityPolicyEvaluation`: one policy evaluation per request.
- `MatchParticipantRatingViewRequest` -> `MatchParticipantRatingRetrievalAttempt`: one-to-many retrieval attempts across initial load, auto retry, manual retry, and reconnect reload.
- `MatchParticipantRatingViewRequest` -> `MatchParticipantRatingView`: one-to-many participant view items for the current roster members.
- `MatchParticipantRatingViewRequest` -> `MatchParticipantRatingPanelState`: one final panel state per request cycle.
- `MatchParticipantRatingViewRequest` -> `MatchParticipantRatingOperationalEvent`: zero-to-many reviewable operational events.

## State Transitions

### Request Flow
- `received` -> `success`
- `received` -> `partial_success`
- `received` -> `temporary_unavailable`
- `received` -> `forbidden`

### Retrieval Attempt Flow
- `in_progress` -> `succeeded`
- `in_progress` -> `partially_succeeded`
- `in_progress` -> `failed_temporary`
- `failed_temporary` -> `auto_retry|manual_retry|reconnect_reload` -> `succeeded|partially_succeeded|failed_temporary`

### Participant Rating State Flow
- `exact_rating`
- `provisional_unrated`
- `rating_hidden`
- `temporarily_unavailable`
- `temporarily_unavailable` -> `exact_rating|provisional_unrated|rating_hidden` after successful retry and policy re-evaluation

### Panel Availability Flow
- `loading`
- `loaded`
- `temporarily_unavailable`
- `temporarily_unavailable` -> `partial_success`
- `loading|temporarily_unavailable|partial_success` -> `loaded`

## Data Lifecycle Rules

- Persistent ELO records remain durable SQLite-backed account/profile data and are only read by this feature.
- Match participant rating view requests, retrieval attempts, and panel states are transient interaction artifacts used to coordinate the roster display for the current match session.
- Canonical state label keys and notice text keys exist so player-visible wording can remain meaning-stable across localization and accessibility surfaces without changing the underlying participant state semantics.
- Visibility-policy evaluation derives from current match mode and privacy restriction state and does not own persistent rating data.
- Operational events exist for review and diagnosis of temporary-unavailable retrieval, policy-application issues, and participant-alignment suppression; they do not own rating state and do not alter player-facing outcomes on their own.
- Neo4j ownership remains outside this model and continues to own NHL teammate graph validation for gameplay features unrelated to opponent ELO display.

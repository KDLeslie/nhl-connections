# Data Model: Show Opponent Powerup Usage (UC-16)

## Entity: OpponentPowerupUsageOutcome

- **Description**: The authoritative runtime record describing one successful opponent powerup use that other active participants are allowed to see.
- **Fields**:
  - `usageOutcomeId` (string, unique)
  - `matchId` (string)
  - `activationRequestId` (string, unique per successful powerup use)
  - `initiatingParticipantId` (string)
  - `powerupId` (string)
  - `effectSummary` (string)
  - `authoritativeStateVersion` (integer)
  - `sequenceNumber` (integer)
  - `createdAt` (timestamp)
- **Validation Rules**:
  - One successful activation request maps to exactly one `usageOutcomeId`.
  - `authoritativeStateVersion` must increase monotonically for accepted match outcomes.
  - `sequenceNumber` must be unique within the match and ordered by accepted outcome.
  - `effectSummary` must not disclose an exact remaining opponent powerup count.

## Entity: OpponentUsageDeliveryRecord

- **Description**: The participant-targeted delivery record for a successful opponent powerup usage outcome.
- **Fields**:
  - `deliveryRecordId` (string, unique)
  - `usageOutcomeId` (foreign key to `OpponentPowerupUsageOutcome`)
  - `recipientParticipantId` (string)
  - `recipientRole` (enum: `connected_opponent`, `reconnecting_opponent`)
  - `deliveryMode` (enum: `live_notice`, `reconnect_summary`)
  - `deliveryStatus` (enum: `pending`, `delivered`, `missed_due_to_disconnect`, `replaced_by_summary`)
  - `deliveredAt` (timestamp, nullable)
- **Validation Rules**:
  - `deliveryMode=live_notice` is allowed for every other active participant in the same match except the initiating player.
  - `deliveryMode=reconnect_summary` may exist only after `deliveryStatus=missed_due_to_disconnect`.
  - One participant receives at most one live notice and one reconnect summary for the same `usageOutcomeId`.

## Entity: ReconnectOpponentUsageSummary

- **Description**: The reconnect-time summary shown to a participant who missed a live opponent usage notice during a temporary disconnect.
- **Fields**:
  - `reconnectSummaryId` (string, unique)
  - `usageOutcomeId` (foreign key to `OpponentPowerupUsageOutcome`)
  - `recipientParticipantId` (string)
  - `summaryMessage` (string)
  - `authoritativeStateVersion` (integer)
  - `sequenceNumber` (integer)
  - `publishedAt` (timestamp)
- **Validation Rules**:
  - Each participant receives at most one reconnect summary per `usageOutcomeId`.
  - `authoritativeStateVersion` must match or exceed the linked usage outcome version.
  - `sequenceNumber` must equal the linked usage outcome ordering within the match.
  - `summaryMessage` must not disclose an exact remaining opponent powerup count.
  - A reconnect summary must preserve the same actor and effect meaning as the linked live notice.

## Entity: OpponentUsageReviewRecord

- **Description**: The non-live review record available for approved participant or admin review paths after a successful opponent powerup use.
- **Fields**:
  - `reviewRecordId` (string, unique)
  - `matchId` (string)
  - `usageOutcomeId` (foreign key to `OpponentPowerupUsageOutcome`)
  - `initiatingParticipantId` (string)
  - `powerupId` (string)
  - `reviewSummary` (string)
  - `authoritativeStateVersion` (integer)
  - `sequenceNumber` (integer)
  - `recordedAt` (timestamp)
- **Validation Rules**:
  - Each successful usage outcome maps to exactly one review record.
  - `reviewSummary` must remain consistent with the linked effect summary and reconnect summary.
  - `reviewSummary` must not disclose an exact remaining opponent powerup count.
  - `reviewSummary` must not recreate or imply a live notice when read through a non-live review path.
  - Review records are readable only through approved non-live review paths.

## Entity: ReceivingMatchViewProjection

- **Description**: The authoritative projection of the live match fields that must remain aligned with the opponent usage notice shown to receiving participants.
- **Fields**:
  - `usageOutcomeId` (foreign key to `OpponentPowerupUsageOutcome`)
  - `timerStateChanged` (boolean)
  - `turnStateChanged` (boolean)
  - `chainStateChanged` (boolean)
  - `availableActionsChanged` (boolean)
  - `projectedStateVersion` (integer)
- **Validation Rules**:
  - At least one changed-field flag must be `true` for each linked successful usage outcome.
  - `projectedStateVersion` must equal the linked `authoritativeStateVersion`.

## Entity: OpponentUsagePresentationVariant

- **Description**: The runtime presentation choice used by a receiving client for a successful opponent usage outcome.
- **Fields**:
  - `presentationVariantId` (string, unique)
  - `usageOutcomeId` (foreign key to `OpponentPowerupUsageOutcome`)
  - `recipientParticipantId` (string)
  - `variantType` (enum: `rich_notice`, `text_fallback`)
  - `headlineText` (string)
  - `effectText` (string)
  - `renderedAt` (timestamp, nullable)
- **Validation Rules**:
  - `text_fallback` must preserve opponent identity and gameplay effect information.
  - `headlineText` and `effectText` must not disclose an exact remaining opponent powerup count.
  - Presentation variants may differ in display style, but they must preserve the same initiating opponent identity, powerup identity, accepted effect meaning, and outcome order/version.
  - Each recipient must resolve to one final presentation variant per usage outcome.

## Relationships

- `OpponentPowerupUsageOutcome` -> `OpponentUsageDeliveryRecord`: one-to-many across receiving participants.
- `OpponentPowerupUsageOutcome` -> `ReconnectOpponentUsageSummary`: zero-or-many, one per reconnecting recipient who missed live delivery.
- `OpponentPowerupUsageOutcome` -> `OpponentUsageReviewRecord`: one-to-one non-live review record.
- `OpponentPowerupUsageOutcome` -> `ReceivingMatchViewProjection`: one-to-one authoritative view projection.
- `OpponentPowerupUsageOutcome` -> `OpponentUsagePresentationVariant`: one-to-many across receiving participants.

## State Transitions

### Delivery Status Flow
- `pending` -> `delivered`
- `pending` -> `missed_due_to_disconnect`
- `missed_due_to_disconnect` -> `replaced_by_summary`

### Presentation Flow
- `rich_notice`
- `text_fallback`

### Outcome Eligibility Flow
- successful activation accepted -> visible to opponents
- activation rejected -> no `OpponentPowerupUsageOutcome` created

## Data Lifecycle Rules

- Usage outcomes, delivery records, reconnect summaries, presentation variants, and view projections are match-scoped runtime records.
- Review records remain available only through approved non-live review paths already allowed for participants or admins.
- SQLite ownership remains outside this model and continues to own account, profile, social, and leaderboard data.
- Neo4j ownership remains outside this model and continues to own NHL relationship and validation data used before opponent-usage visibility is emitted.

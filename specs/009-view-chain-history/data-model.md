# Data Model: View Chain History

## Entities

### ChainEntry

- **entryId**: Unique identifier for the chain entry
- **matchId**: Match identifier the entry belongs to
- **orderIndex**: Position in the chain (0-based or 1-based, consistent across system)
- **playerId**: Canonical player identity
- **displayName**: Display name rendered in UI
- **submittedByParticipantId**: Participant identity that submitted the entry (optional)
- **submittedAt**: Timestamp when entry was accepted
- **validationDetailId**: Reference to optional validation detail (nullable)

### ChainState

- **matchId**: Match identifier
- **entries**: Ordered list of ChainEntry
- **version**: Monotonic server version for ordering and resync
- **lastUpdatedAt**: Timestamp of last server update

### ValidationDetail

- **validationDetailId**: Unique identifier
- **teamName**: Team overlap evidence (optional)
- **seasonRange**: Season/years evidence (optional)
- **gameType**: Game type evidence (optional)
- **source**: Evidence source label

### ChainViewState (client-side)

- **isCollapsed**: Whether older entries are collapsed
- **collapseThreshold**: Fixed threshold (50)
- **resyncStatus**: `idle` | `resyncing` | `error`
- **lastResyncAt**: Timestamp of last resync

## Relationships

- ChainState **contains** many ChainEntry items (ordered by orderIndex)
- ChainEntry **may reference** ValidationDetail when evidence is available

## Notes

- Chain state is server-authoritative and delivered via realtime updates or snapshot resync.
- ChainViewState is client-side UI state and is not persisted server-side.

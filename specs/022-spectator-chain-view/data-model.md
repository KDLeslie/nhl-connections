# Data Model: View Full Connection Chain as Spectator

## Entities

**Match Spectator Context**
- Fields: matchId, matchState (live or completed), restrictedMode (true or false), spectatorRole (guest_user or registered_user)
- Notes: Drives visibility rules for chain access during live play.

**Chain Entry**
- Fields: entryIndex, playerName, createdAt
- Validation: entryIndex is strictly increasing; playerName is non-empty.

**Chain Snapshot**
- Fields: matchId, entries (ordered list of Chain Entry), lastUpdatedAt, isAuthoritative
- Validation: entries are ordered by entryIndex with no gaps.

**Chain Link Evidence**
- Fields: entryIndex, teamName, season
- Validation: evidence is returned only on demand for a specific entryIndex.

**Spectator Chain View State**
- Fields: status (loading, ready, restricted, error, resyncing), lastSyncAt, errorMessage
- Notes: UI state only; does not affect match state.

## Relationships

- Match Spectator Context owns Chain Snapshot visibility rules.
- Chain Snapshot contains ordered Chain Entry records.
- Chain Link Evidence relates 1:1 to a Chain Entry by entryIndex.

## State Transitions

- Spectator Chain View State transitions: loading ? ready, loading ? error, ready ? resyncing ? ready, ready ? restricted, restricted ? ready (after match completion).

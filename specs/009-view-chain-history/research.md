# Research Decisions: View Chain History

## Decision 1: Realtime Transport and Snapshot Sync

- **Decision**: Use existing realtime transport for chain updates and a snapshot endpoint for resync.
- **Rationale**: Keeps chain state server-authoritative while allowing clients to recover from missed updates quickly.
- **Alternatives considered**: Polling-only updates (rejected due to lag); client-only diff repair (rejected due to integrity risk).

## Decision 2: Long-Chain Display Threshold

- **Decision**: Collapse or paginate entries beyond 50 items.
- **Rationale**: Balances readability and performance while keeping recent context visible.
- **Alternatives considered**: Unlimited list rendering (rejected due to UI/scroll performance risk); 30-item cap (rejected due to reduced context).

## Decision 3: Chain Visibility by Role

- **Decision**: All match participants, including spectators, can view chain history in read-only mode.
- **Rationale**: Supports fair play and shared context without granting gameplay actions.
- **Alternatives considered**: Current-turn only (rejected due to usability); players-only (rejected due to spectator context needs).

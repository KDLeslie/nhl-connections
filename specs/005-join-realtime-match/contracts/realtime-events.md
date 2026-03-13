# Realtime Events ???????: Join Match

**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\005-join-realtime-match\spec.md`

## Channel

- **Channel**: match session realtime channel (one per match)
- **Client role**: guest_user or registered_user

## Events

### Server -> Client

- **match.join.accepted**
  - **Payload**: matchId, playerSlotId, matchStatus
  - **When**: Join request is accepted and placement completed.

- **match.join.rejected**
  - **Payload**: reason, message
  - **When**: Join request is rejected (invalid code, full lobby, late join disallowed, timeout, duplicate request).

- **match.state.sync**
  - **Payload**: sessionStateSnapshot
  - **When**: Immediately after successful placement and upon resync.

### Client -> Server

- **match.join.confirm**
  - **Payload**: matchId, playerSlotId
  - **When**: Client acknowledges join and state sync receipt.

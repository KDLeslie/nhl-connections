# WebSocket Contract: Spectator Chain Updates

## Authentication

- WebSocket connections MUST be authenticated. Clients should present a bearer token during the WebSocket handshake (e.g., `Authorization: Bearer <token>`). Servers MUST validate token and assign subscription permissions (spectator vs participant) before sending chain events.

## Channel

- Purpose: real-time spectator chain updates and resync signaling for a match.

## Events (Server ? Client)

**chain.snapshot**

- Description: Full authoritative chain snapshot. Includes a monotonic `snapshotVersion` and the `lastEntryIndex` so clients can validate continuity and idempotency.
- Payload:
  - matchId (string)
  - snapshotVersion (integer) # monotonic snapshot version
  - lastUpdatedAt (ISO timestamp)
  - lastEntryIndex (integer) # highest entryIndex included in `entries`
  - correlationId (string) # optional server-provided correlation id for troubleshooting
  - entries (ordered list of Chain Entry)

**chain.update**

- Description: Append a new entry after a valid move.
- Payload:
  - matchId (string)
  - entry (Chain Entry)

**chain.restricted**

- Description: Chain is not visible during live play in restricted modes.
- Payload:
  - matchId (string)
  - visibilityStatus (restricted_live)
  - message (string)

**chain.resync_required**

- Description: Client is out of sync and must request a snapshot. Server MAY include the `snapshotVersion` that the client should request to reconcile to.
- Payload:
  - matchId (string)
  - reason (string)
  - snapshotVersion (integer) # optional suggested snapshot version to request

**chain.error**

- Description: Snapshot or update failed.
- Payload:
  - matchId (string)
  - errorCode (string)
  - message (string)
  - retryable (boolean) # whether client may automatically retry
  - retryAfterSeconds (integer) # optional suggested wait time before retry

## Events (Client ? Server)

**chain.request_snapshot**

- Description: Request authoritative chain snapshot.
- Payload:
  - matchId (string)

**chain.request_evidence**

- Description: Request evidence details for a specific entry.
- Payload:
  - matchId (string)
  - entryIndex (integer)

## Data Types

**Chain Entry**

- entryIndex (integer)
- playerName (string)
- createdAt (ISO timestamp)

# Realtime Events: Chain History

## Event: `chain.updated`

**When**: A valid move is committed and the authoritative chain changes.

**Payload**:

```json
{
  "matchId": "string",
  "version": 42,
  "lastUpdatedAt": "2026-03-11T20:10:00Z",
  "entries": [
    {
      "entryId": "string",
      "orderIndex": 10,
      "playerId": "string",
      "displayName": "string",
      "submittedByParticipantId": "string",
      "submittedAt": "2026-03-11T20:10:00Z",
      "validationDetailId": "string",
      "explanationDetail": {
        "transparencyWarning": "string",
        "supportingRecords": [
          {
            "explanationText": "string",
            "teamDisplayName": "string",
            "seasonLabel": "string",
            "gameType": "regular_season",
            "isPrimary": true
          }
        ]
      }
    }
  ]
}
```

## Event: `chain.resync_required`

**When**: Client detects chain mismatch or out-of-order update.

**Payload**:

```json
{
  "matchId": "string",
  "reason": "mismatch|out_of_order|stale"
}
```

## Event: `chain.resync_failed`

**When**: Snapshot request fails.

**Payload**:

```json
{
  "matchId": "string",
  "error": "string"
}
```

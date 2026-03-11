# Realtime Events: Teammate Validation

## Event: `validation.resolved`

**When**: A validation request resolves with a definitive valid or invalid outcome.

**Payload**:

```json
{
  "matchId": "string",
  "turnId": "string",
  "status": "valid",
  "reason": "string",
  "normalizedPlayerId": "string",
  "evidence": {
    "teamName": "string",
    "seasonRange": "string",
    "league": "NHL",
    "dataSource": "string"
  },
  "error": {
    "errorCode": "string",
    "message": "string",
    "retryable": false,
    "nextAction": "string",
    "documentationId": "string",
    "correlationId": "string"
  },
  "resolvedAt": "2026-03-11T21:05:00Z"
}
```

## Event: `validation.disambiguation_required`

**When**: Multiple player identities match the submitted name and disambiguation is required.

**Payload**:

```json
{
  "matchId": "string",
  "turnId": "string",
  "status": "ambiguous",
  "reason": "ambiguous_name",
  "disambiguation": {
    "disambiguationId": "string",
    "expiresAt": "2026-03-11T21:06:00Z",
    "candidates": [
      {
        "candidateId": "string",
        "displayName": "string",
        "team": "string",
        "season": "string",
        "position": "string",
        "birthYear": 1989,
        "league": "NHL"
      }
    ]
  }
}
```

## Event: `validation.unavailable`

**When**: Teammate dataset is unavailable or query times out.

**Payload**:

```json
{
  "matchId": "string",
  "turnId": "string",
  "status": "unavailable",
  "reason": "validation_unavailable",
  "retryAfterSeconds": 2,
  "error": {
    "errorCode": "VALIDATION_UNAVAILABLE",
    "message": "string",
    "retryable": true,
    "nextAction": "retry_after_backoff",
    "documentationId": "ERR-VAL-002",
    "correlationId": "string"
  }
}
```

## Event: `validation.rate_limited`

**When**: Rate limiting blocks submissions.

**Payload**:

```json
{
  "matchId": "string",
  "turnId": "string",
  "status": "rate_limited",
  "reason": "rate_limited",
  "rateLimit": {
    "scope": "player_match",
    "limit": 5,
    "windowSeconds": 10,
    "cooldownSeconds": 15,
    "retryAfterSeconds": 15,
    "currentCount": 6,
    "remainingInWindow": 0
  },
  "error": {
    "errorCode": "VALIDATION_RATE_LIMITED",
    "message": "string",
    "retryable": true,
    "nextAction": "wait_for_retry_after",
    "documentationId": "ERR-VAL-003",
    "correlationId": "string"
  }
}
```

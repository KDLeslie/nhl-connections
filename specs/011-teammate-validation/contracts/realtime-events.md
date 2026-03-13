# Realtime Events: Teammate Validation

Validation is published through the shared submission-feedback stream rather than a separate validation-only channel.

## Event: `submission_validation_result`

**When**: The authoritative submission pipeline resolves an accepted, ambiguous, rejected, unavailable, or rate-limited validation outcome.

**Payload**:

```json
{
  "submissionId": "string",
  "validationStatus": "accepted",
  "canonicalPlayerId": "string",
  "stateChanged": true,
  "turnAdvanced": true,
  "evidenceSummary": {
    "teamId": "string",
    "teamDisplayName": "string",
    "seasonLabel": "2013-2014",
    "gameType": "regular_season",
    "dataSource": "derived_from_nhl_game_records"
  },
  "errors": [],
  "retryContext": null,
  "disambiguation": null,
  "resolvedAt": "2026-03-11T21:05:00Z"
}
```

## Event Semantics

- `validationStatus=accepted`: includes persisted `team + season + gameType` evidence derived from NHL game-level source data.
- `validationStatus=ambiguous`: includes `disambiguation.candidates[]` for client resolution.
- `validationStatus=rejected`: includes one or more structured `errors[]` entries.
- `validationStatus=validation_unavailable`: includes `retryContext`.
- `validationStatus=rate_limited`: includes policy-derived retry information.

# Quickstart: Immediate Teammate Validation

**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\011-teammate-validation\spec.md`

## Goal

Validate that submitted names are normalized, resolved, and validated against NHL-only teammate criteria with deterministic results, disambiguation handling, rate limiting, and standardized error documentation.

## Prerequisites

- Active match session
- Teammate dataset available
- Ability to simulate ambiguous names, dataset timeouts, and rapid submissions

## Steps

1. Submit a valid teammate and verify the chain commits and broadcasts exactly once.
2. Submit an invalid teammate and verify rejection with `reason` and `error.errorCode`.
3. Submit an ambiguous name and verify `status = ambiguous` with a disambiguation list and expiry.
4. Resolve the disambiguation with a specific candidate and verify validation completes.
5. Simulate dataset timeout and verify `status = unavailable` with `retryAfterSeconds` and documentation fields.
6. Submit a valid-only-in-unsupported league name and verify `reason = unsupported_league`.
7. Trigger rapid submissions and verify a `429` response with rate limit policy details.

## Expected Results

- Valid results commit exactly once and include teammate evidence.
- Invalid/unavailable results do not modify chain state.
- Ambiguous results defer validation until a candidate is chosen.
- Rate limiting returns deterministic retry guidance and logs suspicious activity.

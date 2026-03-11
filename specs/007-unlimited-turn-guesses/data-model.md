# Data Model: Unlimited Guesses Within Turn Timer

**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\007-unlimited-turn-guesses\spec.md`

## Entities

### TurnAttempt
- **Purpose**: A single guess submission during an active turn.
- **Key attributes**: attemptId, matchId, turnId, playerId, inputText, submittedAt, status (pending|accepted|rejected|rate_limited), rejectReason (optional), warningType (optional), serverTimestamp.
- **Relationships**: Belongs to a Turn; accepted attempts end the turn.

### RateLimitState
- **Purpose**: Tracks submission counts and cooldowns per player per turn.
- **Key attributes**: playerId, turnId, windowStartAt, submissionCount, cooldownUntil.
- **Relationships**: Evaluated before accepting new TurnAttempt.

### ValidationFeedback
- **Purpose**: User-facing feedback for validation and rate limiting.
- **Key attributes**: feedbackId, attemptId, type (validating|rejected|rate_limited|warning), message, displayMode (full_screen|compact), createdAt.
- **Relationships**: Tied to a TurnAttempt; used by UI components.

### TimerState
- **Purpose**: Authoritative timer state for the active turn.
- **Key attributes**: matchId, turnId, startedAt, expiresAt, remainingMs (derived), serverTimestamp.
- **Relationships**: Used to resolve near-expiry submissions.

## Validation Rules

- Input text must be non-empty, 1–60 characters, and only contain letters, spaces, hyphen, or apostrophe.
- Rate limit triggers after more than 5 submissions within 3 seconds and blocks new attempts until cooldown expires.
- Validating indicator appears after 500 ms if validation has not completed.
- Near-expiry decisions must compare attempt serverTimestamp against expiresAt.

## State Transitions

- **TurnAttempt**: pending -> accepted | rejected | rate_limited
- **RateLimitState**: active -> cooldown -> active
- **Turn**: active -> completed (on accepted attempt) | expired (on timer expiry)
# Timeout Components (UC-10)

## Purpose

Render server-authoritative timeout outcomes and timer drift messaging for active match turns.

## Components

- `TimeoutResultBanner`: displays `timeout.resolved` outcomes, including elimination vs match-end text and submission blocking for the timed-out participant.
- `TimeoutTimerDisplay`: displays authoritative countdown values, expiry messaging, and resync/failure status copy.

## Data Flow

- HTTP read/resolve: `frontend/src/services/timeout/timeoutApi.ts`
- Realtime events: `frontend/src/services/timeout/timeoutRealtime.ts`
- Resync orchestration: `frontend/src/services/timeout/timeoutResync.ts`
- View-state reducer: `frontend/src/services/timeout/timeoutViewState.ts`

## Messaging Rules

- Timeout reason is always `timeout`.
- Elimination uses participant-focused text.
- Match-ending timeout shows winner when available.
- Timed-out participants see explicit submission-blocked guidance.

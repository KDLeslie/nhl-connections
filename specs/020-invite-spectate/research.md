# Research: Invite Friends to Spectate

**Date**: 2026-03-11  
**Feature**: Invite friends to spectate active matches

## Decisions

### 1. Invite delivery channels
- **Decision**: Use in-app notification and push notification when available; mark delivery status per channel.
- **Rationale**: Aligns with existing notification patterns and supports timely delivery.
- **Alternatives considered**: Email-only (rejected: out of scope), in-app only (rejected: offline users need push).

### 2. Offline invite handling
- **Decision**: Queue offline invites until expiry; deliver on next login or push reconnect.
- **Rationale**: Matches clarified requirement and avoids losing invitations during offline periods.
- **Alternatives considered**: Drop invites for offline users (rejected: poorer UX), manual resend only (rejected: adds friction).

### 3. Invite expiration
- **Decision**: Expire invites after 24 hours; reject acceptance with explicit error code.
- **Rationale**: Prevents stale invitations and keeps match context relevant.
- **Alternatives considered**: No expiry (rejected: stale invites), shorter expiry (rejected: could reduce successful joins).

### 4. Spectator capacity enforcement
- **Decision**: Enforce maximum of 10 concurrent spectators per match at acceptance time.
- **Rationale**: Ensures match stability and prevents overloading realtime updates.
- **Alternatives considered**: Higher cap (rejected: risk to performance), soft cap (rejected: unclear UX).

### 5. Spectator visibility
- **Decision**: Spectators see match state only; no validation details or private chat.
- **Rationale**: Prevents leakage of sensitive information and keeps spectator mode read-only.
- **Alternatives considered**: Full chat access (rejected: out of scope).

### 6. Realtime join gating
- **Decision**: Assign spectator role only after realtime connection succeeds; on failure, return explicit error and allow retry.
- **Rationale**: Avoids ghost spectators and ensures deterministic match state.
- **Alternatives considered**: Assign then reconnect (rejected: inconsistent state risk).

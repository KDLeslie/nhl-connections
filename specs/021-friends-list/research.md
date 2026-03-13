# Research: Maintain a Friends List

**Date**: 2026-03-12  
**Feature**: Maintain a Friends List

## Decisions

### 1. Friend request eligibility
- **Decision**: Only `registered_user` accounts can send/receive friend requests.
- **Rationale**: Reduces abuse and aligns with authentication requirements.
- **Alternatives considered**: Allow guest requests (rejected: abuse risk, low value).

### 2. Max friends list size
- **Decision**: Enforce maximum of 500 friends per user.
- **Rationale**: Keeps storage/query costs predictable while supporting typical social usage.
- **Alternatives considered**: Higher caps or uncapped (rejected: performance risk).

### 3. Friend request expiration
- **Decision**: Expire pending requests after 7 days.
- **Rationale**: Prevents stale requests and reduces clutter.
- **Alternatives considered**: No expiration or shorter expiry (rejected: stale UX or reduced acceptance).

### 4. Presence indicator
- **Decision**: Display online/offline status and optional activity when available; presence is advisory.
- **Rationale**: Improves UX without requiring strict realtime guarantees.
- **Alternatives considered**: Hard real-time guarantees (rejected: not required by UC).

### 5. Duplicate request handling
- **Decision**: Enforce one pending request per user pair; return explicit error on duplicates.
- **Rationale**: Prevents confusion and inconsistent state.
- **Alternatives considered**: Allow duplicates with merge (rejected: unclear UX).

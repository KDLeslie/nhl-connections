# Research: Unlimited Guesses Within Turn Timer

**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\007-unlimited-turn-guesses\spec.md`

## Decisions

### Decision 1: Validating indicator threshold
- **Decision**: Show the “validating” indicator after 500 ms of pending validation.
- **Rationale**: Matches UC-07 clarification and balances responsiveness with avoiding flicker on fast validations.
- **Alternatives considered**: Immediate indicator; 250 ms threshold; 1 second threshold.

### Decision 2: Rate limit window and cooldown
- **Decision**: Apply rate limiting after more than 5 submissions within 3 seconds and enforce a 2-second cooldown.
- **Rationale**: Aligns with functional requirement FR-006 and limits spam without stopping normal rapid guesses.
- **Alternatives considered**: Fixed submissions per turn; longer cooldown; per-match rate limits.

### Decision 3: Near-expiry resolution
- **Decision**: Use authoritative server timestamps to resolve submissions at the expiry boundary.
- **Rationale**: Ensures deterministic outcomes across clients and prevents race conditions at turn end.
- **Alternatives considered**: Client time ordering; grace period extensions.
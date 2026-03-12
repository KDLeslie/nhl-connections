# Research: View Full Connection Chain as Spectator

## Decision 1: Use server-authoritative chain snapshots with incremental updates

Decision: Spectator clients receive a full authoritative chain snapshot on initial load and after detected desync; incremental updates append new entries during live play.
Rationale: Ensures spectators never see partial or inconsistent chains and aligns with real-time integrity requirements.
Alternatives considered: Client-side reconstruction from partial events; rejected due to desync risk.

## Decision 2: Restricted modes allow chain viewing only after match completion

Decision: In restricted modes, the chain is hidden during live play and becomes viewable after the match completes.
Rationale: Reduces live coaching/anti-cheat risk while still enabling post-match review.
Alternatives considered: Full visibility in all modes; rejected due to competitive integrity concerns.

## Decision 3: Chain evidence is on-demand

Decision: Show player names by default; allow spectators to expand a chain entry to reveal evidence details (team + season).
Rationale: Keeps the chain readable while enabling deeper context when needed.
Alternatives considered: Always show full evidence; rejected due to UI clutter and information overload.

## Decision 4: Long-chain display threshold set to 50 entries

Decision: Use a 50-entry threshold to collapse or paginate older chain entries while keeping all entries accessible.
Rationale: Balances usability and performance for long matches.
Alternatives considered: No threshold or higher thresholds; rejected due to readability and performance risks.

## Decision 5: Spectator access includes guest users

Decision: Both `guest_user` and `registered_user` roles may spectate matches, subject to restricted-mode visibility rules.
Rationale: Preserves low-friction spectator access while still enforcing security boundaries.
Alternatives considered: Registered-only access; rejected due to unnecessary friction for spectators.

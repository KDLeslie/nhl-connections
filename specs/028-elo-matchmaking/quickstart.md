# Quickstart: Match Players Using ELO (UC-28)

## Objective

Verify that eligible ranked players can enter ELO-based matchmaking, be matched only with opponents inside the active allowed rating band, prefer the best available connection-quality opponent when multiple in-band choices exist, widen the search band when no initial match is available, apply provisional matchmaking rules correctly, recover from match-creation failure by returning players to queue with preserved wait progress, and prevent duplicate active assignment attempts.

## Preconditions

- A ranked matchmaking environment exists with at least:
  - two established-rated players inside the same initial ELO band
  - multiple established-rated players inside the same initial ELO band but with different connection quality
  - one provisional or unrated player
  - at least one established-rated player who can legally match a provisional player under provisional rules
- The environment can observe:
  - ranked queue entry
  - queue status updates
  - match-assignment notifications
  - timeout-without-match outcomes
- The environment can simulate:
  - no eligible opponent in the initial band
  - later eligibility after search expansion
  - queue-notification disconnect and reconnect during an active queue request
  - match-creation failure after player selection
  - concurrent searches that could otherwise double-assign a player
  - player unavailability or eligibility changes during assignment

## Validation Flow

### 1) Verify balanced match creation with ELO criteria (AT-28-01)
Supports: `FR-001`, `FR-002`, `FR-003`, `FR-004`, `FR-005`, `FR-010`
1. Enter ranked matchmaking with a player who has at least one eligible opponent already inside the initial ELO band.

Expected:
- The system creates a ranked queue request.
- Matchmaking retrieves the player's rating context and queue constraints.
- The selected opponent is inside the active allowed ELO band.
- A match is created and both selected players are notified and moved into the match.

### 2) Verify connection-quality priority inside the active ELO band (clarification)
Supports: `FR-004a`, `FR-004b`
1. Enter ranked matchmaking with a player who has at least two eligible opponents inside the active ELO band.
2. Ensure one eligible opponent has better connection quality than the other.
3. If two eligible opponents share the same best connection-quality outcome, compare their ELO difference to the requester.

Expected:
- The system does not pick an out-of-band opponent.
- Among the in-band choices, the system prefers the opponent with the best available connection quality.
- If two in-band opponents tie on connection quality, the system prefers the tied opponent with the smaller ELO difference.
- The chosen opponent remains compatible with the same ranked queue constraints.

### 3) Verify widening search when no initial opponent fits (AT-28-02)
Supports: `FR-006`
1. Enter ranked matchmaking with a player who has no eligible opponent inside the initial ELO band.
2. Wait through at least one expansion interval.

Expected:
- The player remains in queue after the initial search misses.
- The allowed ELO band widens according to policy.
- The queue state reflects that the search has expanded.

### 3a) Verify later match creation after search expansion
Supports: `FR-006`
1. After the search widens, make an opponent eligible inside the expanded band.

Expected:
- The next search cycle may choose the newly eligible opponent.
- The match is created only after the opponent is inside the active band and connection constraints are satisfied.

### 3b) Verify timeout without forced match (AT-28-02 expected results)
Supports: `FR-007`, `FR-016`
1. Keep the player in ranked queue until the request reaches timeout without any eligible opponent.

Expected:
- The request ends without assigning a match.
- The player receives a clear no-match outcome.
- No poorly balanced forced match is created after timeout.

### 3c) Verify canonical queue-state recovery after notification reconnect
Supports: `FR-010a`, `FR-010b`, `SC-008`
1. Keep a player in an active ranked queue request.
2. Interrupt the player's queue-notification connection without ending the queue request.
3. Reconnect the notification channel and recover the current request state through the supported resync path.

Expected:
- The player recovers the same canonical queue request state that an authoritative status read reports.
- Reconnect does not create a new queue request.
- The player does not receive contradictory or duplicate queue outcomes for the same request.

### 3d) Verify fresh request creation after timeout re-entry
Supports: `FR-007`
1. Let a ranked queue request time out without a suitable opponent.
2. Re-enter ranked matchmaking for the same player after the timed-out request has ended.

Expected:
- The new attempt creates a new queue request identifier.
- The new attempt starts from the initial search band.
- The new attempt does not reuse the expired request or its terminal assignment state.

### 4) Verify provisional or unrated matchmaking rules (AT-28-03)
Supports: `FR-008`, `FR-008a`, `FR-009`
1. Enter ranked matchmaking with a provisional or unrated player and at least one provisional or unrated eligible opponent.

Expected:
- The system applies provisional matchmaking rules instead of normal established-only pairing logic.
- A suitable provisional or unrated opponent is preferred when one is available.
- No invented established ELO is assigned to the provisional player.

### 4a) Verify fallback to established opponent when provisional rules allow it
Supports: `FR-008a`, `FR-009`
1. Keep the same provisional or unrated player in queue, but remove all suitable provisional opponents.
2. Leave one established-rated opponent who is allowed under the provisional matchmaking rules.

Expected:
- The system may match the provisional player against the established-rated opponent.
- The match still follows provisional policy rather than treating the provisional player as established-rated.

### 5) Verify recovery from match-creation failure (AT-28-04)
Supports: `FR-006a`, `FR-011`, `FR-011a`
1. Allow matchmaking to select a valid pair.
2. Simulate match-creation failure before the playable session is established.

Expected:
- The selected players do not enter a broken or partial match.
- Both players are returned to queue with preserved wait progress.
- The player-visible status communicates the delay and requeue outcome.

### 5a) Verify continued recovery after requeue
Supports: `FR-006a`, `FR-011a`
1. After the failed creation scenario above, allow matchmaking to continue with eligible opponents still available.

Expected:
- The system continues retry handling according to policy.
- The requeued players remain eligible for a later successful assignment.
- Wait progress is not reset as a side effect of the earlier creation failure.

### 6) Verify duplicate-assignment prevention (spec edge case)
Supports: `FR-012`
1. Create overlapping matchmaking searches where one player could be selected by more than one compatible request at nearly the same time.

Expected:
- The shared player is reserved for at most one active assignment attempt.
- Later conflicting attempts are abandoned or suppressed.
- The player is never moved into more than one match.

### 7) Verify assignment abandonment when availability changes (spec edge case)
Supports: `FR-013`
1. Let matchmaking select a candidate pair.
2. Before match creation completes, make one selected player unavailable or ineligible.

Expected:
- The assignment attempt is abandoned before the match starts.
- No partial match is created with an absent or ineligible player.
- Remaining eligible players can continue through queue recovery behavior.

### 7a) Verify ranked-access denial for ineligible callers
Supports: `FR-001a`, `CR-003`
1. Attempt to enter ranked matchmaking as a guest user, unauthenticated caller, or otherwise ineligible player.

Expected:
- The ranked queue request is rejected.
- No ranked queue request is created for the rejected attempt.
- The denial does not expose internal eligibility or secret details.

### 8) Run automated validation and traceability checks
Supports: `CR-005`, `CR-006`, `FR-010a`, `FR-010b`, `FR-016a`, `SC-007`, `SC-008`
1. Execute the project checks:
   - `npm test`
   - `npm run lint`
   - the project build command(s) required by CI
2. Confirm coverage against:
   - `AT-28-01` balanced match creation
   - `AT-28-02` search expansion and timeout behavior
   - `AT-28-03` provisional or unrated matchmaking
   - `AT-28-04` match-creation failure recovery
   - contract tests for queue entry, queue status, no-match timeout, connection-priority selection within band, preserved wait progress, ranked-access denial, and duplicate-assignment suppression
   - reconnect or resync validation for canonical queue-state recovery
   - fresh-request validation after timeout re-entry
3. Run a moderated queue-state comprehension review using the canonical player-facing wording for searching, expanded, delayed, requeued, and timed-out outcomes.

Expected:
- Automated checks pass.
- Moderated review confirms players can distinguish the canonical queue states using the documented wording.
- Traceability remains consistent across UC-28, SC-28, AT-28, the spec, and this plan.

## Traceability

- UC: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/UCs/UC-28.md`
- SC: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/SCs/SC-28.md`
- AT: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/ATs/AT-28.md`
- Spec: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/028-elo-matchmaking/spec.md`
- Plan: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/028-elo-matchmaking/plan.md`
- Research: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/028-elo-matchmaking/research.md`
- Data model: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/028-elo-matchmaking/data-model.md`
- Contract: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/028-elo-matchmaking/contracts/elo-matchmaking-api.md`

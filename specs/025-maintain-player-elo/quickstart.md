# Quickstart: Maintain Player ELO Rating (UC-25)

## Objective

Verify that first-time competitive access creates exactly one persistent baseline ELO for a registered player, existing ratings are reused without reset, guest users remain account-restricted, temporary storage failures warn the player and block ranked queue/ranked match entry, and all approved competitive contexts show the same current rating.

## Preconditions

- A registered player account exists with either:
  - no stored ELO for first-time initialization scenarios, or
  - an existing stored ELO for retrieval scenarios.
- A guest session is available for guest-restriction validation.
- The environment can observe:
  - competitive profile view
  - ranked queue entry
  - active ranked match context
- The environment can simulate:
  - temporary SQLite/profile-storage unavailability during first-time ELO creation
  - repeated near-simultaneous first-time ensure requests for the same account

## Validation Flow

### 1) Verify baseline ELO creation from first competitive access (AT-25-01)
1. Use a registered account with no stored ELO.
2. Enter ranked play for the first time or open the competitive profile for the first time.

Expected:
- The system checks for existing ELO.
- The system creates exactly one baseline ELO and persists it to the player's account/profile data.
- The player sees the current ELO after successful creation.

### 2) Verify existing ELO retrieval without reinitialization (AT-25-02)
1. Use a registered account that already has a stored ELO.
2. Enter a competitive context.

Expected:
- The stored ELO is retrieved and displayed.
- No new baseline is assigned.
- The existing rating value remains unchanged.

### 3) Verify temporary storage-unavailable handling (AT-25-03 + clarification)
1. Use a registered account with no stored ELO.
2. Simulate temporary profile-storage unavailability during first-time ELO creation.
3. Trigger first-time creation from:
   - competitive profile
   - ranked queue or ranked match entry

Expected:
- The player sees a temporary ranking-availability warning.
- No confirmed persistent ELO is shown while persistence is unresolved.
- Competitive profile may remain viewable with the warning state.
- Ranked queue and ranked match entry remain blocked until persistence succeeds.

### 3a) Verify unreadable existing-rating handling (spec clarification / FR-005a)
1. Use a registered account with an existing ELO record that is present but unreadable or missing required rating data.
2. Attempt to load competitive rating from competitive profile, then from ranked queue.

Expected:
- The system treats competitive rating as temporarily unavailable.
- No fresh baseline is assigned over the unreadable record.
- Competitive profile may show the warning state.
- Ranked queue remains blocked until the existing-rating issue is resolved.

### 4) Verify guest restriction (AT-25-04)
1. Use a guest session.
2. Attempt to access persistent competitive rating tracking from an eligible competitive context.

Expected:
- No persistent ELO record is created.
- The player sees an account-required message.
- No hidden durable competitive rating data is created for the guest session.

### 5) Verify duplicate-initialization prevention (spec clarification / FR-006)
1. Use a registered account with no stored ELO.
2. Trigger near-simultaneous first-time ensure requests from two eligible entry points, such as competitive profile and ranked queue.

Expected:
- The account ends with exactly one persistent ELO record.
- Both completed views converge on the same stored rating.
- No duplicate baseline values or conflicting initialization states remain.

### 6) Verify cross-context consistency (spec clarification / FR-004 / FR-007)
1. Use a registered account with a stored ELO.
2. Open the competitive profile, ranked queue, and active ranked match context in the same validation session.

Expected:
- Each approved context shows the same current ELO.
- No approved context shows a stale or conflicting rating value.
- No public or opponent-facing ELO exposure is introduced by the feature.

### 7) Run automated validation and traceability checks
1. Execute the project checks:
   - `npm test`
   - `npm run lint`
2. Confirm coverage against:
   - `AT-25-01` baseline creation
   - `AT-25-02` existing-rating retrieval
   - `AT-25-03` temporary storage outage handling
   - `AT-25-04` guest restriction
   - contract tests for ensure/read operations, invalid-existing-rating handling, and ranked-entry blocking
   - operational-event validation for temporary-unavailable creation failures, unreadable existing ratings, and duplicate-init suppression

Expected:
- Automated checks pass.
- Traceability remains consistent across UC-25, SC-25, AT-25, the spec, and this plan.

## Traceability

- UC: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/UCs/UC-25.md`
- SC: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/SCs/SC-25.md`
- AT: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/ATs/AT-25.md`
- Spec: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/025-maintain-player-elo/spec.md`
- Plan: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/025-maintain-player-elo/plan.md`
- Research: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/025-maintain-player-elo/research.md`
- Data model: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/025-maintain-player-elo/data-model.md`
- Contract: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/025-maintain-player-elo/contracts/competitive-rating-api.md`

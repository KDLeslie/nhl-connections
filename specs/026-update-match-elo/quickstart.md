# Quickstart: Update ELO After Match Outcomes (UC-26)

## Objective

Verify that a finalized ranked match produces one fair persistent ELO update per eligible participant, invalidated matches withhold or neutralize rating changes, persistence failures surface pending status with retry behavior, provisional participants use provisional policy, and players can see only their own post-match rating outcome.

## Preconditions

- Ranked test matches are available with:
  - established participants who already have valid ELO values, and
  - at least one provisional participant for provisional-policy scenarios.
- The environment can observe:
  - authoritative ranked match finalization
  - post-match rating outcome retrieval
  - pending or adjudication status messaging
- The environment can simulate:
  - result invalidation before processing
  - result invalidation during processing after one or more writes have started
  - persistence failure for one or more participants
  - unavailable participant rating state at finalization time
  - repeated processing attempts for the same finalized result

## Validation Flow

### 1) Verify normal post-match ELO update processing (AT-26-01)
1. Finalize a ranked match with a valid authoritative result between participants who have established ratings.
2. Trigger rating processing, including the winning participant account id (or `null` for a finalized draw).
3. Retrieve the post-match rating outcome for each participant separately.

Expected:
- The rating service retrieves current ELO values before delta computation.
- Outcome-driven deltas follow the configured rating policy.
- Each participant's updated ELO is stored once.
- Each participant sees only their own rating delta and updated ELO.

### 2) Verify invalidated result withholding (AT-26-02)
1. Mark a ranked result invalid or under adjudication before rating processing finalizes.
2. Attempt post-match rating processing.
3. Retrieve the post-match rating outcome for each participant.

Expected:
- No final ELO change is committed while adjudication is active.
- Each participant sees a pending or under-review status instead of a finalized rating delta.
- No player-visible finalized rating outcome is returned for that match while the hold remains active.

### 2a) Verify mid-processing invalidation rollback or neutralization (spec clarification / FR-008a)
1. Start rating processing for a valid ranked result.
2. Simulate invalidation after one or more participant writes have begun.
3. Retrieve the post-match rating outcome for each participant.

Expected:
- Any already-applied writes are undone or neutralized.
- The whole match returns to a non-final pending or adjudication state.
- No subset of participants remains with a finalized rating change from that match while review is active.

### 2b) Verify adjudication-resolution resumption (spec clarification / FR-009a)
1. Hold a ranked match under adjudication before rating processing completes.
2. Resolve adjudication in favor of applying rating changes for the original finalized result.
3. Resume rating processing and retrieve participant outcomes.

Expected:
- The same match resumes processing without double-applying deltas.
- Each participant transitions from non-final status to the correct finalized or retry-pending state.
- Final persisted ELO reflects exactly one application of that match outcome.

### 3) Verify persistence-failure pending and retry handling (AT-26-03)
1. Finalize a valid ranked match.
2. Simulate profile-storage failure for at least one participant after deltas are computed.
3. Retrieve post-match rating outcomes before and after retry recovery.

Expected:
- Successful writes remain accurate.
- Failed writes are marked pending rather than silently lost.
- Pending outcomes later resolve to one finalized rating update per affected participant after recovery.

### 3a) Verify whole-match hold when a participant rating state is unavailable (spec clarification / FR-014)
1. Finalize a ranked match.
2. Simulate one participant's current rating state being unavailable or invalid before delta computation.
3. Attempt rating processing and retrieve player outcomes.

Expected:
- The entire match's rating update remains non-final.
- No participant receives a finalized rating change while any participant rating state is unresolved.
- The system surfaces a pending or hold state until the missing rating state is resolved.

### 3b) Verify retrieval before processing has started (spec clarification / FR-007a)
1. Finalize a ranked match but delay rating processing start.
2. Retrieve the post-match rating outcome as one of the participants.

Expected:
- The response is self-only.
- The response returns a non-final pending status rather than a missing or misleading finalized outcome.
- The pending reason makes it clear that processing has not started yet.

### 4) Verify provisional-participant handling (AT-26-04)
1. Finalize a ranked match that includes at least one provisional participant and at least one established participant.
2. Trigger rating processing.
3. Retrieve the post-match outcome for each participant separately.

Expected:
- The provisional participant uses provisional policy.
- Established participants use standard policy.
- Finalized outcomes are persisted correctly and show the proper provisional or standard label to the requesting player.

### 5) Verify duplicate-application prevention (spec clarification / FR-012)
1. Finalize one valid ranked result.
2. Trigger repeated or retried processing attempts for the same finalized result.
3. Compare persisted ELO and player-visible outcomes before and after retries.

Expected:
- Each participant's persistent ELO changes at most once for that match.
- Retries converge on the same final stored values.
- Duplicate-application suppression is observable without altering the correct final outcome.

### 6) Verify self-only post-match visibility (spec clarification / FR-007 / FR-013)
1. Finalize and process a valid ranked result.
2. Retrieve the post-match rating outcome as participant A.
3. Retrieve the post-match rating outcome as participant B.

Expected:
- Participant A sees only A's own rating delta and updated ELO.
- Participant B sees only B's own rating delta and updated ELO.
- No response exposes the opponent's numeric rating outcome.

### 7) Run automated validation and traceability checks
1. Execute the project checks:
   - `npm test`
   - `npm run lint`
2. Confirm coverage against:
   - `AT-26-01` valid-result rating processing
   - `AT-26-02` invalidation withholding
   - `AT-26-03` persistence-failure pending and retry handling
   - `AT-26-04` provisional participant handling
   - contract tests for process and retrieval operations
   - validation of whole-match hold, retrieval before processing, mid-processing invalidation rollback, adjudication-resolution resumption, duplicate-application prevention, and self-only visibility
   - operational-event validation for adjudication holds, failed persistence, missing-rating-state holds, and duplicate-application suppression

Expected:
- Automated checks pass.
- Traceability remains consistent across UC-26, SC-26, AT-26, the spec, and this plan.

## Traceability

- UC: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/UCs/UC-26.md`
- SC: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/SCs/SC-26.md`
- AT: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/ATs/AT-26.md`
- Spec: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/026-update-match-elo/spec.md`
- Plan: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/026-update-match-elo/plan.md`
- Research: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/026-update-match-elo/research.md`
- Data model: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/026-update-match-elo/data-model.md`
- Contract: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/026-update-match-elo/contracts/match-rating-outcome-api.md`

## Validation Notes (Automated)

- AT-26-01: Covered by `tests/integration/match-rating-outcomes/test_at26_01_valid_finalized_rating_update.integration.test.js` (pass).
- AT-26-02: Covered by `tests/integration/match-rating-outcomes/test_at26_02_invalidation_hold.integration.test.js` (pass).
- AT-26-03: Covered by `tests/integration/match-rating-outcomes/test_at26_03_persistence_recovery.integration.test.js` (pass).
- AT-26-04: Covered by `tests/integration/match-rating-outcomes/test_at26_04_provisional_processing.integration.test.js` (pass).
- Supplemental flows covered via integration/contract tests:
  - Retrieval before processing: `test_pending_before_processing_and_missing_state_hold.integration.test.js`.
  - Adjudication resume: `test_adjudication_resume.integration.test.js`.
  - Duplicate-application suppression: `test_duplicate_match_rating_application.integration.test.js`.
  - Provisional label visibility: `test_provisional_label_visibility.integration.test.js`.

Performance target SC-001 visibility timing was not measured in this run; automated tests validate correctness, not wall-clock latency.

/* Purpose: Centralize UC-06 turn-submission feedback copy for shared UI rendering. */

export const TURN_REASON_COPY: Record<string, string> = Object.freeze({
  connection_usage_limit_reached:
    'That team/year connection has already been used 3 times in this match. Pick a different player.',
  duplicate_player_in_chain: 'That player is already in the chain. Pick a different teammate.',
  invalid_submitted_player_text:
    'Use 1-60 characters with letters, spaces, hyphen, or apostrophe.',
  no_qualifying_teammate_overlap:
    'No verified teammate link was found. Submit another player.',
  nhl_validation_temporarily_unavailable:
    'Validation is temporarily unavailable. Wait for recovery and try again.'
});

export const TURN_STATUS_COPY: Record<string, string> = Object.freeze({
  accepted: 'Submission accepted. Turn advanced.',
  ambiguous: 'Multiple players matched. Select the intended identity.',
  rejected: 'Submission rejected. Please correct and resubmit.',
  rejected_no_evidence: 'Submission rejected. No verified teammate link was found.',
  validation_unavailable: 'Validation is temporarily unavailable.'
});

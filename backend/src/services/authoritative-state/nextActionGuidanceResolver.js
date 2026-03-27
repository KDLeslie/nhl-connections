/* Purpose: Map UC-43 rejection reason codes to deterministic next-action guidance values. */

const GUIDANCE_BY_REASON = Object.freeze({
  action_payload_invalid: 'refresh_state',
  canonical_relationship_invalid: 'refresh_state',
  gameplay_rule_invalid: 'refresh_state',
  match_session_invalid: 'reauthenticate',
  participant_spoof_detected: 'blocked_for_security_review',
  replay_window_duplicate: 'retry_allowed',
  service_temporarily_unavailable: 'retry_after_recovery',
  suspicious_payload_detected: 'blocked_for_security_review',
  timer_expired: 'refresh_state',
  turn_not_owned_by_participant: 'wait_for_turn'
});

/**
 * Create the next-action guidance resolver.
 */
export function createNextActionGuidanceResolver() {
  return {
    resolve(reasonCode) {
      return GUIDANCE_BY_REASON[reasonCode] ?? 'refresh_state';
    }
  };
}


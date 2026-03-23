/* Purpose: Render UC-07 validating, rejected, warning, and accepted turn feedback states for guess submissions. */
import React from 'react';
import { TURN_VALIDATION_MESSAGES } from './messages';

export interface TurnValidationFeedbackProps {
  message?: string | null;
  status: 'accepted' | 'idle' | 'rejected' | 'validating';
  warningType?: string | null;
}

function resolveMessage(props: TurnValidationFeedbackProps) {
  if (props.status === 'validating') {
    return TURN_VALIDATION_MESSAGES.validating;
  }

  if (props.status === 'accepted') {
    return TURN_VALIDATION_MESSAGES.accepted;
  }

  if (props.status === 'rejected') {
    if (props.warningType === 'repeat_invalid_guess') {
      return TURN_VALIDATION_MESSAGES.repeatedWarning;
    }

    return props.message?.trim() || TURN_VALIDATION_MESSAGES.rejectedDefault;
  }

  return null;
}

/**
 * Render one status banner for turn-validation feedback.
 */
export function TurnValidationFeedback(props: TurnValidationFeedbackProps) {
  const message = resolveMessage(props);
  if (!message) {
    return null;
  }

  const role = props.status === 'accepted' ? 'status' : 'alert';
  return (
    <div
      aria-live="polite"
      data-testid="turn-validation-feedback"
      data-warning-type={props.warningType ?? ''}
      role={role}
    >
      {message}
    </div>
  );
}

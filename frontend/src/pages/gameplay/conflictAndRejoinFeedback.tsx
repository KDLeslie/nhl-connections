/* Purpose: Provide the gameplay-page wrapper around UC-40 conflict and rejoin messaging. */
import React from 'react';
import {
  ConflictAndRejoinFeedback,
  type ConflictAndRejoinFeedbackProps
} from '../../components/conflictAndRejoinFeedback/conflictAndRejoinFeedback';

/**
 * Render the page-level conflict/rejoin feedback surface.
 */
export function GameplayConflictAndRejoinFeedback(props: ConflictAndRejoinFeedbackProps) {
  return <ConflictAndRejoinFeedback {...props} />;
}

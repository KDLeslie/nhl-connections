/* Purpose: Format UC-07 validation feedback entries for full-screen and compact UI rendering contracts. */
import { createValidationFeedback } from '../models/validationFeedback.js';

function buildFeedbackId(attemptId, type) {
  return `${attemptId}:${type}`;
}

/**
 * Create feedback-formatting helpers.
 */
export function createValidationFeedbackService() {
  return {
    formatRateLimitFeedback({ attemptId, createdAt, message }) {
      return createValidationFeedback({
        attemptId,
        createdAt,
        displayMode: 'compact',
        feedbackId: buildFeedbackId(attemptId, 'rate_limited'),
        message,
        type: 'rate_limited'
      });
    },
    formatRejectionFeedback({ attemptId, createdAt, message, repeatedGuess }) {
      return createValidationFeedback({
        attemptId,
        createdAt,
        displayMode: repeatedGuess ? 'compact' : 'full_screen',
        feedbackId: buildFeedbackId(attemptId, repeatedGuess ? 'warning' : 'rejected'),
        message,
        type: repeatedGuess ? 'warning' : 'rejected'
      });
    },
    formatValidatingFeedback({ attemptId, createdAt }) {
      return createValidationFeedback({
        attemptId,
        createdAt,
        displayMode: 'compact',
        feedbackId: buildFeedbackId(attemptId, 'validating'),
        message: 'Validating...',
        type: 'validating'
      });
    }
  };
}

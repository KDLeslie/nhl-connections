/* Purpose: Centralize UC-07 validation feedback copy for full and compact turn-guess messaging states. */

export const TURN_VALIDATION_MESSAGES = Object.freeze({
  accepted: 'Accepted. The chain advances to the next player.',
  rejectedDefault: 'That guess is invalid. Try a different teammate.',
  repeatedWarning: 'Still invalid. Try a different teammate.',
  validating: 'Validating...'
});

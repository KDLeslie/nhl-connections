/* Purpose: Cover UC-44 reason aggregation duplicate branch. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  TURN_NEXT_STEP_CLASS,
  TURN_REASON_CATEGORY,
  TURN_REASON_CODE
} from '../../src/api/errors/turnSubmissionErrors.js';
import { aggregateValidationErrors } from '../../src/validation/uc44/reason-aggregation.js';

test('aggregateValidationErrors includes duplicate submission details', () => {
  const errors = aggregateValidationErrors({
    canonicalPlayerId: '8477934',
    currentPlayerName: 'Connor McDavid',
    duplicate: {
      priorChainEntryId: 'entry-1',
      priorOrderIndex: 3
    },
    submittedPlayerName: 'Leon Draisaitl'
  });

  assert.equal(errors.length, 1);
  const error = errors[0];
  assert.equal(error.reasonCategory, TURN_REASON_CATEGORY.DUPLICATE_SUBMISSION);
  assert.equal(error.reasonCode, TURN_REASON_CODE.DUPLICATE_PLAYER);
  assert.equal(error.nextStepClass, TURN_NEXT_STEP_CLASS.CHOOSE_DIFFERENT_PLAYER);
  assert.equal(error.priorChainEntryId, 'entry-1');
  assert.equal(error.priorOrderIndex, 3);
});

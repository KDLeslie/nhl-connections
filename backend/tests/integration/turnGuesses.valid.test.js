/* Purpose: Verify UC-07 valid guesses end the turn immediately and advance to the next participant. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postTurnGuess } from '../helpers/http.js';
import { createTurnSubmissionHarness } from '../helpers/turn-submission-harness.js';
import { createTurnGuessesHarness } from '../helpers/turn-guesses-harness.js';

test('valid guess before expiry advances turn and appends chain state once', async () => {
  const harness = await createTurnGuessesHarness();

  try {
    const before = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);
    const accepted = await postTurnGuess(
      harness.app,
      harness.matchId,
      harness.turnId,
      {
        inputText: 'Leon Draisaitl'
      },
      harness.submitterHeaders
    );
    const after = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(accepted.status, 200);
    assert.equal(accepted.body.status, 'accepted');
    assert.equal(after.chainPlayerIds.length, before.chainPlayerIds.length + 1);
    assert.equal(after.currentPlayerId, '8477934');
    assert.equal(after.turnId, 'turn-2');
    assert.equal(after.activeTurnParticipantId, harness.opponentParticipantId);
  } finally {
    await harness.close();
  }
});

test('valid guess succeeds when server delay control falls back with undefined testControls', async () => {
  const harness = await createTurnSubmissionHarness({
    createAppOptions: {
      now: () => new Date('2026-03-20T18:00:00.000Z')
    }
  });

  try {
    const accepted = await postTurnGuess(
      harness.app,
      harness.matchId,
      'turn-1',
      {
        inputText: 'Leon Draisaitl'
      },
      harness.submitterHeaders
    );

    assert.equal(accepted.status, 200);
    assert.equal(accepted.body.status, 'accepted');
  } finally {
    await harness.close();
  }
});

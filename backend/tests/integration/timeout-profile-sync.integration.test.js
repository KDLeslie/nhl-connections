/* Purpose: Verify completed timeout outcomes sync stats and enforce ranked-only ELO updates. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getProfileSummary, postMatchTimeout } from '../helpers/http.js';
import { createTurnTimeoutHarness } from '../helpers/turn-timeout-harness.js';

function guestHeaders(guestSessionId) {
  return {
    'x-guest-session-id': guestSessionId,
    'x-player-role': 'guest_user'
  };
}

test('completed timeout updates both registered participants once and suppresses duplicate replay writes', async () => {
  const harness = await createTurnTimeoutHarness({
    turnDurationMilliseconds: 1000
  });

  try {
    const submitterSessionId = harness.submitterHeaders['x-session-id'];
    const opponentSessionId = harness.opponentHeaders['x-session-id'];
    const submitterAccountId = harness.context.models.authenticatedSessionModel.findById(
      submitterSessionId
    ).accountId;
    const opponentAccountId = harness.context.models.authenticatedSessionModel.findById(
      opponentSessionId
    ).accountId;
    const submitterProfileBefore = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      submitterAccountId
    );
    const opponentProfileBefore = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      opponentAccountId
    );

    harness.clock.advanceByMilliseconds(1200);

    const first = await postMatchTimeout(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );
    const duplicate = await postMatchTimeout(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );

    const submitterProfileAfter = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      submitterAccountId
    );
    const opponentProfileAfter = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      opponentAccountId
    );
    const submitterHistory = harness.context.models.playerMatchHistoryModel.listByAccountId(
      submitterAccountId
    );
    const opponentHistory = harness.context.models.playerMatchHistoryModel.listByAccountId(
      opponentAccountId
    );

    assert.equal(first.status, 200);
    assert.equal(first.body.outcome, 'match_ended');
    assert.equal(first.body.wasDuplicate, false);
    assert.equal(duplicate.status, 200);
    assert.equal(duplicate.body.wasDuplicate, true);
    assert.equal(submitterProfileAfter.eloRating < submitterProfileBefore.eloRating, true);
    assert.equal(opponentProfileAfter.eloRating > opponentProfileBefore.eloRating, true);
    assert.equal(submitterHistory.length, 1);
    assert.equal(opponentHistory.length, 1);
    assert.equal(submitterHistory[0].outcome, 'loss');
    assert.equal(opponentHistory[0].outcome, 'win');
  } finally {
    await harness.close();
  }
});

test('completed timeout updates guest session profile stats and the registered opponent profile', async () => {
  const harness = await createTurnTimeoutHarness({
    turnDurationMilliseconds: 1000,
    useGuestSubmitter: true
  });

  try {
    const guestSessionId = harness.submitterHeaders['x-guest-session-id'];
    const opponentSessionId = harness.opponentHeaders['x-session-id'];
    const opponentAccountId = harness.context.models.authenticatedSessionModel.findById(
      opponentSessionId
    ).accountId;
    const opponentProfileBefore = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      opponentAccountId
    );

    harness.clock.advanceByMilliseconds(1200);

    const first = await postMatchTimeout(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );
    const duplicate = await postMatchTimeout(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );

    const guestSummary = await getProfileSummary(harness.app, guestHeaders(guestSessionId));
    const opponentProfileAfter = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      opponentAccountId
    );
    const opponentHistory = harness.context.models.playerMatchHistoryModel.listByAccountId(
      opponentAccountId
    );

    assert.equal(first.status, 200);
    assert.equal(first.body.outcome, 'match_ended');
    assert.equal(first.body.wasDuplicate, false);
    assert.equal(duplicate.status, 200);
    assert.equal(duplicate.body.wasDuplicate, true);
    assert.equal(guestSummary.status, 200);
    assert.equal(guestSummary.body.playerType, 'guest_user');
    assert.equal(guestSummary.body.wins, 0);
    assert.equal(guestSummary.body.losses, 1);
    assert.equal(guestSummary.body.eloRating, 1000);
    assert.equal(Array.isArray(guestSummary.body.recentGames), true);
    assert.equal(guestSummary.body.recentGames.length, 1);
    assert.equal(guestSummary.body.recentGames[0].outcome, 'loss');
    assert.equal(opponentProfileAfter.eloRating > opponentProfileBefore.eloRating, true);
    assert.equal(opponentHistory.length, 1);
    assert.equal(opponentHistory[0].outcome, 'win');
  } finally {
    await harness.close();
  }
});

test('completed timeout does not change ELO for private matches', async () => {
  const harness = await createTurnTimeoutHarness({
    turnDurationMilliseconds: 1000
  });

  try {
    const submitterSessionId = harness.submitterHeaders['x-session-id'];
    const opponentSessionId = harness.opponentHeaders['x-session-id'];
    const submitterAccountId = harness.context.models.authenticatedSessionModel.findById(
      submitterSessionId
    ).accountId;
    const opponentAccountId = harness.context.models.authenticatedSessionModel.findById(
      opponentSessionId
    ).accountId;
    const submitterProfileBefore = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      submitterAccountId
    );
    const opponentProfileBefore = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      opponentAccountId
    );

    const existingMatch = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);
    harness.context.validation.services.matchRuntimeService.createMatch({
      ...existingMatch,
      matchMode: 'private_lobby'
    });

    harness.clock.advanceByMilliseconds(1200);

    const timeoutResponse = await postMatchTimeout(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );

    const submitterProfileAfter = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      submitterAccountId
    );
    const opponentProfileAfter = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      opponentAccountId
    );

    assert.equal(timeoutResponse.status, 200);
    assert.equal(timeoutResponse.body.outcome, 'match_ended');
    assert.equal(submitterProfileAfter.eloRating, submitterProfileBefore.eloRating);
    assert.equal(opponentProfileAfter.eloRating, opponentProfileBefore.eloRating);
  } finally {
    await harness.close();
  }
});

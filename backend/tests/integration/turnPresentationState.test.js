/* Purpose: Verify turn-state and player-search APIs return full names and shared match updates. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchPlayerSearch,
  getMatchTurnState,
  postMatchSubmission
} from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';

function seedLobbyParticipants(harness) {
  harness.context.lobby.services.lobbyRepository.seedLobby({
    lobbyId: harness.matchId,
    participants: [
      {
        participantId: harness.submitterParticipantId,
        playerLabel: 'Home Submitter'
      },
      {
        participantId: harness.opponentParticipantId,
        playerLabel: 'Away Opponent'
      }
    ]
  });
}

test('turn-state returns player full names and reflects accepted submissions for all participants', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    seedLobbyParticipants(harness);

    const before = await getMatchTurnState(harness.app, harness.matchId, {}, harness.submitterHeaders);
    const accepted = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'submission-turn-state'
      }),
      harness.submitterHeaders
    );
    const after = await getMatchTurnState(harness.app, harness.matchId, {}, harness.opponentHeaders);

    assert.equal(before.status, 200);
    assert.equal(before.body.startingPlayer.displayName, 'Connor McDavid');
    assert.equal(before.body.currentPlayer.displayName, 'Connor McDavid');
    assert.equal(before.body.currentParticipantLabel, 'Home Submitter');
    assert.equal(before.body.recentPlayers.length, 0);

    assert.equal(accepted.status, 202);

    assert.equal(after.status, 200);
    assert.equal(after.body.currentPlayer.displayName, 'Leon Draisaitl');
    assert.equal(after.body.currentParticipantLabel, 'Away Opponent');
    assert.equal(after.body.isCurrentUsersTurn, true);
    assert.equal(after.body.recentPlayers[0].displayName, 'Leon Draisaitl');
    assert.equal(after.body.participants[1].playerLabel, 'Away Opponent');
  } finally {
    await harness.close();
  }
});

test('player-search returns fuzzy full-name suggestions and excludes already used chain players', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const fuzzyMatch = await getMatchPlayerSearch(
      harness.app,
      harness.matchId,
      {
        q: 'zac hymn'
      },
      harness.submitterHeaders
    );
    const excludesCurrentSeed = await getMatchPlayerSearch(
      harness.app,
      harness.matchId,
      {
        q: 'connor'
      },
      harness.submitterHeaders
    );
    const shortQuery = await getMatchPlayerSearch(
      harness.app,
      harness.matchId,
      {
        q: 'co'
      },
      harness.submitterHeaders
    );
    const typoSurnameMatch = await getMatchPlayerSearch(
      harness.app,
      harness.matchId,
      {
        q: 'hymen'
      },
      harness.submitterHeaders
    );

    assert.equal(fuzzyMatch.status, 200);
    assert.equal(fuzzyMatch.body.candidates[0].displayName, 'Zach Hyman');
    assert.equal(fuzzyMatch.body.candidates[0].canonicalPlayerId, '8475786');

    assert.equal(excludesCurrentSeed.status, 200);
    assert.deepEqual(excludesCurrentSeed.body.candidates, []);

    assert.equal(shortQuery.status, 200);
    assert.deepEqual(shortQuery.body.candidates, []);

    assert.equal(typoSurnameMatch.status, 200);
    assert.equal(typoSurnameMatch.body.candidates[0].displayName, 'Zach Hyman');
    assert.equal(typoSurnameMatch.body.candidates[0].canonicalPlayerId, '8475786');
  } finally {
    await harness.close();
  }
});

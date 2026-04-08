/* Purpose: Verify public-lobby non-ranked matches hide exact participant ratings when the live runtime is created. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { seedRegisteredAccount } from '../../../backend/tests/helpers/auth-fixtures.js';
import {
  getMatchParticipantRatings,
  postPublicLobbyJoin
} from '../../../backend/tests/helpers/http.js';
import { createPublicLobbyHarness } from '../../../backend/tests/helpers/public-lobby-harness.js';

test('public-lobby matches hide exact ratings after the live match runtime is created', async () => {
  const harness = await createPublicLobbyHarness();

  try {
    const existingAccount = await seedRegisteredAccount(harness.context, {
      accountId: 'account-public-rated-opponent',
      eloRating: 1712,
      suffix: 'public-rated-opponent',
      username: 'public_rated_opponent'
    });

    harness.seedPublicLobby({
      lobbyId: 'PUBLIC-UC27-VISIBILITY',
      participants: [
        harness.seedParticipant({
          displayName: 'public_rated_opponent',
          participantId: 'participant-public-rated-opponent',
          playerId: `account:${existingAccount.accountId}`,
          ready: true
        })
      ],
      settings: {
        maxPlayers: 2,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    });

    const joinResponse = await postPublicLobbyJoin(
      harness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 2,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      harness.registeredHeaders
    );

    assert.equal(joinResponse.status, 200);
    assert.equal(joinResponse.body.result, 'assigned');

    const ratingsResponse = await getMatchParticipantRatings(
      harness.server.baseUrl,
      joinResponse.body.assignment.lobbyId,
      {
        phase: 'in_match',
        source: 'panel_open'
      },
      {
        'x-match-participant-id': joinResponse.body.assignment.participantId,
        'x-session-id': harness.registeredSession.sessionId
      }
    );

    assert.equal(ratingsResponse.status, 200);
    assert.equal(ratingsResponse.body.visibilityPolicy, 'non_ranked_rating_hidden');
    assert.equal(
      ratingsResponse.body.participants.every(
        (participant) =>
          participant.ratingState === 'rating_hidden' &&
          participant.exactEloRating === null
      ),
      true
    );
  } finally {
    await harness.close();
  }
});
